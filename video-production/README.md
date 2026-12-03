# Peak walkthrough production

The [published MP4](../public/guide/peak-walkthrough.mp4) is a capture of the actual Peak browser tab. The full 1280 × 660 viewport scales proportionally to 1920 × 990 and fills the canvas horizontally. A 90 pixel caption strip beneath the app completes the 1920 × 1080 canvas.

## Regenerate the walkthrough

Use Node.js 22 or later, desktop Chromium or Chrome for Testing with tab capture and MediaRecorder, and FFmpeg with libass, libx264, and AAC support. The recording automation uses the browser’s DevTools Protocol directly.

1. Start Peak from the project root with `npm run dev`.
2. Start an isolated Chromium profile with one blank tab. Set the executable path for your installation. The example uses port 9223 and selects the Peak tab by title.

```powershell
$profile = Join-Path $env:TEMP ('peak-production-' + [guid]::NewGuid())
Start-Process -FilePath 'C:/path/to/chrome.exe' -WindowStyle Hidden -ArgumentList @(
  '--no-first-run', '--auto-select-tab-capture-source-by-title=Peak',
  '--enable-usermedia-screen-capturing', '--disable-backgrounding-occluded-windows',
  '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--remote-debugging-port=9223',
  "--user-data-dir=$profile", 'about:blank'
)
```

3. Record the live workflow and render the instrumental and final video.

```powershell
node video-production/record.mjs
node video-production/music.mjs
node video-production/compose.mjs
```

`PEAK_ORIGIN` can point to another local app port. `PEAK_CDP` can point to the DevTools port of the isolated browser. All three scripts accept an alternate output location as the first argument. For the music script, pass the full WAV path inside the take directory. The composer saves its MP4 inside the take directory by default and rejects a take with changing viewport dimensions. Review the MP4 before replacing the published Guide file.

The recorder stores one continuous tab video in `viewport.webm`, native `tab-audio-*.webm` stems, and timing in `take.json`. It rejects a profile with existing Peak workspace data. The composer preserves the continuous take, adds ASS and SRT captions, draws the macOS-style pointer at the recorded control positions, and mixes the native cues with the original instrumental. Keep intermediate captures in the ignored `work/` directory, or use an external working folder.

Run `node video-production/inspect.mjs <take-directory> <rendered-mp4>` before replacing the Guide. Check `nativeCadenceCheckPassed` for the source recording and watch the finished export. A 60 fps MP4 can still contain repeated frames if the capture delivered fewer frames.

## Edit the production

- [record.mjs](./record.mjs) contains the real interaction sequence, caption copy, pacing, and cursor movement.
- [compose.mjs](./compose.mjs) controls the 16:9 layout, caption styling, audio ducking and the H.264/AAC export.
- [captions.ass](./captions.ass) is the styled caption source for this release. [captions.srt](./captions.srt) is the plain subtitle export.
- For an existing take, edit the caption text and times in `work/take.json`, then rerun the composer to regenerate both caption files and the MP4.
- [music.mjs](./music.mjs) synthesizes the original instrumental used in this recording. No external songs are used.
- The tab track captures the original [Cuelume Bubble integration](../src/interface-audio.js) as the real actions occur. Focus Music track cards are previewed visually in the demo, with no streamed songs included in the mix.
- [Storyboard](./STORYBOARD.md) documents the tutorial sequence. [QA](./QA.md) records the checks and production limitations.
