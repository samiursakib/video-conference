import assert from "node:assert/strict";
import { chromium } from "playwright";
const headed = process.env.HEADED === "1";
const browser = await chromium.launch({
  headless: !headed,
  executablePath: process.env.BROWSER_PATH,
  slowMo: headed ? 220 : 0,
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
    "--mute-audio",
    "--disable-brave-shields",
    "--force-device-scale-factor=0.8",
  ],
});
const pages = [],
  errors = [];
const button = (p, name) =>
  p.getByRole("button", { name, exact: true }).click();
const row = (p, text, name = "Enter") =>
  button(p.locator("li").filter({ hasText: text }), name);
const status = (p, text) =>
  p.getByRole("status").filter({ hasText: text }).waitFor();
async function open(name) {
  const p = await browser.newPage({
    viewport: headed ? null : { width: 410, height: 690 },
  });
  p.setDefaultTimeout(10000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  if (headed) {
    const cd = await p.context().newCDPSession(p);
    const { windowId } = await cd.send("Browser.getWindowForTarget");
    const [w, h] = await p.evaluate(() => [
      Math.floor(screen.availWidth / 3),
      screen.availHeight,
    ]);
    await cd.send("Browser.setWindowBounds", {
      windowId,
      bounds: { left: pages.length * w, top: 30, width: w, height: h - 60 },
    });
  }
  pages.push(p);
  await p.addInitScript((relay) => {
    window.relayOnly = relay;
    window.streams = [];
    const devices = navigator.mediaDevices,
      get = devices.getUserMedia.bind(devices);
    devices.getUserMedia = async (options) => {
      if (window.deny) throw new DOMException("Denied", "NotAllowedError");
      const stream = await get(options);
      streams.push(stream);
      if (window.delay)
        await new Promise((resolve) => (window.release = resolve));
      return stream;
    };
    window.pcs = [];
    const PC = window.RTCPeerConnection;
    window.RTCPeerConnection = class extends PC {
      constructor(...args) {
        if (relay) args[0] = { ...args[0], iceTransportPolicy: "relay" };
        super(...args);
        pcs.push(this);
      }
    };
  }, !!process.env.TEST_TURN_URLS);
  await p.goto(process.env.TEST_URL || "http://localhost:3000");
  await p.getByLabel("Your name").fill(name);
  await button(p, "Save");
  return p;
}
async function check(p, n) {
  await p.waitForFunction(async (n) => {
    const videos = [...document.querySelectorAll("video")];
    const live = streams
      .flatMap((s) => s.getTracks())
      .filter((t) => t.readyState === "live");
    const connections = pcs.filter((pc) => pc.connectionState !== "closed");
    if (!n) return !videos.length && !live.length && !connections.length;
    if (
      live.length !== 2 ||
      connections.length !== n - 1 ||
      videos.length !== n ||
      videos.filter((v) => v.muted).length !== 1
    )
      return false;
    if (
      !videos.every(
        (v) =>
          v.videoWidth &&
          v.currentTime > 0 &&
          !v.paused &&
          v.getBoundingClientRect().bottom <= innerHeight,
      )
    )
      return false;
    for (const pc of connections) {
      const stats = [...(await pc.getStats()).values()];
      if (window.relayOnly) {
        const pair = stats.find(
          (s) =>
            s.type === "candidate-pair" &&
            s.nominated &&
            s.state === "succeeded",
        );
        if (
          !pair ||
          !stats.some(
            (s) =>
              s.id === pair.localCandidateId && s.candidateType === "relay",
          )
        )
          return false;
      }
      if (
        !["audio", "video"].every((kind) =>
          stats.some(
            (s) =>
              s.type === "inbound-rtp" &&
              s.kind === kind &&
              s.bytesReceived > 0,
          ),
        )
      )
        return false;
    }
    return true;
  }, n);
}
async function send(p, text, targets) {
  await p.getByLabel("Message", { exact: true }).fill(text);
  await button(p, "Send");
  for (const other of targets)
    await other.getByText(text, { exact: true }).waitFor();
}
try {
  const a = await open("Ann"),
    b = await open("Ben"),
    c = await open("Cal");
  await row(a, "Ben");
  await send(a, "Private hello", []);
  await send(a, "Another message", []);
  const unread = b.getByLabel("2 unread messages");
  await unread.waitFor();
  await row(b, "Ann");
  await b.getByText("Private hello", { exact: true }).waitFor();
  await button(b, "Back");
  assert.equal(await b.locator(".unread-count").count(), 0);
  await row(b, "Ann");
  await button(a, "Chat");
  assert.equal(await a.locator(".chat").count(), 0);
  await button(a, "Chat");
  await button(a, "Video call");
  await b.getByRole("dialog").waitFor();
  assert.equal(await b.evaluate(() => streams.length), 0);
  await button(b, "Decline");
  await status(a, "Declined");
  await check(a, 0);
  console.log("Private chat, consent and rejection passed");
  await button(a, "Video call");
  await button(b, "Accept");
  await Promise.all([a, b].map((p) => check(p, 2)));
  for (const [label, kind] of [
    ["Camera", "video"],
    ["Microphone", "audio"],
  ]) {
    await button(a, label);
    await a.waitForFunction(
      (k) =>
        !streams
          .at(-1)
          .getTracks()
          .find((t) => t.kind === k).enabled,
      kind,
    );
    await (
      kind === "video" ? b.getByText("Camera off") : b.getByLabel("Muted")
    ).waitFor();
    await button(a, label);
    await a.waitForFunction(
      (k) =>
        streams
          .at(-1)
          .getTracks()
          .find((t) => t.kind === k).enabled,
      kind,
    );
  }
  await button(a, "End");
  await Promise.all([a, b].map((p) => check(p, 0)));
  console.log("Private media, controls and cleanup passed");
  await a.evaluate(() => (window.deny = true));
  await button(a, "Video call");
  await status(a, "Allow camera");
  await check(a, 0);
  await a.evaluate(() => {
    window.deny = false;
    window.delay = true;
  });
  await button(a, "Video call");
  await a.waitForFunction(() => window.release);
  await button(a, "Back");
  await a.evaluate(() => {
    window.delay = false;
    window.release();
  });
  await check(a, 0);
  console.log("Permission denial and cancelled capture passed");
  await button(b, "Back");
  await a.getByLabel("Room name").fill("Studio");
  await button(a, "Create room");
  for (const p of [b, c]) await row(p, "Studio", "Join");
  for (const p of pages) await row(p, "Studio");
  await send(a, "Group hello", [b, c]);
  await button(a, "Video call");
  await button(b, "Accept");
  await button(c, "Accept");
  await Promise.all(pages.map((p) => check(p, 3)));
  await button(c, "Microphone");
  await a.getByLabel("Muted").waitFor();
  await b.getByLabel("Muted").waitFor();
  await button(c, "Microphone");
  if (!headed) {
    for (const [width, height] of [
      [1280, 720],
      [720, 360],
      [360, 640],
    ]) {
      await a.setViewportSize({ width, height });
      await check(a, 3);
      assert.ok(
        await a.evaluate(
          () =>
            document.documentElement.scrollHeight <= innerHeight &&
            document.documentElement.scrollWidth <= innerWidth &&
            [...document.querySelectorAll("video")].every(
              (v) => v.getBoundingClientRect().height > 60,
            ),
        ),
      );
    }
  }
  console.log("Group chat and three-way media passed");
  if (headed) await a.waitForTimeout(2500);
  await button(a, "End");
  await check(a, 0);
  await check(b, 2);
  await check(c, 2);
  await button(b, "End");
  await Promise.all(pages.map((p) => check(p, 0)));
  console.log("Group hangup and remaining pair passed");
  await button(a, "Video call");
  await button(b, "Accept");
  await button(c, "Reject");
  await check(a, 2);
  await b.reload();

  await status(a, "Disconnected");
  await check(a, 0);
  for (const p of [a, c]) {
    await button(p, "Back");
    await row(p, "Studio", "Leave");
  }
  await a.getByText("No rooms available").waitFor();
  assert.equal(await a.locator("li").filter({ hasText: "Ben" }).count(), 0);
  await row(a, "Cal");
  await button(a, "Video call");
  await button(c, "Accept");
  await check(c, 2);
  await c.close();
  await status(a, "Disconnected");
  await check(a, 0);
  assert.deepEqual(errors, []);
  console.log("Refresh, room departure and cleanup passed");
} catch (e) {
  for (const p of pages)
    console.log(
      await p
        .evaluate(() => [
          document.body.innerText,
          window.streams?.map((s) => s.getTracks().map((t) => t.readyState)),
          window.pcs?.map((pc) => pc.connectionState),
        ])
        .catch(() => null),
    );
  console.log(errors);
  throw e;
} finally {
  await browser.close();
}
