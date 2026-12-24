interface Props {
  muted: boolean;
  onToggleMute: () => void;
}

export function AudioControls({ muted, onToggleMute }: Props) {
  const label = muted ? '取消静音' : '静音';
  return (
    <button type="button" className="tool" onClick={onToggleMute} aria-label={label} title={label}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 9h4l5-4v14l-5-4H3z" />
        <path d={muted ? 'M16 9l6 6m0-6l-6 6' : 'M16 8q4 4 0 8m3-11q7 7 0 14'} />
      </svg>
    </button>
  );
}
