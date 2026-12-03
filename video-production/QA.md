# Solo walkthrough QA

| Check | Result |
| --- | --- |
| Final file | 1920 × 1080 H.264 MP4 at constant 60 fps, 2:10.883 long |
| Source capture | One continuous 1280 × 660 browser take, 7,853 viewport frames and 7,853 output frames |
| Cadence | 60 fps at the source. Cursor-motion intervals were 17 ms at both the median and 95th percentile. An active landing scroll sample had 18 distinct frames over 0.30 seconds. |
| Framing | Full-width proportional viewport above a 90 px monochrome caption strip. No side bars or editorial cuts. |
| Captions | 29 numbered steps. Visual samples from every chapter were checked against the live workflow. |
| Audio | Original Peak Bubble cues and generated instrumental, stereo AAC at 48 kHz. Final peak −16.2 dBFS. |
| Decode | The final MP4 decoded through the end. The black-frame scan found no events at the 100 ms threshold. |
| Guide playback | Chromium reported 108 rendered frames with zero drops in the playback spot check. Audio was audible, and opening Today paused the video. |

The walkthrough uses the live solo workspace in an isolated browser profile with demonstration data. It covers the updated landing preview, Today, task controls, Notes, Quick Capture, Backlog, Energy Map, habits, Focus Music, Pipeline, Review, Light and Dark appearances, and End day.

The macOS-style pointer is a composition layer. Most coordinates came from replaying the live browser actions on the frame clock. Closing-scene pointer positions from Settings onward were aligned manually to the captured controls after the coordinate replay stalled. The underlying app footage and its Bubble cues remain from the continuous take.

The framing covers the page viewport. Browser chrome and the favicon sit outside the capture. The music player is demonstrated by browsing its tracks, while the soundtrack uses the original instrumental.

Run the same media checks using [inspect.mjs](./inspect.mjs). The [published timeline](./solo-timeline.json) contains the verified chapter timings and pointer track. [Production instructions](./README.md)
