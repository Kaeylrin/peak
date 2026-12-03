import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'

const work = resolve(process.argv[2] ?? 'video-production/work')
const output = resolve(process.argv[3] ?? 'public/guide/peak-walkthrough.mp4')
const reuseVideo = process.argv[4] ? resolve(process.argv[4]) : null
const { seconds, captions, movements, clicks, audio } = JSON.parse(readFileSync(join(work, 'take.json'), 'utf8'))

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
    `Dialogue: 0,${window},Heading,,0,0,0,,{\\pos(34,1012)\\fad(130,85)}${heading}`,
    `Dialogue: 0,${window},Body,,0,0,0,,{\\pos(34,1046)\\fad(130,85)}${instruction}`,
  ]
})
writeFileSync(join(work, 'captions.ass'), script + events.join('\n') + '\n')
writeFileSync(join(work, 'captions.srt'), subtitles.join('\n'))

const pointerEvents = []
const cursorShape = 'm 1 1 l 1 25 7 19 12 30 16 28 12 17 22 17'
const cursorInk = '\\1c&H161312&\\3c&HEFEFF1&'
const circle = 'm 12 0 b 19 0 24 5 24 12 b 24 19 19 24 12 24 b 5 24 0 19 0 12 b 0 5 5 0 12 0'
const clip = '\\clip(0,0,1920,990)'
const contentScale = 1.5
function pointerEvent(start, end, x, y, shape, overrides='', layer=1) {
  pointerEvents.push(`Dialogue: ${layer},${time(start,2)},${time(end,2)},Body,,0,0,0,,{\\an7\\pos(${x},${y})${clip}\\bord1.6\\shad0\\p1${overrides}}${shape}`)
}
let cursor = [1085,165]
let spanIndex = 0
let active = null
for(let frame=0;frame<Math.floor(seconds*60);frame++){
  const at = frame/60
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
for(const {at,x,y} of clicks)pointerEvent(at,Math.min(seconds,at+.24),
  Math.round(x*contentScale)-12,Math.round(y*contentScale)-12,circle,'\\alpha&H70&\\fad(15,180)',0)
writeFileSync(join(work, 'pointer.ass'), script + pointerEvents.join('\n') + '\n')

const video = '[0:v]tpad=stop_mode=clone:stop_duration=0.06,'+
  'framerate=fps=60:interp_start=48:interp_end=208:scene=5,fps=60,scale=1920:990:flags=lanczos,pad=1920:1080:0:0:0x121316,' +
  'drawbox=y=990:x=0:w=1920:h=1:color=0x525357:t=fill,ass=pointer.ass,ass=captions.ass,format=yuv420p[video]'
const soundParts = audio.map(({offset},index)=>'['+(index+1)+':a]aresample=48000:async=1000:first_pts=0,aformat=channel_layouts=stereo,'+
  'adelay='+Math.round(offset*1000)+':all=1[part'+index+'];').join('')
const audioMix = soundParts +
  audio.map((_,index)=>'[part'+index+']').join('')+'amix=inputs='+audio.length+':duration=longest:normalize=0,'+
  'highpass=f=48,volume=2.0,apad=whole_dur='+seconds.toFixed(3)+',asplit[cue][key];' +
  '['+(audio.length+1)+':a]loudnorm=I=-32:LRA=7:TP=-7,aresample=48000,afade=t=in:d=1.1,' +
  'afade=t=out:st=' + (seconds - 2.4).toFixed(3) + ':d=2.4[music];' +
  '[music][key]sidechaincompress=threshold=0.025:ratio=4:attack=8:release=260[bed];' +
  '[cue][bed]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.83:level=false:latency=true,'+
  'aresample=48000:async=1000:first_pts=0[audio]'

const result = spawnSync('ffmpeg', [
  '-hide_banner', '-loglevel', 'error', '-y',
  ...(reuseVideo?['-i',reuseVideo]:['-f','concat','-safe','0','-i','viewport.ffconcat']),
  ...audio.flatMap(({filename})=>['-i',filename]), '-i', 'instrumental.wav',
  '-filter_complex', (reuseVideo?'':video+';')+audioMix, '-map', reuseVideo?'0:v:0':'[video]', '-map', '[audio]',
  '-t', seconds.toFixed(3), ...(reuseVideo?['-c:v','copy']:['-c:v','libx264','-preset','fast','-crf','18']),
  '-c:a', 'aac', '-ar', '48000', '-b:a', '192k', '-movflags', '+faststart', output,
], { cwd: work, stdio: 'inherit', windowsHide: true })
if (result.error) throw result.error
if (result.status !== 0) throw Error('FFmpeg could not finish the walkthrough')
console.log(output)
