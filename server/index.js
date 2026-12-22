import { fileURLToPath } from "node:url";
import express from "express";
import http from "node:http";
import { ExpressPeerServer } from "peer";
import { WebSocketServer } from "ws";
import { Server } from "socket.io";
import { hasActiveRoomCall, joinActiveRoomCall, leave, registerCalls } from "./utils.js";

const app = express();
const server = http.createServer(app);
const origin = (process.env.CLIENT_ORIGINS || "http://localhost:3000")
  .split(",")
  .map((s) => s.trim());
const io = new Server(server, {
  cors: { origin },
  allowRequest: (req, done) =>
    done(null, !req.headers.origin || origin.includes(req.headers.origin)),
});
app.use(
  "/peer",
  ExpressPeerServer(server, {
    path: "/",
    corsOptions: { origin },
    // The default PeerJS upgrade listener also rejects Socket.IO upgrades.
    // Dispatch only PeerJS requests here so both transports can share a port.
    createWebSocketServer({ path }) {
      const peers = new WebSocketServer({ noServer: true, path });
      server.on("upgrade", (req, socket, head) => {
        if (!peers.shouldHandle(req)) return;
        if (req.headers.origin && !origin.includes(req.headers.origin))
          return socket.destroy();
        peers.handleUpgrade(req, socket, head, (ws) =>
          peers.emit("connection", ws, req),
        );
      });
      return peers;
    },
  }),
);
if (process.env.SERVE_CLIENT === "1")
  app.use(
    express.static(fileURLToPath(new URL("../client/build/", import.meta.url))),
  );
app.get("/", (_, res) => res.json({ status: "ok" }));

function publish() {
  const users = Array.from(io.sockets.sockets.values(), (s) => s.data);
  const rooms = [...io.of("/").adapter.rooms.keys()].filter(
    (id) => !io.sockets.sockets.has(id),
  );
  const visibleUsers = users.filter(user => user.named);
  const roomCalls = rooms.filter(room => hasActiveRoomCall(io, room));
  const roomCounts = Object.fromEntries(rooms.map(room => [
    room,
    io.of("/").adapter.rooms.get(room)?.size || 0,
  ]));
  for (const recipient of io.sockets.sockets.values()) {
    if (recipient.data.named) recipient.emit("directory", visibleUsers, rooms, roomCalls, roomCounts);
  }
}
io.on("connection", (socket) => {
  socket.data = { id: socket.id, username: "", named: false };
  registerCalls(io, socket, publish);
  socket.on("changeData", (name) => {
    if (typeof name !== "string" || !name.trim()) return;
    socket.data.username = name.trim().slice(0, 60);
    socket.data.named = true;
    socket.emit("registered", socket.data);
    publish();
  });
  socket.on("sendMessage", (msg, to) => {
    if (!socket.data.named || typeof msg !== "string" || typeof to !== "string") return;
    if (socket.rooms.has(to) || io.sockets.sockets.has(to))
      socket.to(to).emit("receiveMessage", msg, socket.id, to);
  });
  socket.on("joinRoom", (room) => {
    if (!socket.data.named ||
      typeof room !== "string" ||
      !room.trim() ||
      room.length > 80 ||
      io.sockets.sockets.has(room)
    )
      return;
    socket.join(room);
    publish();
  });
  socket.on("joinActiveCall", room => {
    joinActiveRoomCall(io, socket, room);
  });
  socket.on("leaveRoom", (room) => {
    if (!socket.data.named || !socket.rooms.has(room) || room === socket.id) return;
    if (socket.call?.room === room) leave(socket);
    socket.leave(room);
    publish();
  });
  socket.on("disconnect", publish);
  publish();
});
server.listen(process.env.PORT || 8080, process.env.HOST, () => {
  if (process.env.HOST === "127.0.0.1")
    origin.push("http://127.0.0.1:" + server.address().port);
  process.send?.(server.address().port);
});
