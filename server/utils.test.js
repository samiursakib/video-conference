import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";

process.env.STUN_URL = "stun:example.test";
process.env.TURN_URLS = "turn:example.test:3478, turns:example.test:5349";
process.env.TURN_SECRET = "test-only";
const { iceServers, leave } = await import("./utils.js");

test("issue per-participant time-limited TURN credentials", () => {
  const [stun, relay] = iceServers();
  assert.equal(stun.urls, process.env.STUN_URL);
  assert.deepEqual(relay.urls, [
    "turn:example.test:3478",
    "turns:example.test:5349",
  ]);
  assert.notEqual(relay.username, iceServers()[1].username);
  const ttl = Number(relay.username.split(":")[0]) - Date.now() / 1000;
  assert.ok(ttl > 86390 && ttl <= 86400);
  assert.equal(
    relay.credential,
    createHmac("sha1", "test-only").update(relay.username).digest("base64"),
  );
});

test("host cancellation dismisses outstanding invitations", () => {
  const call = { id: "one", members: new Map() };
  const events = [];
  for (let i = 0; i < 3; i++) {
    const socket = { call, emit: (...args) => events.push(args) };
    call.members.set(socket, null);
    if (i === 0) call.host = socket;
  }
  leave(call.host);
  assert.equal(events.length, 3);
  assert.equal(call.members.size, 0);
  assert.ok(events.every(([event, id]) => event === "ended" && id === "one"));
});
