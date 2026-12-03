import fs from 'node:fs'
import {dirname,join} from 'node:path'
const file=process.argv[2] ?? join('video-production','work','instrumental.wav')
const takeFile=join(dirname(file),'take.json')
const duration=fs.existsSync(takeFile)?JSON.parse(fs.readFileSync(takeFile,'utf8')).seconds:130
const rate=48000, length=Math.ceil(duration), beat=60/76
const left=new Float32Array(rate*length),right=new Float32Array(left.length)
let seed=29487
function noise(){
 seed=(Math.imul(1664525,seed)+1013904223)>>>0
 return seed/2147483648-1
}
const freq = note => 440*2**((note-69)/12)
const TAU=2*Math.PI
function tone(at,note,seconds,volume,pan,voice){
 const start=Math.round(at*rate), size=Math.min(Math.round(seconds*rate),left.length-start)
 const w=TAU*freq(note)
 const l=Math.sqrt((1-pan)/2)*volume,r=Math.sqrt((1+pan)/2)*volume
 for(let i=0;i<size;i++){
  const t=i/rate, phase=w*t
  let sample
  if(voice==='pad'){
   const env=Math.min(1,t/.48)*Math.min(1,(seconds-t)/.62)
   sample=env*(Math.sin(phase)+.18*Math.sin(phase*2.002)+.15*Math.sin(phase*1.0014+.4))
  }else if(voice==='bass'){
   const env=Math.min(1,t/.065)*Math.min(1,(seconds-t)/.24)*Math.exp(-1.3*t)
   sample=env*(Math.sin(phase)+.15*Math.sin(phase*2))
  }else{
   const env=Math.min(1,t/.025)*Math.min(1,(seconds-t)/.22)*Math.exp(-2*t)
   sample=env*(Math.sin(phase+.37*Math.exp(-3.1*t)*Math.sin(1.99*phase))+.085*Math.sin(phase*3.01))
  }
  left[start+i]+=sample*l
  right[start+i]+=sample*r
 }
}
function percussion(at,volume,type){
 const start=Math.round(at*rate)
 const seconds=type==='kick'?.24:.10
 const size=Math.min(Math.round(seconds*rate),left.length-start)
 let last=0
 for(let i=0;i<size;i++){
  const t=i/rate
  let sound
  if(type==='kick')sound=Math.sin(TAU*(51*t+3.6*(1-Math.exp(-28*t))))*Math.exp(-20*t)
  else{
   const n=noise()
   sound=(n-last)*Math.exp(-65*t)
   last=n
  }
  const sample=sound*volume*Math.min(1,t/.004)*Math.min(1,(seconds-t)/.022)
  left[start+i]+=sample
  right[start+i]+=sample*(type==='kick'?1:.68)
 }
}
const chords=[
 {root:38,notes:[57,61,64,66],top:[73,76,78]},
 {root:42,notes:[57,61,64,68],top:[76,73,71]},
 {root:40,notes:[56,59,61,66],top:[71,73,76]},
 {root:45,notes:[57,59,61,64],top:[76,78,73]},
 {root:38,notes:[57,61,64,66],top:[69,73,76]},
 {root:42,notes:[57,61,64,68],top:[78,76,73]},
 {root:40,notes:[56,59,61,66],top:[71,73,71]},
 {root:45,notes:[57,59,61,64],top:[69,73,76]}
]
for(let bar=0;bar*4*beat<length;bar++){
 const {root,notes,top}=chords[bar%8]
 const start=bar*4*beat
 notes.forEach((note,index)=>tone(start+.025*index,note,4.5*beat,.023,(index-1.5)*.43,'pad'))
 tone(start+.035,root,1.45*beat,.085,0,'bass')
 tone(start+2.45*beat,root+12,1.15*beat,.048,0,'bass')
 const offsets=bar%2?[.48,1.28,2.13,3.07]:[.43,1.16,1.92,2.62]
 notes.forEach((note,index)=>tone(start+offsets[index]*beat,note,1.95,.063,(index-1.5)*.32,'keys'))
 top.forEach((note,index)=>{
  const at=start+([.94,2.03,3.12][index]+(bar%2)*.15)*beat
  tone(at,note,1.55,.031,(index-1)*.28,'keys')
  tone(at+.31,note,1.22,.009,(1-index)*.58,'keys')
 })
 percussion(start,.039,'kick')
 percussion(start+2.48*beat,.027,'kick')
 percussion(start+1.49*beat,.006,'hat')
 percussion(start+3.52*beat,.008,'hat')
}
const buffer=Buffer.alloc(44+left.length*4)
buffer.write('RIFF',0);buffer.writeUInt32LE(buffer.length-8,4)
buffer.write('WAVEfmt ',8);buffer.writeUInt32LE(16,16)
buffer.writeUInt16LE(1,20);buffer.writeUInt16LE(2,22)
buffer.writeUInt32LE(rate,24);buffer.writeUInt32LE(rate*4,28)
buffer.writeUInt16LE(4,32);buffer.writeUInt16LE(16,34)
buffer.write('data',36);buffer.writeUInt32LE(buffer.length-44,40)
for(let i=0;i<left.length;i++){
 const envelope=Math.max(0,Math.min(1,i/(rate*.45),(duration-i/rate)/1.2))
 buffer.writeInt16LE(Math.round(Math.tanh(left[i]*1.4)*30000*envelope),44+i*4)
 buffer.writeInt16LE(Math.round(Math.tanh(right[i]*1.4)*30000*envelope),46+i*4)
}
fs.writeFileSync(file,buffer)
console.log(file)
