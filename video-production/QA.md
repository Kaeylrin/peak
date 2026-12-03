# Walkthrough QA

## Video and sound

| Check | Result |
| --- | --- |
| Final media | H.264 MP4, 1920 × 1080, 16:9, 60 fps constant output, 6,215 video frames |
| Duration | 103.590 seconds |
| Recorded viewport | The full 1280 × 660 viewport scales proportionally to 1920 × 990 and fills the composition horizontally. |
| Captions | 22 numbered steps. Captions change instantly at y=990, immediately below the app. ASS and SRT files share the recorded chapter times. |
| Audio | Native Cuelume Bubble output mixed with the generated instrumental. Stereo AAC at 48 kHz across the full take. |
| Signal | Native audio peak −23.0 dBFS before mixing. Final peak −16.5 dBFS. |
| Full-file decode | FFmpeg decoded the export through the end. The black-frame scan found no episodes at the configured 100 ms threshold. |

The browser recorded one continuous take in an isolated profile with synthetic tasks, notes, and history. The take covers task formatting, Notes, scheduling, the focus timer, session history with manual logging, and End day. The macOS-style cursor follows the browser input coordinates.

## Browser and application checks

- Tested mobile menu width and labels from 320 px to 820 px and desktop navigation at 1440 px. Verified the hamburger icon swap, Escape dismissal, and restored focus.
- Verified the desktop sidebar has no mute shortcut, the Settings sound preference persists across reloads, and Settings can clear quick mute. The mobile workspace toolbar still provides quick mute.
- A phone touch drag reached Sharp and a repeat selection logged a fresh check-in.
- The date wheel kept February 29 in 2028 and clamped it to February 28 in 2029. Date confirmation, the checkbox stroke animation, pointer outline suppression, keyboard focus, and theme-matched splash branding passed.
- Checked the 32 px energy track and thumb in light and dark themes, both end stops on a 320 px viewport, and keyboard selection.
- Confirmed a fresh profile starts in Light even with a dark device preference. Saved Light and Dark, including the legacy Dark preference, loaded the matching splash logo and favicon before the app module ran.
- Verified standalone note creation, checklists, search, autosave across reload, deletion, and Quick Capture integration. At 320 px, all formatting controls fit inside the modal.
- Verified the footer reaches the viewport edge at the scroll endpoint on Today, Backlog, and Review. The shell reached 1,640 px on a 1,920 px desktop viewport and fit a 320 px mobile viewport.
- Verified manual session logging updates the Review totals, persists across reloads, retains the draft through date selection, and rejects overlapping intervals. Timer and manual filters show the matching records.
- The Guide played at 1920 × 1080 with audible stereo output. The short Chromium playback probe drew 112 frames with zero decoder drops.
- Lint, the 18 application tests, and the production build passed.

## Capture limits

The browser captured 1,692 native frames, all at 1280 × 660. During the measured cursor moves, the median source frame interval was 17 ms and the 95th percentile was 41 ms. The export holds the latest native frame between updates and renders the cursor at 60 fps.

The demo frames the application viewport, so browser-tab chrome and favicons are outside the picture. The splash and automatic timer expiry were exercised separately in browser QA. The focus scene shows manual completion and the real cooldown flow.

Re-run the media checks with `node video-production/inspect.mjs` after regenerating the take.
