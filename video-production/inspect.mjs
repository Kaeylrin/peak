import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const work = resolve(process.argv[2] ?? 'video-production/work')
const output = resolve(process.argv[3] ?? 'public/guide/peak-walkthrough.mp4')

function run(command, args) {
  const result = spawnSync(command, args, { encoding: 'utf8', windowsHide: true, maxBuffer: 8 * 1024 * 1024 })
  if (result.error) throw result.error
  if (result.status !== 0) throw Error(result.stderr)
  return result
}

const source = join(work, 'viewport.ffconcat')
const records = JSON.parse(run('ffprobe', [
  '-v', 'error', '-f', 'concat', '-safe', '0', '-select_streams', 'v:0', '-show_frames', '-show_entries',
  'frame=best_effort_timestamp_time,width,height', '-of', 'json', source,
]).stdout).frames
const dimensions = [...new Set(records.map(({ width, height }) => width + '×' + height))]
const timestamps = records.map(({ best_effort_timestamp_time: time }) => Number(time))
const intervals = timestamps.slice(1).map((time, index) => (time - timestamps[index]) * 1000)
const activeIntervals = intervals.filter(ms => ms > 0 && ms <= 50).sort((a,b) => a-b)
const sourceTiming = {
  dimensions,
  sourceFrames: records.length,
  firstTimestampSeconds: timestamps[0],
  lastTimestampSeconds: timestamps.at(-1),
  intervalsAtMost50ms: activeIntervals.length,
  medianOfIntervalsAtMost50ms: Math.round(activeIntervals[Math.floor(activeIntervals.length / 2)] * 10) / 10,
}

const final = JSON.parse(run('ffprobe', [
  '-v', 'error', '-show_entries', 'stream=codec_name,width,height,avg_frame_rate,channels,sample_rate,nb_frames:format=duration,size',
  '-of', 'json', output,
]).stdout)

function volume(path) {
  return run('ffmpeg', ['-nostats', '-i', path, '-vn', '-af', 'volumedetect', '-f', 'null', '-'])
    .stderr.split(/\r?\n/).filter(line => /(?:mean|max)_volume/.test(line))
    .map(line => line.slice(line.indexOf(']') + 2))
}
const scan = run('ffmpeg', ['-nostats', '-i', output, '-vf', 'blackdetect=d=0.10:pic_th=0.98:pix_th=0.02', '-f', 'null', '-'])
const blackFrames = scan.stderr.split(/\r?\n/).filter(line => /black_start:/.test(line))
const { audio } = JSON.parse(readFileSync(join(work,'take.json'),'utf8'))
const sourceVolume = audio.map(({filename,offset})=>({filename,offset,levels:volume(join(work,filename))}))
console.log(JSON.stringify({ sourceTiming, sourceVolume, final, finalVolume: volume(output), blackFrames }, null, 2))
