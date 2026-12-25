export function CameraToggle({ wide, toggle }: {wide: boolean; toggle: () => void}) {
  return <button className="camera-switch tool" aria-pressed={wide} onClick={toggle}>
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={wide ? 'M8 3H3V8M16 3H21V8M8 21H3V16M16 21H21V16M7 17Q12 11 17 17M15 9A3 3 0 1 1 9 9A3 3 0 1 1 15 9'
        : 'M2 5L9 2 15 5 22 2V19L15 22 9 19 2 22ZM9 2V19M15 5V22'} />
    </svg>
    {wide ? '跟随' : '全图'}
  </button>;
}
