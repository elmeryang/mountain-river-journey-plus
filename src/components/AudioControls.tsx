interface Props {
  muted: boolean;
  volume: number;
  onToggleMute: () => void;
  onVolume: (value: number) => void;
}

export function AudioControls({ muted, volume, onToggleMute, onVolume }: Props) {
  return (
    <div className="hud-row" aria-label="音频控制">
      <button type="button" onClick={onToggleMute}>
        {muted ? '取消静音' : '静音'}
      </button>
      <label>
        音量
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={volume}
          onChange={(event) => onVolume(Number(event.target.value))}
        />
      </label>
    </div>
  );
}
