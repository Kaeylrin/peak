import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'

const [baseDir, sceneDir, outputDir] = process.argv.slice(2).map(path => resolve(path))
if (!baseDir || !sceneDir || !outputDir) throw Error('Supply the original take, Notes scene, and output directory.')
const read = directory => JSON.parse(readFileSync(join(directory, 'take.json'), 'utf8'))
const base = read(baseDir), scene = read(sceneDir), fps = base.capture.framesPerSecond
assert.equal(fps, 60)
assert.deepEqual(scene.capture, base.capture)
const start = base.captions.find(caption => caption.title === 'Notes').start
const end = base.captions.find(caption => caption.title === 'Quick Capture').start
const first = Math.round(start * fps), last = Math.round(end * fps)
const inserted = Math.round(scene.seconds * fps), total = Math.round(base.seconds * fps) - (last - first) + inserted
const delta = (inserted - (last - first)) / fps
mkdirSync(outputDir, { recursive: true })

function run(args) {
  const result = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit', windowsHide: true })
  if (result.error) throw result.error
  if (result.status !== 0) throw Error('Could not replace the Notes scene.')
}

// Reuse every original frame outside the Notes window. The intermediate is
// lossless so this edit does not add another lossy generation before export.
run(['-i', join(baseDir, base.video), '-i', join(sceneDir, scene.video),
  '-filter_complex', '[0:v]split[a][b];' +
    '[a]trim=end_frame=' + first + ',setpts=N/(' + fps + '*TB)[before];' +
    '[1:v]setpts=N/(' + fps + '*TB)[middle];' +
    '[b]trim=start_frame=' + last + ',setpts=N/(' + fps + '*TB)[after];' +
    '[before][middle][after]concat=n=3:v=1:a=0,setpts=N/(' + fps + '*TB)[video]',
  '-map', '[video]', '-an', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '0',
  '-r', String(fps), '-fps_mode', 'cfr', join(outputDir, 'viewport.mkv')])

assert.equal(base.audio.length, 1)
assert.equal(scene.audio.length, 1)
const samplesPerFrame = 48000 / fps
run(['-i', join(baseDir, base.audio[0].filename), '-i', join(sceneDir, scene.audio[0].filename),
  '-filter_complex', '[0:a]adelay=' + Math.round(base.audio[0].offset * 1000) + ':all=1,' +
    'apad=whole_len=' + Math.round(base.seconds * 48000) + ',asplit[a][b];' +
    '[a]atrim=end_sample=' + first * samplesPerFrame + ',asetpts=PTS-STARTPTS[before];' +
    '[1:a]adelay=' + Math.round(scene.audio[0].offset * 1000) + ':all=1,' +
    'apad=whole_len=' + inserted * samplesPerFrame + ',atrim=end_sample=' + inserted * samplesPerFrame + ',asetpts=PTS-STARTPTS[middle];' +
    '[b]atrim=start_sample=' + last * samplesPerFrame + ',asetpts=PTS-STARTPTS[after];' +
    '[before][middle][after]concat=n=3:v=0:a=1[audio]',
  '-map', '[audio]', '-c:a', 'pcm_s16le', '-ar', '48000', '-ac', '2', join(outputDir, 'app-cues.wav')])

const shiftMovement = (movement, shift) => ({ ...movement, start: movement.start + shift, end: movement.end + shift })
const timeline = {
  captions: [
    ...base.captions.filter(caption => caption.start < start),
    ...scene.captions.map((caption, index) => ({ ...caption, start: index ? start + caption.start : start })),
    ...base.captions.filter(caption => caption.start >= end).map(caption => ({ ...caption, start: caption.start + delta })),
  ],
  seconds: total / fps,
  movements: [
    ...base.movements.filter(movement => movement.end <= start),
    ...scene.movements.map(movement => shiftMovement(movement, start)),
    ...base.movements.filter(movement => movement.start >= end).map(movement => shiftMovement(movement, delta)),
  ],
  video: 'viewport.mkv', capture: base.capture,
  edits: [{ scene: 'Notes', firstOriginalFrame: first, endOriginalFrame: last, insertedFrames: inserted,
    retainedOriginalFrames: Math.round(base.seconds * fps) - (last - first) }],
}
writeFileSync(join(outputDir, 'timeline.json'), JSON.stringify(timeline, null, 2) + '\n')
writeFileSync(join(outputDir, 'take.json'), JSON.stringify({ ...timeline, audio: [{ filename: 'app-cues.wav', offset: 0 }] }, null, 2) + '\n')
console.log(JSON.stringify({ originalFrames: Math.round(base.seconds * fps), replacedFrames: last - first, insertedFrames: inserted, totalFrames: total, seconds: timeline.seconds }))
