import { createHmac, randomUUID } from "node:crypto";

const stun = process.env.STUN_URL || "stun:stun.l.google.com:19302";
const urls = process.env.TURN_URLS?.split(",")
  .map((url) => url.trim())
  .filter(Boolean);
const secret = process.env.TURN_SECRET;
if (urls?.length && !secret)
  throw new Error("TURN_SECRET required with TURN_URLS");

export function iceServers() {
  const servers = [{ urls: stun }];
  if (urls?.length) {
    const username = Math.floor(Date.now() / 1000 + 86400) + ":" + randomUUID();
    const credential = createHmac("sha1", secret)
      .update(username)
      .digest("base64");
    servers.push({ urls, username, credential });
  }
  return servers;
}

// A socket belongs to at most one call, including pending invitations.
export function leave(socket, reason = "Disconnected") {
  const call = socket.call;
  if (!call) return;
  clearTimeout(socket.deadline);
  socket.call = null;
  call.members.delete(socket);
  const notify = (s) => s.emit("ended", call.id, reason);
  notify(socket);
  if (call.members.size < 2 || (socket === call.host && !call.started)) {
    for (const member of call.members.keys()) {
      clearTimeout(member.deadline);
      member.call = null;
      notify(member);
    }
    call.members.clear();
  } else {
    for (const member of call.members.keys())
      member.emit("left", call.id, socket.id);
  }
}

function invite(socket, call) {
  socket.call = call;
  call.members.set(socket, null);
  socket.peerId = randomUUID();
  socket.deadline = setTimeout(() => leave(socket, "No answer"), 45000);
  socket.emit("invitation", {
    id: call.id,
    host: call.host.id,
    target: call.room || (socket === call.host ? call.target : call.host.id),
    peerId: socket.peerId,
    iceServers: iceServers(),
  });
}

export function registerCalls(io, socket) {
  socket.on("start", (target) => {
    if (socket.call || typeof target !== "string") return;
    const room =
      socket.rooms.has(target) && target !== socket.id ? target : null;
    const ids = room ? io.of("/").adapter.rooms.get(room) : [target];
    const available = Array.from(ids, (id) =>
      io.sockets.sockets.get(id),
    ).filter((s) => s && s !== socket && !s.call);
    if (!available.length) return socket.emit("unavailable", target);
    const call = {
      id: randomUUID(),
      members: new Map(),
      host: socket,
      room,
      target,
    };
    // Wait for the caller to acquire media before ringing anyone else.
    call.recipients = available;
    invite(socket, call);
  });

  socket.on("ready", (id, peerId) => {
    const call = socket.call;
    if (
      !call ||
      call.id !== id ||
      call.members.get(socket) ||
      peerId !== socket.peerId
    )
      return;
    clearTimeout(socket.deadline);
    if (socket === call.host) {
      for (const other of call.recipients) {
        if (
          other.connected &&
          !other.call &&
          (!call.room || other.rooms.has(call.room))
        )
          invite(other, call);
      }
      call.recipients = [];
      if (call.members.size === 1) return leave(socket, "Unavailable");
    }
    const current = { id: socket.id, peerId, audio: true, video: true };
    call.members.set(socket, current);
    for (const [other, member] of call.members) {
      if (!member || socket === other) continue;
      call.started = true;
      // Install the receiver's allowlist before the newcomer dials.
      other.timeout(5000).emit("expect", id, current, (err, ok) => {
        if (socket.call !== call || other.call !== call) return;
        if (err || !ok) return leave(other, "Connection failed");
        socket.emit("dial", id, member);
      });
    }
  });

  socket.on("controls", (id, audio, video) => {
    const call = socket.call;
    const member = call?.members.get(socket);
    if (!member || id !== call.id) return;
    Object.assign(member, { audio: !!audio, video: !!video });
    for (const other of call.members.keys()) other.emit("controls", id, member);
  });
  socket.on("hangup", (id, rejected) => {
    if (socket.call && socket.call.id === id)
      leave(socket, rejected ? "Declined" : "Disconnected");
  });
  socket.on("disconnect", () => leave(socket));
}
