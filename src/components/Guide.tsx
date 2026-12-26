import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { WIN_SCORE } from '../game/settlement';
import { ENCOUNTERS, type Encounter } from '../data/encounters';
import { cityById } from '../data/cities';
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
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState('');
  const [failed, setFailed] = useState(false);
  const stop = () => {
    audio.current?.pause();
    setPlaying('');
  };
  const cities = Object.keys(ENCOUNTERS) as Encounter['cityId'][];
  return <details className="story-samples" onToggle={e => { if (!e.currentTarget.open) stop(); }}>
    <summary>九城奇遇 · 试听配音</summary>
    <audio ref={audio} onEnded={stop} />
    {!volume && <p>声音已关闭，请先开启声音并调高音量。</p>}
    {failed && <p role="alert">配音未能加载，请重新试听。</p>}
    {cities.reverse().map(id => {
      const city = ENCOUNTERS[id];
      return <section key={id}>
        <h3>{cityById(id).name}</h3>
        {(['good','bad'] as const).map(outcome => {
          const key = id + '-' + outcome;
          const selected = playing === key;
          return <button key={key} disabled={!volume} aria-pressed={selected}
            onClick={() => {
              stop();
              if (selected) return;
              setFailed(false);
              setPlaying(key);
              const track = audio.current!;
              track.volume = volume;
              track.src = import.meta.env.BASE_URL + 'voice/' + key + '.mp3';
              void track.play().catch(error => {
                if (error.name !== 'AbortError') { setFailed(true); stop(); }
              });
            }}>
            <span aria-hidden="true" style={{
              backgroundImage: 'url(' + import.meta.env.BASE_URL + 'art/events-' + outcome + '.webp)',
              backgroundPosition: (city.tile % 3) * 50 + '% ' + Math.floor(city.tile / 3) * 50 + '%',
            }}>{selected ? 'Ⅱ' : '▶'}</span>
            {city[outcome].title}
          </button>;
        })}
      </section>;
    })}
  </details>;
}

export function Guide({ volume, onVolume, muted }: { volume: number; onVolume: (value: number) => void; muted?: boolean }) {
  return (
    <>
      <VictoryRule />
      <StorySamples volume={muted ? 0 : volume} />
      <ol>
        <li><b>从北京出发</b>2–6 人各自扫码选角，也能共用一台手机。点「手牌」，再点「翻开目的地」查看秘密目的地。开局每人零张票。通常每回合掷两枚骰，按颜色拿车票。掷到 GO 时双屏切到全图，点手机底部的颜色选票。每种颜色都标有已有票数。</li>
        <li><b>沿同色线路走</b>掷骰后，所有能到的城市都会亮起。横屏直接点地图上的站名选终点，确认一次就能连走多站。每段用一张同色票，确认时才扣票。同一个终点有多条路线时，点左右箭头切换，比较经停站和车票。想换终点可直接点另一个亮起的站名。也可以留票停留。用完会自动补一张。</li>
        <li><b>沿途驿站</b>深绿色小站也能停靠。每段都要一张对应颜色的票，攒够票可以一口气走多站。只有金色底座的城市会发风物卡或目的地牌。</li>
        <li><b>收集风物卡</b>风物卡每张 1–4 分。点公开卡可看插画、听介绍。路过或到达带分值的城市即可收卡，多张依次计分。刚翻出的牌对应你正停留的城市时，原地也能得分。同站旅人各得分，全桌只答一题。每次收卡后大家有 15 秒抢答当地问题，每人一次，最先答对的旅人加 1 分。点积分可查看所有人的分数。</li>
        <li><b>城市奇遇</b>用票走到哈尔滨、西安、成都、重庆、上海、广州、敦煌、拉萨或天津，有 40% 的机会遇到好事，25% 遇到波折，其余平安到站。全体玩家共享，每座城市每局最多触发一次奇遇。奇遇加分通常为 1 分，最多 2 分。平安到站不消耗这次机会。路过、停留和免费移动都不会触发。若到站已经达成胜利条件，直接获胜。</li>
      </ol>
      <TicketTray />
      <p>在 iPad 或电视上打开「多人投屏」，点「全屏并开启声音」。每人用自己的手机扫同一个码。共用一部手机时，请在大厅切换到传机模式。积分、当前旅人的车票和骰子公开，目的地保密。请勿镜像手机。手机上可以直接双指缩放、单指拖动。点「全图」还可以用 ＋ 和 − 调整。点「复位」看整张地图，点「跟随」回到棋子。在大屏点「开启声音」即可听到背景音乐、骰子、各角色的脚步声、风物卡和奇遇配音。点「音乐开」可单独关闭音乐。</p>
      <p>方向键切换路线，回车键掷骰或确认前行。</p>
      <label>音量 <input type="range" min="0" max="1" step="0.05" value={volume}
        onChange={event => onVolume(Number(event.target.value))} /></label>
    </>
  );
}

export function VictoryRule() {
  return <div className="victory-rule">
    <b>先抵达自己的目的地，合计至少 {WIN_SCORE} 分即获胜。</b>
    <p>风物分 ＋ 抢答分 ＋ 奇遇分 ＋ 目的地牌分。若到站时分数不够，继续收集风物卡，再回到目的地。车票只用来移动。</p>
    <small>例如，风物卡合计 {WIN_SCORE - 3} 分，目的地牌 3 分。停在自己的目的地，正好 {WIN_SCORE} 分就赢。</small>
  </div>;
}
