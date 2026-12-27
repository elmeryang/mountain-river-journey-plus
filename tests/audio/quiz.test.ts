import { rollSound } from '../../src/audio/RollSound';
import { prepareQuiz, quizScript, readQuiz } from '../../src/audio/quiz';
import { questions } from '../../src/game/quiz';

const [question,...options]=questions.shenyang![2].split('|');
const script=quizScript({question,options})!;

afterEach(()=>{
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('keeps each label in place when shuffling all three answers',()=>{
  const original=script.parts;
  for (const [a,b,c] of [[2,1,0],[2,0,1],[1,0,2],[0,2,1],[1,2,0],[0,1,2]]) {
    const shuffled=quizScript({question,options:[options[a],options[b],options[c]]})!;
    const positions=[0,1,2+2*a,3,2+2*b,5,2+2*c];
    expect(shuffled.parts.map(p=>p.offset)).toEqual(positions.map(i=>original[i].offset));
    expect(shuffled.duration).toBe(script.duration);
    for(const i of [1,3,5]) {
      const letter=shuffled.parts[i];
      expect(shuffled.parts[i+1].at-letter.at-letter.ms).toBe(95);
    }
    expect(shuffled.parts.every((p,i,list)=>!i || list[i-1].at+list[i-1].ms<p.at)).toBe(true);
  }
  expect(quizScript({question,options:['新选项',...options.slice(1)]})).toBeUndefined();
});

function sound() {
  const node=()=>({connect:vi.fn(),start:vi.fn(),stop:vi.fn(),onended:null as (()=>void)|null});
  const sources:ReturnType<typeof node>[]=[];
  const ctx={
    state:'running',currentTime:1,
    decodeAudioData:vi.fn(async()=>({})),
    createGain:()=>({gain:{value:0},connect:vi.fn(),disconnect:vi.fn()}),
    createBufferSource:()=>{ const source=node(); sources.push(source); return source; },
  };
  vi.spyOn(rollSound,'output','get').mockReturnValue(ctx as unknown as AudioContext);
  const request=vi.fn(async()=>({arrayBuffer:async()=>new ArrayBuffer(8)}));
  vi.stubGlobal('fetch',request);
  return {ctx,request,sources};
}

it('preloads once, highlights each option and waits for the actual last clip to end',async()=>{
  const {request,sources}=sound();
  const mark=vi.fn(), ended=vi.fn();
  await prepareQuiz(script);
  vi.useFakeTimers();
  const stop=readQuiz(script,.8,mark,ended);
  await vi.advanceTimersByTimeAsync(0);
  expect(request).toHaveBeenCalledTimes(1);
  expect(sources).toHaveLength(7);
  script.parts.forEach(({at,ms,offset},i)=>{
    expect(sources[i].start).toHaveBeenCalledWith(1.05+at/1000,offset/1000,ms/1000);
    if (i<6) sources[i].onended?.();
  });
  expect(mark.mock.calls).toEqual([[0],[1],[2]]);
  vi.advanceTimersByTime(script.duration+10);
  expect(ended).not.toHaveBeenCalled();
  sources[6].onended?.();
  vi.runAllTimers();
  expect(ended).toHaveBeenCalledOnce();
  stop();
});

it('preserves reading time on mute or failed decode and cancels stale callbacks',async()=>{
  const {ctx,request,sources}=sound();
  const ended=vi.fn();
  vi.useFakeTimers();
  readQuiz(script,0,vi.fn(),ended);
  vi.advanceTimersByTime(script.duration-1);
  expect(ended).not.toHaveBeenCalled();
  expect(request).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(ended).toHaveBeenCalledOnce();
  ctx.decodeAudioData.mockRejectedValueOnce(new Error('bad audio'));
  readQuiz(script,.8,vi.fn(),ended);
  await vi.advanceTimersByTimeAsync(script.duration);
  expect(ended).toHaveBeenCalledTimes(2);
  const cancel=readQuiz(script,.8,vi.fn(),ended);
  await vi.advanceTimersByTimeAsync(1);
  expect(sources).toHaveLength(7);
  const late=sources[6].onended;
  cancel();
  late?.();
  vi.runAllTimers();
  expect(ended).toHaveBeenCalledTimes(2);
});

it('does not restart or unlock early when a stalled download arrives late',async()=>{
  const {ctx,sources}=sound();
  let resolve!: (buffer:object)=>void;
  ctx.decodeAudioData.mockImplementationOnce(()=>new Promise(done=>{resolve=done;}));
  const ended=vi.fn();
  vi.useFakeTimers();
  readQuiz(script,.8,vi.fn(),ended);
  await vi.advanceTimersByTimeAsync(3100);
  resolve({});
  await vi.advanceTimersByTimeAsync(script.duration-101);
  expect(sources).toHaveLength(0);
  expect(ended).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(ended).toHaveBeenCalledOnce();
});
