import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { TicketTray } from './TicketTray';

export function Dialog({ title, children, close }: {
  title: string; children: ReactNode; close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = ref.current!;
    if (element.showModal) element.showModal();
    else element.open = true;
    return () => element.close?.();
  }, []);
  return (
    <dialog ref={ref} className="modal guide" aria-label={title} onCancel={close}
      onClick={event => { if (event.target === ref.current) close(); }}>
      <article>
        <button className="close" aria-label="关闭" onClick={close}>×</button>
        <h2>{title}</h2>
        {children}
      </article>
    </dialog>
  );
}

export function Guide({ volume, onVolume }: { volume: number; onVolume: (value: number) => void }) {
  return (
    <>
      <ol>
        <li><b>从北京出发</b>2–6 人共用一台手机，按选角顺序行动。点「手牌」，再点「翻开目的地」查看秘密目的地。每回合掷两枚骰，按颜色拿车票。掷到 GO 可任选一色。</li>
        <li><b>沿同色线路走</b>拖动指针或点亮起的城市预览路线，再确认前行。每段用一张同色票，可连续走多段，也可以留票停留。用完会自动补一张。</li>
        <li><b>收集风物卡</b>路过或到达带分值的城市即可收卡。有人抵达自己的目的地时，合计风物卡、余票和近京补偿，最高分获胜。</li>
      </ol>
      <TicketTray />
      <p>在电视或投到电视的电脑上点「大屏 → 用作公共大屏」，手机扫码。当前旅人的车票和骰子公开，目的地保密。请勿镜像手机。点「全图」可切换视角。在大屏点「开启音效」即可试听。</p>
      <p>方向键切换路线，回车键掷骰或确认前行。</p>
      <label>音量 <input type="range" min="0" max="1" step="0.05" value={volume}
        onChange={event => onVolume(Number(event.target.value))} /></label>
    </>
  );
}
