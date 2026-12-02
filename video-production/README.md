# Peak walkthrough production

The [published MP4](../public/guide/peak-walkthrough.mp4) is a capture of the actual Peak browser tab. The video uses a 1920 × 1080 canvas with a 1760 × 990 region for the app, an 80 pixel gutter on each side, and a 90 pixel caption strip. The compositor trims unused Chromium capture-surface padding and scales the complete, 16:9 application viewport into that region.

## Regenerate the walkthrough

Use Node.js 22 or later, Microsoft Edge with Chromium tab capture, and FFmpeg with libass, libx264, and AAC support. The recording automation uses the browser’s DevTools Protocol directly, with no additional production dependencies.

1. Start Peak from the project root with `npm run dev`.
2. Start an isolated Edge profile with one blank tab. The example uses port 9223. Leave the regular browser profile out of the recording.

```powershell
$profile = Join-Path $env:TEMP ('peak-production-' + [guid]::NewGuid())
$edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
Start-Process -FilePath $edge -WindowStyle Hidden -ArgumentList @(
  '--headless=new', '--disable-gpu', '--run-all-compositor-stages-before-draw',
  '--disable-features=CalculateNativeWinOcclusion', '--remote-debugging-port=9223',
  '--auto-select-tab-capture-source-by-title=Peak', "--user-data-dir=$profile", 'about:blank'
)
```

3. Record the live workflow and render the instrumental and final video.

```powershell
node video-production/record.mjs
node video-production/music.mjs
node video-production/compose.mjs
```

`PEAK_ORIGIN` can point to another local app port. `PEAK_CDP` can point to the DevTools port of the isolated browser. All three scripts accept an alternate output location as the first argument. For the music script, pass the full WAV path inside the take directory. The composer also accepts an optional final MP4 path as the second argument.

The recorder stores the native viewport frames, their timestamped `viewport.ffconcat` manifest, `tab-audio.webm`, and `take.json` in the take directory. It requires browser-tab audio and rejects a profile with existing Peak workspace data. The composer generates ASS and SRT captions, draws the pointer at the recorded control positions, and mixes the native cues with the original instrumental. Keep intermediate captures in the ignored `work/` directory, or use an external working folder.

## Edit the production

- [record.mjs](./record.mjs) contains the real interaction sequence, caption copy, pacing, and cursor movement.
- [compose.mjs](./compose.mjs) controls the 16:9 layout, caption styling, audio ducking and the H.264/AAC export.
- [captions.ass](./captions.ass) is the styled caption source for this release. [captions.srt](./captions.srt) is the plain subtitle export.
- For an existing take, edit the caption text and times in `work/take.json`, then rerun the composer to regenerate both caption files and the MP4.
- [music.mjs](./music.mjs) synthesizes the original instrumental used in this recording. No external songs are used.
- The tab track captures the original [Cuelume Bubble integration](../src/interface-audio.js) as the real actions occur. Focus Music track cards are previewed visually in the demo, with no streamed songs included in the mix.
- [Storyboard](./STORYBOARD.md) documents the tutorial sequence. [QA](./QA.md) records the checks and production limitations.
