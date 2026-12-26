import { claimSeat, retryDelay } from '../../src/components/partyRecovery';

afterEach(()=>{
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

it('migrates a live tab and expires the cross-tab credential without reusing other rooms',()=>{
  const original=crypto.randomUUID();
  sessionStorage.setItem('journey-seat-room',original);
  const first=claimSeat('room');
  expect(first.key).toBe(original);
  sessionStorage.clear();
  const next=claimSeat('room');
  expect(next.key).toBe(original);
  expect(first.owns()).toBe(false);
  expect(next.owns()).toBe(true);
  expect(claimSeat('other').key).not.toBe(next.key);
  sessionStorage.clear();
  vi.spyOn(Date,'now').mockReturnValue(Date.now()+13*3600000);
  expect(claimSeat('room').key).not.toBe(original);
  expect(localStorage.getItem('journey-seat-other')).toBeNull();
});

it('supports disabled storage and caps retries during extended outages',()=>{
  vi.spyOn(Storage.prototype,'getItem').mockImplementation(()=>{throw Error('unavailable');});
  vi.spyOn(Storage.prototype,'setItem').mockImplementation(()=>{throw Error('unavailable');});
  const seat=claimSeat('room');
  expect(seat.key).toHaveLength(36);
  expect(seat.owns()).toBe(true);
  expect([0,1,2,3,4,999].map(retryDelay)).toEqual([600,1200,2400,4800,8000,8000]);
});

it('does not lock out a phone when its existing local store becomes read-only',()=>{
  const old=claimSeat('game');
  vi.spyOn(Storage.prototype,'setItem').mockImplementation(()=>{throw Error('full');});
  const seat=claimSeat('game');
  expect(seat.key).toBe(old.key);
  expect(seat.owns()).toBe(true);
});
