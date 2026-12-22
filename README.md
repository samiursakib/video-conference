# Video Conference

React, Socket.IO and PeerJS provide private and group calls with text chat.
The server forwards chat messages and keeps the participant directory and call
membership in memory. Participants and room names are visible to other users
on the same server. Display names are self-selected. Use a trusted deployment
for private conversations.

## Local development

Use a recent Node.js LTS release with npm. From the repository root install
both dependency sets, then run each development command in its own terminal.

```sh
npm ci --prefix server
npm ci --prefix client
npm run dev --prefix server
npm start --prefix client
```

Open http://localhost:3000 in two windows. Set distinct names. Use the arrow
beside a user to open chat, or create a room and have others join and enter it.
Select Call. Each recipient can accept or reject. Accepting a group call shares
media with the members who accept that invitation. Each browser captures one
stream and makes one WebRTC connection per other participant. The most recent
participant to accept initiates each pair. New room members can participate
in the next call.

Use the microphone and camera controls to disable outgoing tracks. End and
Back stop capture. Ending a call leaves room membership intact. Use Leave in
the lobby to exit a room. Refreshing or losing the signaling connection ends
the call and clears room membership.

Tailwind runs before start, dev and build. After changing styles or class
names during development, run `npm run css --prefix client` or
`npm run css --prefix client -- --watch`. Generated CSS is ignored by Git.

## Configuration and deployment

See [client settings](client/.env.example) and [server settings](server/.env.example).
For local overrides use client/.env.local and export server variables in the
process environment, or run `node --env-file=server/.env server/index.js`.

- The development client defaults to http://localhost:8080. Production uses
  the page origin unless REACT_APP_SERVER_URL is set at build time.
- Run `npm run build --prefix client`. Set SERVE_CLIENT=1 to serve client/build
  from the Node server, or serve the bundle separately. Run
  `npm start --prefix server`. Use one persistent process with HTTP and
  WebSocket forwarding for both /socket.io/ and /peer/. Set CLIENT_ORIGINS
  to the comma-separated list of exact browser origins. Use HTTPS outside localhost.
- Set STUN_URL and supply TURN_URLS plus TURN_SECRET for a TURN REST relay.
  Configure the same shared secret on the relay. Only the server holds the
  secret. It issues individual credentials valid for 24 hours. Configure UDP
  and TLS/TCP URLs for different networks. Without TURN, direct connectivity
  can fail on restrictive networks.
- The application has no accounts or access controls. Before exposing a
  paid relay or public service, restrict access and apply rate limits at
  the deployment boundary. CORS alone does not authenticate users.

## Regression checks

```sh
npm test --prefix server
cd client
npx playwright install chromium
npm test
```

With an installed Chromium browser, skip the browser installation and set
BROWSER_PATH to its executable. Use `HEADED=1 BROWSER_PATH=/usr/bin/brave npm test`
for three visible windows. The suite creates a production build and an isolated
loopback server. For a repeat run against that build use `node tests/run.mjs`.
Set TEST_TURN_URLS and TEST_TURN_SECRET in the test environment to force and
verify relay selection. Keep secrets out of source control.

The browser suite uses synthetic camera and microphone input and muted speaker
output. It checks received audio and video bytes, playback, consent, chat,
track toggles, cleanup, peer counts, refresh and tab closure. Headless runs
also check portrait, landscape and desktop layouts.

### Physical device acceptance

1. Use a trusted HTTPS deployment on a laptop and a phone on separate networks.
   Use headphones. Reject the first call and check that the recipient's camera
   and microphone remain inactive.
2. Accept a new call. Confirm intelligible speech in both directions, moving
   video, lack of local echo and the effect of each device toggle.
3. Add a third device to a room before starting a group call. Accept on both
   recipients. Check chat and audio/video on each device. Have one participant
   leave and confirm the other two can still hear and see each other.
4. Hang up, refresh and disconnect in separate trials. Confirm the OS camera
   and microphone indicators switch off for each departing participant and
   the last remaining participant. Repeat with a relay across networks.
