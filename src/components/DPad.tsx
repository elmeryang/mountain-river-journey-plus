interface Props {
  onCycle: (direction: 1 | -1) => void;
  onConfirm: () => void;
  onStay?: () => void;
  confirmLabel?: string;
}

export function DPad({ onCycle, onConfirm, onStay, confirmLabel = '确认' }: Props) {
  return (
    <section className="panel" aria-label="方向键控制">
      <strong>触控方向键</strong>
      <div className="dpad" style={{ marginTop: 8 }}>
        <span />
        <button type="button" aria-label="上一项" onClick={() => onCycle(-1)}>
          ↑
        </button>
        <span />
        <button type="button" aria-label="上一项左" onClick={() => onCycle(-1)}>
          ←
        </button>
        <button type="button" className="primary" aria-label={confirmLabel} onClick={onConfirm}>
          定
        </button>
        <button type="button" aria-label="下一项" onClick={() => onCycle(1)}>
          →
        </button>
        <span />
        <button type="button" aria-label="下一项下" onClick={() => onCycle(1)}>
          ↓
        </button>
        <span />
      </div>
      <div className="controls-row" style={{ marginTop: 8 }}>
        <button type="button" className="primary" onClick={onConfirm}>
          {confirmLabel}
        </button>
        {onStay ? (
          <button type="button" onClick={onStay}>
            留票停留
          </button>
        ) : null}
      </div>
    </section>
  );
}
