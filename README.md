# Tely's Glass Shatter Transition v0.1.3 (playtest)

Standalone Foundry VTT v14 module. No dependency on Ultimates or a game system. This isolated playtest branch does not modify the main Ultimates release. v0.1.3 skips the startup/rejoin animation if there is no previous rendered scene, showing the destination immediately without audio, input lock, or any scene change. A normal later activation plays the full 4.5-second effect.

## Install and use

1. Foundry Setup > Add-on Modules > Install Module. Paste the manifest URL from `module.json`.
2. Enable **Tely's Glass Shatter Transition** in the world and have all clients reload.
3. Edit the destination Scene, open **Miscellaneous > Transition Animation** (the native v14 transition selector), select **Glass Shatter (HSR)** and choose **4500 ms (4.5 seconds)** for the approved timing. Enable **Only on Activate** to play when the GM activates that scene rather than whenever it is viewed.
4. Set it on each destination scene where you want the effect. If A and B both use Glass Shatter, A → B and B → A both shatter the outgoing local view.
5. Activate the destination normally. No macros or extra scene hooks. Each client sees fragments from their own outgoing scene capture, not the GM's view. The input is locked on the canvas during the effect and released when the native transition ends; other UI stays usable.

Adjust the glass cue in Configure Settings > Module Settings > Glass shatter volume (per client). Audio is subject to normal browser autoplay eligibility; interact with the client before the first transition. The approved clip is 4.5 s; this version supports native duration changes on a best-effort basis, so start with 4.5 s.

### Development notes
- Registers an additional native `CONFIG.Canvas.sceneTransitions` entry, not a replacement for existing Glitch, Swirl, etc.
- Native TransitionContainer captures the outgoing and incoming scenes per client. A custom TextureTransitionFilter combines these captures in fixed viewport coordinates. The outgoing capture is mapped to 35 independently transformed shards, with the authored transparent blue glass/edge reflections/particles composited over them; the incoming capture itself does not fracture. No socket transfer or scene-document mutation.
- Core continues to hold the captured scene while the next scene loads. The effect runs when the new capture is ready. The filter handles different viewport sizes and releases client captures, playback and input on completion or cancellation. A capture/codec problem falls back to a fade/procedural glass effect.
- Install ZIP contains the reconstructed alpha effect and separately cleaned supplied sound cue; it does not contain the original gameplay footage.
- v0.1.0 scene activation and reveal mechanics were confirmed on Ian’s live Foundry server. v0.1.1 retains those mechanics, renders the glass at true 2560×1440 using antialiased vector paths and smooth reflection gradients, and preserves client framebuffer resolution up to 4K with high-quality image sampling. v0.1.2 keeps the native-resolution render and changes only the fracture material and growth pattern: the 61 unique internal edges of the 35 actual shards form one connected graph, produce tapered hairline fissures, and branch from reached junctions rather than independently drawn glowing segments. The core activation/reveal behavior and timing remain unchanged. Tested with structural unit tests and a real Chromium/Pixi 7.4.3 filter harness using synthetic snapshots and a stand-in for Foundry's base filter. Actual v14 server hookup, native activation, client audio policy and framerate still need the checklist below.

## First server playtest

- Make two disposable scenes with different backgrounds. Set both to Glass Shatter, 4500 ms, Only on Activate.
- Connect one GM and at least one regular player with different token vision or zoom. Activate B from A; outgoing fragments should depict each respective client's A, reveal B under them, and never expose GM-only information.
- Try scrolling/dragging mid-effect, then confirm controls are restored. Try A from B.
- Start or reload a client while a Glass Shatter scene is active: no crack, audio, input lock, or wait. Then activate another Glass Shatter scene: full normal effect. Test a slower loading scene, rapid second activation, and a different native transition type. No stuck overlay or input, no second activation, no second sound.
- The larger crack and the crash should play exactly once; there should be no unrelated ult chime or Gepard dialogue. If one client is silent, check volume and interact with the browser before testing again.
- If the dropdown is missing or the console shows a fallback warning, report the exact Foundry build and module version plus browser console message.

## Tests
`node --test tests/compositor.test.mjs` runs pure geometry/registry tests. The optional browser harness uses real Pixi 7.4.3 and headless Chromium with two synthetic client views and several aspect ratios; see tests/browser-harness.html and tests/browser-test.cjs. Media assets are in the install ZIP.

### HD overlay regeneration (optional development workflow)
Install `@napi-rs/canvas` for Node, and have FFmpeg available. From the module root run `node tools/render-contiguous.cjs` to regenerate native-resolution transparent glass from the checked-in geometry and particle data, producing `work/glass-overlay-contiguous.webm`. The antialiased vector renderer uses continuous per-edge light gradients rather than rasterized 8-pixel glint segments. Copy the verified output into `assets/glass-overlay-contiguous.webm` only after visual inspection. The original supplied sound cue remains unchanged.

For the optional browser tests, extract the ZIP into a separate development directory, run `npm install` and `npx playwright install chromium`. Start a local static file server from that directory on port 8765 (e.g. `python -m http.server 8765 --bind 127.0.0.1`), then run `npm run test:browser`. Set `CHROMIUM_EXECUTABLE` if using an existing browser. This browser harness is not part of the live Foundry world.
