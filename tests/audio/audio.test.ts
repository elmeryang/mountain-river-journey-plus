import { AudioManager } from '../../src/audio/AudioManager';
import {
  pentatonicNote,
  playDice,
  playEvent,
  playFootstep,
  playScore,
  playSteal,
  playTone,
  scheduleBgmLoop,
} from '../../src/audio/synth';
import { FakeAudioContext } from '../setup';

describe('audio placeholders', () => {
  it('synthesizes tones and event cues', () => {
    const ctx = new FakeAudioContext();
    playTone(ctx, 220, 0.1, 0.2);
    playFootstep(ctx, 0.5);
    playDice(ctx, 0.5);
    playEvent(ctx, 0.5);
    playScore(ctx, 0.5);
    playSteal(ctx, 0.5);
    expect(scheduleBgmLoop(ctx, 0.5, 0)).toBeGreaterThan(0);
    expect(pentatonicNote(9)).toBeGreaterThan(0);
  });

  it('unlocks, mutes, and changes volume', async () => {
    const manager = new AudioManager(() => new FakeAudioContext());
    await manager.unlock();
    expect(manager.isUnlocked()).toBe(true);
    manager.setVolume(0.3);
    expect(manager.getVolume()).toBe(0.3);
    manager.playDice();
    manager.playFootstep();
    manager.playEvent();
    manager.playScore();
    manager.playSteal();
    manager.setMuted(true);
    expect(manager.isMuted()).toBe(true);
    manager.playDice();
    manager.setMuted(false);
    manager.dispose();
  });
});
