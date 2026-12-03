# Walkthrough QA

## Video and sound

| Check | Result |
| --- | --- |
| Final media | H.264 MP4, 1920 × 1080, 16:9, 60 fps constant output, 5,357 video frames |
| Duration | 89.283 seconds |
| Recorded viewport | The full 1280 × 660 viewport scales proportionally to 1920 × 990 and fills the composition horizontally. |
| Captions | 20 numbered steps. The top of the caption strip is at y=990, immediately below the app. ASS and SRT files share the recorded chapter times. |
| Audio | Native Cuelume Bubble output mixed with the generated instrumental. Stereo AAC at 48 kHz across the full take. |
| Signal | Native audio peak −23.0 dBFS before mixing. Final peak −15.9 dBFS. |
| Full-file decode | FFmpeg decoded the export through the end. The black-frame scan found no episodes at the configured 100 ms threshold. |

The capture used an isolated browser profile with synthetic tasks, notes, and history. The workflow automation exercised the magnetic slider, date wheel, checkbox animation, and Settings sound switch alongside scheduling, focus, Review, and End day. The macOS-style cursor follows the browser input coordinates.

## Browser and application checks

- Tested mobile menu width and labels from 320 px to 820 px and desktop navigation at 1440 px. Verified the hamburger icon swap, Escape dismissal, and restored focus.
- Verified the desktop sidebar has no mute shortcut, the Settings sound preference persists across reloads, and Settings can clear quick mute. The mobile workspace toolbar still provides quick mute.
- A phone touch drag reached Sharp and a repeat selection logged a fresh check-in.
- The date wheel kept February 29 in 2028 and clamped it to February 28 in 2029. Date confirmation, the checkbox stroke animation, pointer outline suppression, keyboard focus, and theme-matched splash branding passed.
- Checked the 32 px energy track and thumb in light and dark themes, both end stops on a 320 px viewport, and keyboard selection.
- The Guide played at 1920 × 1080 with audible stereo output. The short Chromium playback probe drew 110 frames with zero decoder drops.
- Lint, the 14 application tests, and the production build passed.

## Capture limits

The browser source had variable update timing. The timestamped viewport manifest contains 836 entries including its terminal hold, with a median interval of 33 ms among the 322 intervals at or below 50 ms. The compositor interpolates between captured frames and renders the cursor at 60 fps. Native app updates remain variable, including during motion.

The demo frames the application viewport, so browser-tab chrome and favicons are outside the picture. The splash and automatic timer expiry were exercised separately in browser QA. The focus scene shows manual completion and the real cooldown flow.

Re-run the media checks with `node video-production/inspect.mjs` after regenerating the take.
