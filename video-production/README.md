# Peak walkthrough production

The [Guide video](../public/guide/peak-walkthrough.mp4) covers the solo workspace. The app is captured at a fixed native 1920 × 990 resolution with 150% interface zoom for readable controls. The compositor preserves those pixels and adds a 90 px caption strip for the 1920 × 1080 export. No viewport upscaling is needed.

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

Chromium advances one frame and the app clock together. Every action uses real browser input, including pointer movement, task dragging, and typing. The recording profile hides the account and Squad shortcuts for this guest walkthrough. The Cuelume Bubble graph runs against the same clock and renders to a separate stereo PCM stem. The compositor adds the black macOS-style pointer with its white outline, places captions below the viewport, and mixes the original instrumental under the app sounds.

## Record the Squad walkthrough

Use the same capture and composition tools with `PEAK_SCENE=squad`. Start from a production preview with Squad enabled so a source edit cannot interrupt the capture. The recording browser uses a local sample account and sample tasks. Its requests to the configured Supabase project are blocked, and the invite shown in the recording is fictional.

```powershell
$env:PEAK_ORIGIN = 'http://127.0.0.1:4173/'
$env:PEAK_SCENE = 'squad'
node video-production/record.mjs video-production/work/squad
node video-production/music.mjs video-production/work/squad/instrumental.wav
node video-production/compose.mjs video-production/work/squad
node video-production/inspect.mjs video-production/work/squad video-production/work/squad/peak-walkthrough.mp4
```

The take follows creating a Squad, moving a board task, starting and stopping group focus, changing profile privacy, and finding an invite to share. The player and written instructions for joining and scheduling appear together under **Getting started with Squad** in the Guide.

## Edit and publish

To refresh only Notes, use a separate isolated browser and set `PEAK_SCENE=notes`
and `PEAK_SCENE_FIXTURE` to a JSON guest workspace matching the original take's
state immediately before Notes. Run `record.mjs` into a new work directory. This
mode records only Notes, including Write, Read, search, and the return to Today.
It uses the same native resolution, frame rate, pointer, and sound capture.

Run `node video-production/replace-notes.mjs ORIGINAL_TAKE NOTES_TAKE OUTPUT_TAKE`
to replace the original Notes window, then run `music.mjs`, `compose.mjs`, and
`inspect.mjs` against the output take. The replacement preserves the original
frames and app cues outside that window, shifts subsequent caption and pointer
times, and uses a lossless intermediate. Review both joins before publication.

- [Storyboard and chapter breakdown](./STORYBOARD.md)
- [Browser actions and teaching captions](./record.mjs)
- [Frame and app-audio capture](./frame-capture.mjs)
- [Composition and sound mix](./compose.mjs)
- [Editable ASS captions](./captions.ass) and [SRT subtitles](./captions.srt)
- [Original instrumental generator](./music.mjs) and [app sound integration](../src/interface-audio.js)
- [Recording checklist](./RECORDING.md) and [QA results](./QA.md)

Review the full decode, frame count, caption timing, visual samples and sound levels. Copy the approved MP4 and a poster from the same take into `public/guide/`. Copy the generated caption files into this directory and update the media version in `index.html` so returning visitors get the latest take.
