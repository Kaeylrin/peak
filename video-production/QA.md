# Peak v1.0.1 walkthrough QA

Recorded December 4, 2026 from a fresh isolated guest workspace.

| Check | Result |
| --- | --- |
| Final file | 1920 x 1080 H.264 MP4, constant 60 fps, 2:25.383, 25,603,245 bytes. |
| Continuous source | 8,723 frames from one uninterrupted Chromium capture, with no cuts or reused footage. |
| Native resolution | Fixed 1920 x 990 capture with 150% interface zoom. No viewport enlargement in the compositor. |
| Framing | Full-width app above a dedicated 90 px caption strip; black pointer with white outline. |
| Captions | 32 numbered steps with matching ASS, SRT, and timeline files. |
| Audio | Original instrumental and frame-synchronized Bubble cues, stereo AAC at 48 kHz. Final mean level -26.0 dB, peak -5.3 dB. |
| Frame timing | Source and export both contain exactly 8,723 frames at 60 fps. Median and p95 movement intervals are 17 ms in the millisecond source time base. |
| Decode | Full final decode completed; no black-frame events detected. |
| Visual review | Reviewed samples of the landing page, Guide, task editing, Quick Capture, timer, Review, and Dark-mode finish. Poster is from the same take. |
| Embedded playback | New Guide file loaded at 1920 x 1080 with the correct duration. Playback advanced 101 frames with zero drops in the spot check; closing the dialog paused it. |
| App checks | Production build, lint, and all 23 tests passed. Production-build video hash matches the public asset. |

The walkthrough demonstrates the current Guide dialog, task and note editing,
scheduling wheels, habits, the three music choices through Next, focus and
Pipeline, Review, Settings, both themes, end-of-day reflection, and the footer
links to the dedicated Privacy Policy and Terms of Use pages. External music
playback, sign-in, and Squad are outside this recording.

The successful take is stored in the ignored work/v101-release directory.
Failed and partial attempts are excluded from the published assets. The final
audio-mastering pass copied the rendered H.264 stream without re-encoding or
changing its frame sequence.

[Recording instructions](./README.md) - [Timeline](./solo-timeline.json)
