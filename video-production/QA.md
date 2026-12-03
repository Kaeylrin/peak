# Peak solo walkthrough QA

| Check | Result |
| --- | --- |
| Final file | 1920 × 1080 H.264 MP4 at constant 60 fps. The take runs 2:14.583. |
| Source and export | 8,075 frames from one continuous Chromium capture at a fixed 1280 × 660 viewport. |
| Framing | The viewport fills the width above a dedicated 90 px caption strip. |
| Captions | 30 numbered instructions with matching ASS and SRT files. |
| Audio | Peak’s Bubble cues and the original instrumental, mixed to stereo AAC at 48 kHz. |
| Playback | The export contains all 8,075 source frames and decoded to the end. No black-frame events were detected. Chromium rendered 110 frames with zero drops in the Guide playback spot check and paused it when opening Today. |

The guest walkthrough shows the solo workspace in Light and Dark mode, including task entry and the persistent Focus Music dock as the route changes from Today to Backlog. Sign-in and Squad are outside this recording. The browser’s standalone PiP window sits outside the captured tab and was checked separately.

Chromium opened the PiP window through its button and when navigating from Today to Backlog. The same YouTube iframe stayed attached through Backlog and Guide navigation. The Today Next Up card kept its inset highlight when a task was added.

[Recording instructions](./README.md) · [Timeline](./solo-timeline.json)
