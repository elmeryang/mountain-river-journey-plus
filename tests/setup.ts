import '@testing-library/jest-dom/vitest';

class FakeAudioParam {
  value = 0;
  setValueAtTime() {}
  exponentialRampToValueAtTime() {}
  linearRampToValueAtTime() {}
}

class FakeNode {
  connect() {
    return this;
  }
}

class FakeOscillator extends FakeNode {
  type = 'sine';
  frequency = { value: 0, setValueAtTime() {} };
  start() {}
  stop() {}
}

class FakeGain extends FakeNode {
  gain = new FakeAudioParam();
}

export class FakeAudioContext {
  currentTime = 0;
  state = 'running';
  destination = new FakeNode();
  resume = async () => {
    this.state = 'running';
  };
  createOscillator() {
    return new FakeOscillator();
  }
  createGain() {
    return new FakeGain();
  }
}

Object.defineProperty(window, 'AudioContext', {
  configurable: true,
  writable: true,
  value: FakeAudioContext,
});
