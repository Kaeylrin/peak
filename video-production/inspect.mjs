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

const { audio, video, movements, capture, seconds } = JSON.parse(readFileSync(join(work,'take.json'),'utf8'))
const source = join(work, video)
const records = JSON.parse(run('ffprobe', [
  '-v', 'error', '-select_streams', 'v:0', '-show_frames', '-show_entries',
  'frame=best_effort_timestamp_time,width,height', '-of', 'json', source,
]).stdout).frames
const dimensions = [...new Set(records.map(({ width, height }) => width + '×' + height))]
const timestamps = records.map(({ best_effort_timestamp_time: time }) => Number(time))
const intervals = timestamps.slice(1).map((time, index) => (time - timestamps[index]) * 1000)
const activeIntervals = intervals.filter((ms,index)=>ms>0 && movements.some(({start,end})=>
  timestamps[index]>=start && timestamps[index+1]<=end)).sort((a,b) => a-b)
const percentile = (share) => activeIntervals.length ?
  Math.round(activeIntervals[Math.floor((activeIntervals.length-1)*share)]*10)/10 : null
const exposureSeconds = timestamps.at(-1) - timestamps[0]
const nativeFps = exposureSeconds > 0 ? (records.length - 1) / exposureSeconds : 0
const continuousViewport = dimensions.length === 1 && dimensions[0] ===
  ((capture?.width??1280)+'×'+(capture?.height??660))
const timelineFrames=capture?Math.round(seconds*capture.framesPerSecond):null
const sourceTiming = {
  dimensions,
  sourceFrames: records.length,
  captureMethod:capture?.method??'tab-media-recorder',
  timelineFrames,
  nativeFps: Math.round(nativeFps * 100) / 100,
  continuousViewport,
  nativeCadenceCheckPassed: continuousViewport && nativeFps >= 59.8 &&
    (!timelineFrames||timelineFrames===records.length) && intervals.every((ms) => ms > 0 && ms < 20),
  firstTimestampSeconds: timestamps[0],
  lastTimestampSeconds: timestamps.at(-1),
  movementIntervalCount: activeIntervals.length,
  medianMovementIntervalMs: percentile(.5),
  p95MovementIntervalMs: percentile(.95),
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
const sourceVolume = audio.map(({filename,offset})=>({filename,offset,levels:volume(join(work,filename))}))
const finalVolume=volume(output)
const [picture,sound]=final.streams
const exportCheckPassed=picture?.codec_name==='h264'&&picture.width===1920&&picture.height===1080&&
  picture.avg_frame_rate===(capture?.framesPerSecond??60)+'/1'&&(!timelineFrames||Number(picture.nb_frames)===timelineFrames)&&
  sound?.codec_name==='aac'&&sound.sample_rate==='48000'&&sound.channels===2
console.log(JSON.stringify({ sourceTiming, sourceVolume, final, finalVolume, blackFrames, exportCheckPassed }, null, 2))
if(capture&&(!sourceTiming.nativeCadenceCheckPassed||!exportCheckPassed||blackFrames.length))process.exitCode=1
