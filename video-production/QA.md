# Walkthrough QA

## Video and sound

| Check | Result |
| --- | --- |
| Final media | H.264 MP4, 1920 × 1080, 16:9, 60 fps constant output, 5,070 video frames |
| Duration | 84.505 seconds |
| Recorded viewport | The complete browser viewport is fitted proportionally into a 1760 × 990 region. Unused Chromium canvas padding is trimmed first. |
| Captions | 18 numbered steps. The top of the caption strip is at y=990, immediately below the app. ASS and SRT files share the recorded chapter times. |
| Audio | Original Cuelume Bubble from the browser tab, mixed with the generated instrumental. Stereo AAC at 48 kHz. |
| Signal | Native audio peak −23.1 dBFS before mixing. Final peak −11.9 dBFS. |
| Full-file decode | FFmpeg decoded the export through the end. The black-frame scan found no episodes at the configured 100 ms threshold. |

The capture used an isolated browser profile with synthetic tasks, notes, and history. The workflow automation asserted search results, accordion selection, the native time-input value, the scheduled task, Review navigation, and end-of-day state. The cursor follows the browser input coordinates. The composition preserves the full viewport in both themes and sets the caption text in Peak’s neutral colors.

## Browser and application checks

- Trusted Chromium interactions produced Bubble cues on the first action, after audio idle, and on re-enabling interface effects. The test checked typing, navigation, edit dialogs, accordion choices, save, and sound preview.
- The timer alarm played with interface effects switched off.
- Delaying the main module forced the startup splash to remain visible until loading completed. Floating-card hover, reduced motion, and the 320 px accordion layout passed.
- Lint, the 14 application tests, and the production build passed.

## Capture limits

The browser source had variable update timing. The viewport manifest contains 669 frames including its terminal hold, with a median interval of 34 ms among the 219 intervals at or below 50 ms. The composition renders the cursor at 60 fps and holds the latest real viewport image between updates. Native UI motion therefore has fewer unique images than a native 60 fps capture. The roughly 720p emulated page is scaled into the Full HD composition.

The demo frames the application viewport, so browser-tab chrome and favicons are outside the picture. The splash and automatic timer expiry were exercised separately in browser QA. The focus scene shows manual completion and the real cooldown flow.

Re-run the media checks with `node video-production/inspect.mjs` after regenerating the take.
