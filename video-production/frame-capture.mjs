import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { join } from 'node:path'

// Peak still schedules its own Web Audio graph. Render it on the same clock
// as the browser frames, even when a screenshot takes longer than one frame.
export const offlineAudio = `(() => {
  const disconnect = AudioNode.prototype.disconnect;
  AudioNode.prototype.disconnect = function(...args) {
    if (!(this.context instanceof TakeAudio)) return disconnect.apply(this,args);
    // Nodes have scheduled stops and envelopes. Keep them connected until the offline render.
  };
  class TakeAudio extends OfflineAudioContext {
    constructor() {
      super(2, 48000 * 240, 48000);
      this.started = performance.now();
      window.peakAudio = this;
    }
    get currentTime() { return (performance.now()-this.started)/1000; }
    get state() { return 'running'; }
    resume() { return Promise.resolve(); }
    suspend() { return Promise.resolve(); }
  }
  window.AudioContext = TakeAudio;
})()`

export async function createFrameCapture({ send, waitForBudget, viewport, frameRate, out }) {
  const file = 'viewport.mkv'
  const encoder = spawn('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(frameRate),
    '-vcodec', 'mjpeg', '-i', 'pipe:0', '-vf', 'format=yuv420p', '-c:v', 'libx264',
    '-threads', '3', '-preset', 'ultrafast', '-crf', '13', join(out,file),
  ], { windowsHide:true, stdio:['pipe','ignore','inherit'] })
  const finished = once(encoder,'close')
  // Surface a terminated encoder through stdin backpressure or close().
  encoder.stdin.on('error',()=>{})
  const {virtualTimeTicksBase} = await send('Emulation.setVirtualTimePolicy',{policy:'pause'})
  let frames=0, enteredMs=0, previous
  const interval=1000/frameRate
  async function advance(ms) {
    const end=enteredMs+ms
    do {
      const virtualEnd=Math.round((frames+1)*interval)
      const budget=virtualEnd-enteredMs
      const expired=waitForBudget()
      await send('Emulation.setVirtualTimePolicy',{policy:'advance',budget})
      await expired
      const drawn=send('HeadlessExperimental.beginFrame',{
        frameTimeTicks:virtualTimeTicksBase+(frames+1)*interval,
        interval, screenshot:{format:'jpeg',quality:94,optimizeForSpeed:true},
      },60000)
      // A transient compositor stall can leave work waiting on the paused page clock.
      const nudge=setTimeout(()=>{void send('Emulation.setVirtualTimePolicy',{policy:'advance',budget:1}).catch(()=>{})},1000)
      let screenshotData
      try{({screenshotData}=await drawn)}finally{clearTimeout(nudge)}
      if(screenshotData)previous=Buffer.from(screenshotData,'base64')
      if(!previous){
        const {data}=await send('Page.captureScreenshot',{format:'jpeg',quality:94})
        previous=Buffer.from(data,'base64')
      }
      if(encoder.stdin.destroyed)throw Error('The frame encoder stopped early.')
      if(!encoder.stdin.write(previous))await once(encoder.stdin,'drain')
      frames++
      enteredMs=virtualEnd
    }while(enteredMs+interval/2<end)
  }
  return {
    advance,
    seconds:()=>frames/frameRate,
    capture:{method:'chromium-begin-frame',framesPerSecond:frameRate,width:viewport.width,height:viewport.height},
    async close(){
      encoder.stdin.end()
      const [exit]=await finished
      if(exit!==0)throw Error('FFmpeg did not finish the viewport take.')
      return file
    },
    stop(){encoder.stdin.end()},
  }
}
