import { useEffect, useRef, useState } from 'react';
import { rollSound } from './RollSound';

// The display owns the music. Keep a single loop running across setup,
// map updates and turn changes, using the same unlocked clock as the voices.
export function useSoundtrack(enabled: boolean, speaking: boolean) {
  const [music, setMusic] = useState(true);
  const [failed, setFailed] = useState(false);
  const channel = useRef<GainNode | undefined>(undefined);
  const track = useRef<AudioBuffer | undefined>(undefined);
  useEffect(() => {
    const ctx = rollSound.output;
    if (!enabled || !music || !ctx) return;
    const request = new AbortController();
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    gain.gain.value = 0;
    channel.current = gain;
    source.loop = true;
    source.connect(gain);
    gain.connect(ctx.destination);
    const play = async () => {
      const buffer = track.current ?? await fetch(import.meta.env.BASE_URL + 'mountains.mp3', { signal: request.signal })
        .then(response => response.arrayBuffer())
        .then(bytes => ctx.decodeAudioData(bytes));
      if (request.signal.aborted) return;
      if (!buffer) throw new Error('Could not decode music');
      track.current = buffer;
      source.buffer = buffer;
      source.start();
    };
    void play().catch(() => {
      if (!request.signal.aborted) {
        setFailed(true);
        setMusic(false);
      }
    });
    return () => {
      request.abort();
      if (source.buffer) source.stop();
      source.disconnect();
      gain.disconnect();
      channel.current = undefined;
    };
  }, [enabled, music]);
  useEffect(() => {
    const bus = channel.current;
    if (!bus) return;
    const now = bus.context.currentTime;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setTargetAtTime(speaking ? .085 : .36, now, speaking ? .045 : .25);
  }, [enabled, music, speaking]);

  return {
    music, failed,
    toggleMusic() { setFailed(false); setMusic(on => !on); },
  };
}
