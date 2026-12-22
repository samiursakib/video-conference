import { Peer } from "peerjs";

function stop(stream) {
  stream?.getTracks().forEach((track) => track.stop());
}

function mediaError(error) {
  if (error.name === "NotAllowedError")
    return "Allow camera and microphone access, then retry.";
  if (error.name === "NotFoundError") return "Camera or microphone missing.";
  return "Cannot open camera or microphone. Check device settings and HTTPS.";
}

export function createCalls(socket, url, render, enter) {
  let active;
  let requested;
  function start(target, media = "video") {
    if (!socket.connected || active || requested) return;
    requested = { target, media };
    render({ target, media, active: true, status: "Calling" });
    socket.emit("start", target, media);
  }
  function update(status) {
    const c = active;
    if (status) c.status = status;
    render({
      status: c.status,
      incoming: c.incoming,
      host: c.host,
      target: c.target,
      media: c.media,
      active: true,
      tiles: [...c.tiles.values()],
    });
  }

  function end(status = "Disconnected", notify = true) {
    const c = active;
    if (requested) {
      render({ status, target: requested.target });
      requested = null;
    }
    if (!c) return;
    active = null;
    if (notify && socket.connected) socket.emit("hangup", c.id, c.incoming);

    stop(c.stream);
    for (const member of c.members.values()) {
      clearTimeout(member.timer);
      member.connection?.close();
    }
    c.peer?.destroy();
    render({ status, target: c.target });
  }

  function track(c, member, connection) {
    if (!connection) return end("Connection failed");
    member.connection = connection;
    const failed = () => {
      if (active === c && c.members.get(member.id) === member)
        end("Connection failed");
    };
    connection.on("error", failed);
    connection.on("close", () => {
      if (active !== c || !c.members.has(member.id)) return;
      // A normal remote hangup can arrive before the signaling event.
      clearTimeout(member.timer);
      member.timer = setTimeout(failed, 1500);
    });
    connection.on("stream", (stream) => {
      if (active !== c || !c.members.has(member.id)) return;
      clearTimeout(member.timer);
      c.tiles.set(member.id, { ...member, stream });
      update("Connected");
    });
  }

  function add(id, member, dial) {
    const c = active;
    if (!c?.stream || id !== c.id || c.members.has(member.id)) return false;
    c.members.set(member.id, member);
    member.timer = setTimeout(() => {
      if (active === c) end("Connection timed out");
    }, 20000);
    if (c.tiles.size === 1) update("Connecting");
    if (dial)
      track(
        c,
        member,
        c.peer.call(member.peerId, c.stream, { metadata: { id } }),
      );
    return true;
  }

  async function accept() {
    const c = active;
    if (!c || c.started) return;
    c.started = true;
    c.incoming = false;
    enter(c.target);
    update("Connecting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: c.media === "video",
        audio: { echoCancellation: true },
      });
      if (active !== c) return stop(stream);
      c.stream = stream;
      const deviceEnded = () => {
        if (active === c) end("Media device disconnected");
      };
      for (const track of stream.getTracks()) track.onended = deviceEnded;
      c.tiles.set(socket.id, {
        id: socket.id,
        stream,
        audio: true,
        video: c.media === "video",
        own: true,
      });
      update();
    } catch (error) {
      if (active === c) end(mediaError(error));
      return;
    }
    const failed = () => {
      if (active === c) end("Connection failed");
    };
    try {
      const peer = new Peer(c.peerId, {
        host: url.hostname,
        port: Number(url.port || (url.protocol === "https:" ? 443 : 80)),
        secure: url.protocol === "https:",
        path: "/peer",
        config: { iceServers: c.iceServers },
      });
      c.peer = peer;
      peer.on("error", failed);
      peer.on("disconnected", failed);
      peer.on("open", () => {
        if (active !== c) return;
        if (c.host === socket.id) update("Calling");
        const local = c.tiles.get(socket.id);
        socket.emit("ready", c.id, c.peerId);
        socket.emit("controls", c.id, local.audio, local.video);
      });
      peer.on("call", (connection) => {
        const member = [...c.members.values()].find(
          (m) => m.peerId === connection.peer,
        );
        if (
          active !== c ||
          connection.metadata?.id !== c.id ||
          !member ||
          member.connection
        )
          return connection.close();
        track(c, member, connection);
        connection.answer(c.stream);
      });
    } catch {
      failed();
    }
  }

  socket.on("invitation", (invite) => {
    // Back or End may have been pressed while the server was replying.
    if (invite.host === socket.id && requested?.target !== invite.target) {
      socket.emit("hangup", invite.id);
      return;
    }
    requested = null;
    active = {
      ...invite,
      incoming: invite.host !== socket.id,
      tiles: new Map(),
      members: new Map(),
    };
    if (active.incoming && !active.directJoin) update("Incoming call");
    else accept();
  });
  socket.on("expect", (id, member, ack) => ack(add(id, member, false)));
  socket.on("dial", (id, member) => add(id, member, true));
  socket.on("controls", (id, { id: key, audio, video }) => {
    if (!active || active.id !== id) return;
    const member = active.members.get(key);
    if (member) Object.assign(member, { audio, video });
    const tile = active.tiles.get(key);
    if (tile) {
      Object.assign(tile, { audio, video });
      update();
    }
  });
  socket.on("left", (id, key) => {
    if (!active || active.id !== id) return;
    const member = active.members.get(key);
    active.members.delete(key);
    active.tiles.delete(key);
    clearTimeout(member?.timer);
    member?.connection?.close();
    update(active.tiles.size > 1 ? "Connected" : "Calling");
  });
  socket.on("ended", (id, status) => {
    if (active?.id === id) end(status, false);
  });
  socket.on("unavailable", (target) => {
    if (requested?.target === target) end("Unavailable", false);
  });
  socket.on("disconnect", () => end("Disconnected", false));

  function toggle(kind) {
    const tile = active?.tiles.get(socket.id);
    if (!tile) return;
    const track = tile.stream.getTracks().find((t) => t.kind === kind);
    tile[kind] = track.enabled = !track.enabled;
    socket.emit("controls", active.id, tile.audio, tile.video);
    update();
  }
  return { start, accept, end, toggle };
}
