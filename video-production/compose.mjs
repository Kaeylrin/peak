import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'

const work = resolve(process.argv[2] ?? 'video-production/work')
const output = resolve(process.argv[3] ?? join(work, 'peak-walkthrough.mp4'))
const reuseVideo = process.argv[4] ? resolve(process.argv[4]) : null
const { seconds, captions, movements, audio, capture, video: viewport } = JSON.parse(readFileSync(join(work, 'take.json'), 'utf8'))
const width=capture?.width??1280
const height=capture?.height??660
const fps=capture?.framesPerSecond??60
if (!reuseVideo) {
  const frames = spawnSync('ffprobe', [
    '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'frame=width,height', '-of', 'csv=p=0', join(work, viewport),
  ], { encoding: 'utf8', windowsHide: true })
  if (frames.error) throw frames.error
  if (frames.status !== 0) throw Error(frames.stderr.trim() || 'Could not read the recorded viewport.')
  const dimensions=frames.stdout.trim().split(/\r?\n/).filter(Boolean)
    .map(line=>line.split(',').slice(0,2).join(','))
  const sizes = new Set(dimensions)
  if (sizes.size !== 1 || !sizes.has(width+','+height)) {
    throw Error('Expected a stable '+width+'×'+height+' viewport. Found '+[...sizes].join(' and ')+'.')
  }
  if(capture&&dimensions.length!==Math.round(seconds*fps))throw Error('Viewport frame count did not match the take timeline.')
}

function time(seconds, digits) {
  const scale = 10 ** digits
  const ticks = Math.round(seconds * scale)
  const whole = Math.floor(ticks / scale)
  const clock = [Math.floor(whole / 3600), Math.floor(whole / 60) % 60, whole % 60]
    .map(value => String(value).padStart(2, '0')).join(':')
  return clock + (digits === 3 ? ',' : '.') + String(ticks % scale).padStart(digits, '0')
}

const script = `[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Heading,Arial,30,&H00EFEFF1,&H00EFEFF1,&H00161312,&H00161312,-1,0,0,0,100,100,0,0,1,0,0,4,0,0,0,1
Style: Body,Arial,31,&H00DDDDDF,&H00DDDDDF,&H00161312,&H00161312,0,0,0,0,100,100,0,0,1,0,0,4,0,0,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`
const subtitles = []
const events = captions.flatMap(({ start, title, instruction }, index) => {
  const end = captions[index + 1]?.start ?? seconds
  const heading = 'STEP ' + String(index + 1).padStart(2, '0') + '   ' + title
  const window = time(start, 2) + ',' + time(end, 2)
  subtitles.push(`${index + 1}\n${time(start, 3)} --> ${time(end, 3)}\n${heading}\n${instruction}\n`)
  return [
    `Dialogue: 0,${window},Heading,,0,0,0,,{\\pos(34,1012)}${heading}`,
    `Dialogue: 0,${window},Body,,0,0,0,,{\\pos(34,1046)}${instruction}`,
  ]
})
writeFileSync(join(work, 'captions.ass'), script + events.join('\n') + '\n')
writeFileSync(join(work, 'captions.srt'), subtitles.join('\n'))

const pointerEvents = []
const cursorShape = 'm 2 1 l 2 24 8 18 13 29 17 27 12 17 22 17 2 1'
const cursorInk = '\\1c&H111111&\\3c&HFFFFFF&'
const clip = '\\clip(0,0,1920,990)'
const contentScale = 1920 / width
function pointerEvent(start, end, x, y, shape, overrides='', layer=1) {
  pointerEvents.push(`Dialogue: ${layer},${time(start,2)},${time(end,2)},Body,,0,0,0,,{\\an7\\pos(${x},${y})${clip}\\bord1.6\\shad0\\p1${overrides}}${shape}`)
}
let cursor = [1085,165]
let spanIndex = 0
let active = null
for(let frame=0;frame<Math.round(seconds*fps);frame++){
  const at = frame/fps
  let span = movements[spanIndex]
  while (span && span.end<=at) {
    cursor = span.to
    span = movements[++spanIndex]
  }
  let position=cursor
  if(span && span.start<=at) {
    const p=(at-span.start)/(span.end-span.start)
    const eased=p*p*(3-2*p)
    position=span.from.map((value,index)=>value+(span.to[index]-value)*eased)
  }
  const x=Math.round(position[0]*contentScale), y=Math.round(position[1]*contentScale)
  if(active?.x===x&&active.y===y)continue
  if(active)pointerEvent(active.start,at,active.x,active.y,cursorShape,cursorInk)
  active={start:at,x,y}
}
if(active)pointerEvent(active.start,seconds,active.x,active.y,cursorShape,cursorInk)
writeFileSync(join(work, 'pointer.ass'), script + pointerEvents.join('\n') + '\n')

const sourceVideo=capture?'[0:v]':'[0:v]tpad=stop_mode=clone:stop_duration=0.25,fps=60,'
const video = sourceVideo+(width===1920&&height===990?'':'scale=1920:990:flags=lanczos,')+'pad=1920:1080:0:0:0x121316,' +
  'drawbox=y=990:x=0:w=1920:h=1:color=0x525357:t=fill,ass=pointer.ass,ass=captions.ass,format=yuv420p[video]'
const soundParts = audio.map(({offset},index)=>'['+(index+1)+':a]aresample=48000:async=1000:first_pts=0,aformat=channel_layouts=stereo,'+
  'adelay='+Math.round(offset*1000)+':all=1[part'+index+'];').join('')
const audioMix = soundParts +
  audio.map((_,index)=>'[part'+index+']').join('')+'amix=inputs='+audio.length+':duration=longest:normalize=0,'+
  'highpass=f=48,volume=3.0,apad=whole_dur='+seconds.toFixed(3)+',asplit[cue][key];' +
  '['+(audio.length+1)+':a]loudnorm=I=-32:LRA=7:TP=-7,aresample=48000[music];' +
  '[music][key]sidechaincompress=threshold=0.025:ratio=4:attack=8:release=260[bed];' +
  '[cue][bed]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.83:level=false:latency=true,'+
  'loudnorm=I=-24:LRA=7:TP=-2,aresample=48000:async=1000:first_pts=0[audio]'

const result = spawnSync('ffmpeg', [
  '-hide_banner', '-loglevel', 'error', '-y',
  '-i', reuseVideo ?? viewport,
  ...audio.flatMap(({filename})=>['-i',filename]), '-i', 'instrumental.wav',
  '-filter_complex', (reuseVideo?'':video+';')+audioMix, '-map', reuseVideo?'0:v:0':'[video]', '-map', '[audio]',
  '-t', seconds.toFixed(3), ...(reuseVideo?['-c:v','copy']:['-c:v','libx264','-preset','fast','-crf','17','-r',String(fps),'-fps_mode','cfr']),
  '-c:a', 'aac', '-ar', '48000', '-b:a', '192k', '-movflags', '+faststart', output,
], { cwd: work, stdio: 'inherit', windowsHide: true })
if (result.error) throw result.error
if (result.status !== 0) throw Error('FFmpeg could not finish the walkthrough')
console.log(output)
