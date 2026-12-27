import { fireEvent,render } from '@testing-library/react';
import { TurnDie } from '../../src/components/TurnDie';
import { rollSound } from '../../src/audio/RollSound';

afterEach(()=>{vi.useRealTimers();vi.restoreAllMocks();vi.unstubAllGlobals();});

it('plays one impact on landing and suppresses repeat roll requests while waiting for the host',()=>{
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia',()=>({matches:false}));
  const start=vi.fn(),onRoll=vi.fn();
  const param={setValueAtTime:vi.fn(),linearRampToValueAtTime:vi.fn(),exponentialRampToValueAtTime:vi.fn()};
  const ctx={state:'running',currentTime:1,createOscillator:()=>({frequency:param,start,stop:vi.fn(),connect:vi.fn()}),createGain:()=>({gain:param,connect:vi.fn()})};
  vi.spyOn(rollSound,'output','get').mockReturnValue(ctx as unknown as AudioContext);
  const view=render(<TurnDie volume={.7} onRoll={onRoll}/>);
  vi.advanceTimersByTime(370);
  expect(start).not.toHaveBeenCalled();
  vi.advanceTimersByTime(30);
  expect(start).toHaveBeenCalledTimes(2);
  const die=view.getByRole('button',{name:'掷骰'});
  fireEvent.click(die);fireEvent.click(die);
  expect(onRoll).toHaveBeenCalledTimes(1);
  view.rerender(<TurnDie key="next" volume={.7} onRoll={onRoll}/>);
  view.unmount();
  vi.advanceTimersByTime(1000);
  expect(start).toHaveBeenCalledTimes(2);
});
