---
"@frontify/app-bridge-app": patch
---

fix: only accept the connection answer of the embedding window

`subscribe` treated every `message` event on the app window as the answer to its request and gave up on the first one that did not match, so a message from another frame or a browser extension could keep a platform app from connecting. It now only accepts an answer from the embedding window for its topic and token, ignores every other message, and stops listening when it times out. The connection checksum and `generateRandomString` now use `crypto.getRandomValues` instead of `Math.random`.
