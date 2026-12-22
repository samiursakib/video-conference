import { fork } from "node:child_process";
import { once } from "node:events";
import { access } from "node:fs/promises";

await access(new URL("../build/index.html", import.meta.url));
const server = fork(new URL("../../server/index.js", import.meta.url), [], {
  env: {
    ...process.env,
    PORT: "0",
    HOST: "127.0.0.1",
    SERVE_CLIENT: "1",
    TURN_URLS: process.env.TEST_TURN_URLS || "",
    TURN_SECRET: process.env.TEST_TURN_SECRET || "",
    STUN_URL: "stun:127.0.0.1:3478",
  },
});
try {
  const [port] = await Promise.race([
    once(server, "message"),
    once(server, "exit").then(() => {
      throw new Error("Test server exited before startup");
    }),
  ]);
  process.env.TEST_URL = "http://127.0.0.1:" + port;
  await import("./calls.mjs");
} finally {
  server.kill();
}
