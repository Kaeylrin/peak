# Peak solo walkthrough QA

| Check | Result |
| --- | --- |
| Final file | 1920 × 1080 H.264 MP4 at constant 60 fps. The take runs 2:28.467. |
| Source and export | 8,908 frames in and 8,908 frames out. One continuous Chromium capture with a fixed 1280 × 660 viewport. |
| Framing | The viewport fills the width above a dedicated 90 px caption strip. No side bars, cuts, or editorial fades. |
| Captions | 32 numbered instructions, with matching ASS and SRT files. |
| Audio | Peak’s native Bubble cues plus an original instrumental, mixed to stereo AAC at 48 kHz. Final peak was −15.7 dBFS. |
| Decode | The full file decoded successfully. The black-frame scan found no events at the 100 ms threshold. The 95th percentile source-frame interval during pointer movement was 17 ms. |
| Guide playback | Chromium rendered 113 frames with zero drops in the playback spot check. The audio played and opening Today paused the video. |

The walkthrough covers the updated landing navigation, the guest backup warning, the solo workspace, exporting guest data, and restoring it after signing in. A local fixture supplies the demo account. The recording uses sample data and stays in the personal workspace throughout sign-in and restore.

The macOS-style pointer follows the recorded pointer path. Focus Music is demonstrated by browsing tracks. The app viewport excludes browser chrome.

[Production instructions](./README.md) · [Verified timeline](./solo-timeline.json)
