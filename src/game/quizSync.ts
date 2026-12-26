// One clock per connected phone. The TV measures round trips itself. A
// handset timestamp is useful for display, but never trusted to rank a tap.
export const readyWaitMs = 2500;
type Sample = {latency:number; offset:number; time:number};
export class QuizSync {
  private probe?:number;
  private preload?:{id:string; sent:number};
  private samples:Sample[]=[];
  private frozen?:Sample;
  private scheduled?:string;
  ready?:string;

  ping(sent:number) {
    this.probe=sent;
    return {type:'clock',sent};
  }

  prepare(id:string, sent:number) {
    this.preload={id,sent};
  }

  receive(message:{sent?:unknown; clientTime?:unknown; id?:unknown}, now:number) {
    const {sent,clientTime,id}=message;
    if (typeof sent!=='number' || !Number.isSafeInteger(sent) || typeof clientTime!=='number' ||
        !Number.isSafeInteger(clientTime) || now<sent) return false;
    if (typeof id==='string') {
      if (!this.preload || this.preload.id!==id || this.preload.sent!==sent) return false;
      this.ready=id;
      this.preload=undefined;
    } else {
      if (this.probe!==sent) return false;
      this.probe=undefined;
    }
    const latency=(now-sent)/2;
    this.samples=[{time:now,latency,offset:sent+latency-clientTime},...this.samples.slice(0,4)];
    return true;
  }

  // Use the least congested recent trip. Freeze the clock during a question
  // so another player's answer or a delayed heartbeat can't shift the timer.
  schedule(id:string, now:number) {
    if (this.scheduled!==id || !this.frozen) {
      this.scheduled=id;
      this.frozen=this.samples.filter(s=>now-s.time<16000).sort((a,b)=>a.latency-b.latency)[0];
    }
    return this.frozen?.offset;
  }

  get latency() {
    return this.frozen?.latency;
  }
}
