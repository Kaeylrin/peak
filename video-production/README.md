# Peak walkthrough production

The [Guide video](../public/guide/peak-walkthrough.mp4) covers the solo workspace. The visible app uses a fixed 1280 × 660 viewport. The compositor scales it proportionally to 1920 × 990. The caption strip fills the remaining 90 pixels of the 1920 × 1080 composition.

## Record a new take

Use Node.js 22 or later, Chromium Headless Shell with DevTools begin-frame support, and FFmpeg with libass, libx264, and AAC. Run the commands from the project root.

1. Start Peak with `npm run dev`.
2. Launch Chromium Headless Shell with a fresh isolated profile. Substitute the executable path from your installation.

```powershell
$profile = Join-Path $env:TEMP ('peak-production-' + [guid]::NewGuid())
Start-Process -FilePath 'C:/path/to/chrome-headless-shell.exe' -WindowStyle Hidden -ArgumentList @(
  '--remote-debugging-port=9223', '--enable-begin-frame-control',
  '--run-all-compositor-stages-before-draw', '--autoplay-policy=no-user-gesture-required',
  '--hide-scrollbars', '--disable-gpu', "--user-data-dir=$profile", 'about:blank'
)
```

3. Record the workflow, generate the instrumental, render the final video, and run the media checks.

```powershell
node video-production/record.mjs video-production/work/solo
node video-production/music.mjs video-production/work/solo/instrumental.wav
node video-production/compose.mjs video-production/work/solo
node video-production/inspect.mjs video-production/work/solo video-production/work/solo/peak-walkthrough.mp4
```

Set `PEAK_ORIGIN` and `PEAK_CDP` to use different local ports. Start each take with a fresh browser profile. Source footage, audio stems, cursor coordinates, and timing are saved in the ignored work directory. The composer writes the export there for review before publication.

Set `PEAK_DEMO_ACCOUNT=1` when recording against an isolated authentication and workspace fixture. Use a disposable account with an empty personal workspace. This adds the sign-in warning and a restore into the signed-in workspace using the guest data entered during the take.

Chromium advances one frame and the app clock together. Every action uses real browser input, including pointer movement, task dragging, and typing. The recording profile hides the landing page’s Squad shortcut for this solo take. The Cuelume Bubble graph runs against the same clock and renders to a separate stereo PCM stem. The compositor adds the black macOS-style pointer with its white outline, places captions below the viewport, and mixes the original instrumental under the app sounds.

## Edit and publish

- [Storyboard and chapter breakdown](./STORYBOARD.md)
- [Browser actions and teaching captions](./record.mjs)
- [Frame and app-audio capture](./frame-capture.mjs)
- [Composition and sound mix](./compose.mjs)
- [Editable ASS captions](./captions.ass) and [SRT subtitles](./captions.srt)
- [Original instrumental generator](./music.mjs) and [app sound integration](../src/interface-audio.js)
- [Recording checklist](./RECORDING.md) and [QA results](./QA.md)

Review the full decode, frame count, caption timing, visual samples and sound levels. Copy the approved MP4 and a poster from the same take into `public/guide/`. Copy the generated caption files into this directory and update the media version in `index.html` so returning visitors get the latest take.
