# Peak v1.0.1 walkthrough QA

Recorded December 4, 2026. The Notes sequence was refreshed separately to match the updated editor.

| Check | Result |
| --- | --- |
| Final file | 1920 x 1080 H.264 MP4, constant 60 fps, 2:27.233, 25,655,373 bytes. |
| Notes-only edit | Retained 8,068 original frames and replaced the 655-frame Notes window with 766 newly captured frames. Reviewed the entry and exit joins for matching app state and cursor position. |
| Native resolution | Fixed 1920 x 990 capture with 150% interface zoom. No viewport enlargement in the compositor. |
| Framing | Full-width app above a dedicated 90 px caption strip; black pointer with white outline. |
| Captions | 33 numbered steps with matching ASS, SRT, and timeline files. |
| Audio | Original instrumental and frame-synchronized Bubble cues, stereo AAC at 48 kHz. Final mean level -26.0 dB, peak -5.5 dB. |
| Frame timing | Source and export both contain exactly 8,834 frames at 60 fps. Median and p95 movement intervals are 17 ms in the millisecond source time base. |
| Decode | Full final decode completed; no black-frame events detected. |
| Visual review | Reviewed samples of the landing page, Guide, task editing, Quick Capture, timer, Review, and Dark-mode finish. Poster is from the same take. |
| Embedded playback | The revised Guide loads at 1920 x 1080 with the correct duration and closes without background playback. |
| App checks | Production build, lint, and all 23 tests passed. Production-build video hash matches the public asset. |

The walkthrough demonstrates the current Guide dialog, task and note editing,
scheduling wheels, habits, the three music choices through Next, focus and
Pipeline, Review, Settings, both themes, end-of-day reflection, and the footer
links to the dedicated Privacy Policy and Terms of Use pages. External music
playback, sign-in, and Squad are outside this recording.

The original take is in the ignored work/v101-release directory, the new Notes
scene is in work/notes-matched, and the combined export is in work/v101-notes-update.
Frames outside the Notes window were retained through a lossless intermediate.
App cues, captions, and cursor positions after the replacement were shifted by
1.85 seconds; the original instrumental was rendered to the revised duration.
Failed and partial attempts are excluded from the published assets.

[Recording instructions](./README.md) - [Timeline](./solo-timeline.json)

## Squad walkthrough

The [Squad demo](../public/guide/peak-squad-walkthrough.mp4) runs 22.4 seconds in one continuous take using fictional data. The fixed 1920 × 990 source and 1920 × 1080 H.264 export each contain 1,344 frames at 60 fps. The export has stereo AAC at 48 kHz, and the complete decode found no black-frame events.

Reviewed a frame from each of the six captions and selected the poster from the same take. The landing Guide and workspace Guide dialog both played the Squad video in browser checks. Starting either Guide video paused the other, and leaving the Guide or closing its dialog stopped playback. The landing Guide fit desktop and phone widths.
