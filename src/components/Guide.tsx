import { CITIES } from '../data/cities';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { WIN_SCORE } from '../game/settlement';
import { odds } from '../data/encounters';
import { EventList } from './StoryAtlas';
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

function StorySamples({ volume }: { volume: number }) {
  const [open,setOpen]=useState(false);
  return <details className="story-samples" onToggle={e=>setOpen(e.currentTarget.open)}>
    <summary>{CITIES.length} 城奇遇 · 试听配音</summary>
    {open && <EventList volume={volume}/>}
  </details>;
}

export function Guide({ volume, onVolume, muted }: { volume: number; onVolume: (value: number) => void; muted?: boolean }) {
  return (
    <>
      <VictoryRule />
      <StorySamples volume={muted ? 0 : volume} />
      <ol>
        <li><b>从北京出发</b>2–6 人各自扫码选角，也能共用一台手机。扫码开局后，自己的秘密目的地会在手机上翻开。点左下角「手牌」可以再翻看。共用手机时，接过手机后自己翻牌。开局没有车票，轮到你时两颗彩骰会从天而降。点任一颗就能一起掷，按颜色拿票。遇到「本轮单骰」只落一颗。掷到 GO 时双屏切到全图，点手机底部的颜色选票。每种颜色都标有已有票数。</li>
        <li><b>沿同色线路走</b>掷骰后，所有能到的城市都会亮起。横屏直接点地图上的站名选终点，确认一次就能连走多站。每段用一张同色票，确认时才扣票。同一个终点有多条路线时，点左右箭头切换，比较经停站和车票。想换终点可直接点另一个亮起的站名。也可以留票停留。用完会自动补一张。</li>
        <li><b>看懂站名</b>浅蓝底标出省会和自治区首府，其他站名用米白底。能到的站会亮绿，当前位置和选中的终点会标红。带分值徽章的城市有公开城市卡。青玉底座的驿站也有奇遇。</li>
        <li><b>收集城市卡</b>城市卡每张 1–5 分，喀什最高。开局三张公开卡如果都要走四站以上，系统会把其中一张换成从北京出发两站内能到的城市。点公开卡可看插画、听介绍。停在带分值的城市才能收卡，路过不收卡、不抢答。刚翻出的牌对应你正停留的城市时，原地也能得分。同站旅人各得分，全桌只答一题。点积分可查看所有人的分数。</li>
        <li><b>城市抢答</b>同步完成就亮题。听完题目和全部选项，再在 15 秒内各答一次，全部提交或时间到后一起揭晓。只排答对的人，第一名得 2 分，其他上榜者各得 1 分。2 人局取前 1 名，3 人局取前 2 名，4–6 人局取前 3 名。</li>
        <li><b>城市奇遇</b>全部 {CITIES.length} 站都可能触发奇遇，和是否有城市卡无关。每次用票到站都重新抽取，同一城市可反复触发。{odds.quiet}% 平安到站，{odds.good}% 遇到好事，{odds.bad}% 遇到波折。奇遇加分通常为 1 分，最多 2 分。路过、停留和免费移动都不会触发。若到站已经达成胜利条件，直接获胜。</li>
      </ol>
      <TicketTray />
      <p>在 iPad 或电视上打开「多人投屏」，点「全屏并开启声音」。每人用自己的手机扫同一个码。共用一部手机时，请在大厅切换到传机模式。积分、当前旅人的车票和骰子公开，目的地保密。请勿镜像手机。手机上可以直接双指缩放、单指拖动。点「全图」还可以用 ＋ 和 − 调整。点「复位」看整张地图，点「跟随」回到棋子。在大屏点「开启声音」即可听到背景音乐、骰子、各角色的脚步声、城市卡和奇遇配音。点「音乐开」可单独关闭音乐。</p>
      <p>方向键切换路线，回车键掷骰或确认前行。</p>
      <label>音量 <input type="range" min="0" max="1" step="0.05" value={volume}
        onChange={event => onVolume(Number(event.target.value))} /></label>
    </>
  );
}

export function VictoryRule() {
  return <div className="victory-rule">
    <b>先抵达自己的目的地，合计至少 {WIN_SCORE} 分即获胜。</b>
    <p>城市卡分 ＋ 抢答分 ＋ 奇遇分 ＋ 目的地牌分。若到站时分数不够，继续收集城市卡，再回到目的地。车票只用来移动。</p>
    <small>例如，城市卡合计 {WIN_SCORE - 3} 分，目的地牌 3 分。停在自己的目的地，正好 {WIN_SCORE} 分就赢。</small>
  </div>;
}
