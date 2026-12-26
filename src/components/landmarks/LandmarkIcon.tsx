import { cityById } from '../../data/cities';
import type { CityId } from '../../game/types';

const gold = '#efaa31';
const jade = '#31695f';
const red = '#b23b25';
const cream = '#fff1ce';

function hall(x: number, y: number, scale: number, roof = jade) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path fill={red} d="M-19-15h38v13L0 0l-19-2Z" />
      <path fill="#722b22" stroke="none" d="M0-12h18v9L0-1Z" />
      <path stroke="#ffd575" strokeWidth="5" strokeDasharray="3 3" d="M-16-7 0-5l16-2" />
      <path fill="#482c24" d="M-3 0v-8h6v8" />
      <path fill={roof} d="M-27-17q10 0 15-11h24q5 11 15 11l-5 5-22 3-22-3Z" />
      <path fill="#172f2d" opacity=".45" stroke="none" d="M12-27q4 9 13 10L0-12Z" />
      <path stroke="#fff2bb" opacity=".7" d="m-17-17 7-9m1 10 5-10m2 11 3-11" />
      <path fill="none" stroke="#ffca61" strokeWidth="2" d="M-25-17q25 8 50 0m-40-13q15 4 30 0" />
    </g>
  );
}

function tower(x: number, y: number, scale: number, roof = jade) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path stroke={gold} strokeWidth="3" d="M0-57v10" />
      {hall(0, -32, .53, roof)}
      {hall(0, -23, .65, roof)}
      {hall(0, -12, .78, roof)}
      {hall(0, 0, .93, roof)}
    </g>
  );
}

const lake = <>
  <ellipse cx="32" cy="54" rx="30" ry="7" fill="#409495" />
  <path stroke={cream} d="M9 54h12m3 3h16m4-4h9" />
</>;
const peaks = <>
  <path fill="#48827b" d="M2 55 16 20l7 9 10-22 12 24 6-9 11 33Z" />
  <path fill="#214b51" stroke="none" d="m33 9-5 36 7-10 8 19h12Z" />
  <path fill="#fff7df" d="m22 32 11-25 13 27-12-9-2 5-3-4Z" />
</>;
const steps = <path fill={cream} d="M5 57l7-7h40l7 7-27 5Z" />;
const windows = <path stroke="#492a22" strokeWidth="4" strokeDasharray="3 4" d="M12 38h40M9 46h45M9 53h45" />;

const art: Record<string, React.ReactNode> = {
  forbidden: <>{steps}{hall(32,37,.87,gold)}{hall(32,54,1.12,gold)}</>,
  palace: <>{steps}{hall(16,51,.52,gold)}{hall(48,51,.52,gold)}{tower(32,56,.81,gold)}</>,
  yellowcrane: <>{steps}{tower(32,58,1,gold)}</>,
  shaolin: <>{steps}{tower(14,52,.48)}{tower(49,51,.54)}{tower(32,58,.88)}</>,
  mingwall: <>{hall(32,39,.83)}
    <path fill="#ac8b62" d="M4 36h56v20l-28 5-28-5Z" />
    <path fill="#695844" d="M32 38h28v18l-28 5Z" />
    <path stroke="#fff0bb" strokeWidth="6" strokeDasharray="5 3" d="M5 37h54" />
    <path fill="#32271f" d="M24 59V49a8 8 0 0 1 16 0v10Z" />
  </>,
  ferriswheel: <>
    <circle cx="32" cy="27" r="23" fill="#e5faf2" stroke="#b67821" strokeWidth="3" />
    {Array.from({ length: 12 }, (_, i) => <g key={i} transform={`rotate(${i * 30} 32 27)`}>
      <path d="M32 27V4" stroke="#b67821" />
      <circle cx="32" cy="5" r="3.2" fill={i%2 ? '#1e716a' : '#c84329'} />
    </g>)}
    <path d="M15 57L32 27l17 30M6 57H58" fill="none" stroke="#694227" strokeWidth="4" />
    <circle cx="32" cy="27" r="5" fill="#cd4332" />
  </>,
  tianshan: <>{peaks}{lake}</>,
  saltlake: <><g transform="translate(4 17) scale(.86 .65)">{peaks}</g>{lake}<path stroke={cream} strokeWidth="4" d="m35 50-10 10" /></>,
  potala: <>
    <path fill={cream} d="M2 55 7 31h9V20h31v10h10l5 25-30 5Z" />
    <path fill={red} d="M17 39l3-24h23l4 24Z" />
    {hall(31,25,.5,gold)}{windows}
  </>,
  mogao: <>
    <path fill="#d69c59" d="M3 56 5 24l11-9 10 4L39 8l17 7 5 41Z" />
    {windows}{tower(32,59,.87,red)}
  </>,
  zhongshanbridge: <>{lake}
    <path fill="none" stroke="#29484b" strokeWidth="3" d="M3 53V36Q17 8 31 36 46 8 61 36v17M2 43h60M17 26v17l14-8v18m15-27v17l14-8" />
    <path stroke={gold} strokeWidth="3" d="M3 40h58" />
  </>,
  panda: <>
    <path stroke={jade} strokeWidth="4" d="M9 55 5 14m49 39 5-37M8 29l9-11m39 16-9-10" />
    <g fill="#202b2b"><circle cx="18" cy="20" r="9"/><circle cx="46" cy="20" r="9"/>
      <ellipse cx="32" cy="37" rx="24" ry="21" fill={cream}/>
      <path d="M15 39q2-14 12-9 3 9-9 13Zm34 0q-2-14-12-9-3 9 9 13ZM28 42h8l-4 4Z"/>
      <path stroke="white" strokeWidth="3" d="M22 34h1m18 0h1"/>
    </g>
  </>,
  hongyadong: <>{lake}{tower(20,50,.69,red)}{tower(40,54,.87)}{hall(25,56,.76,gold)}</>,
  stoneforest: <>
    <path fill="#719386" d="M5 58 9 27l7-7 3 24 6-32 9-6 3 33 8-22 9 8 5 32Z"/>
    <path fill="#304e47" d="m34 7-6 48 9-16Zm20 18-9 32h13ZM16 20l-4 34 7-10Z"/>
  </>,
  terracotta: <>
    <path fill="#ad6942" d="M25 13 27 5h10l3 9 6 5-3 17 12 7 4 15H5l4-15 12-7-4-17Z"/>
    <path fill="#724728" d="M18 23q14 1 27-5L35 9l-13 5Zm3 13 11 9 11-9-3 9-8 4-8-4Z"/>
    <path strokeWidth="3" d="M23 27h5m8 0h5m-15 9 6-2 6 2"/>
    <path stroke={cream} strokeDasharray="4 3" d="M11 48h42M10 54h44"/>
  </>,
  sophia: <>
    <path fill="#bb5e38" d="M8 56V34h13V22h22v12h13v22Z"/>
    <path fill={jade} d="M20 24Q11 15 32 5q21 10 12 19ZM7 35q-4-6 6-14 10 8 6 14Zm38 0q-4-6 6-14 10 8 6 14Z"/>
    <path stroke={gold} strokeWidth="3" d="M32 1v9m-4-5h8M19 25h26"/>
    <path fill="#422e22" stroke={cream} strokeWidth="3" d="M24 57V42q8-17 16 0v15"/>
  </>,
  bund: <>{lake}
    <path fill="#497682" d="M29 52V21l9-5v36m4 0V9l9 4 5 39Z"/>
    <path stroke={cream} strokeWidth="3" d="M35 24v24m10-30 4 30"/>
    <path stroke="#933729" strokeWidth="3" d="M18 5v42m-8 6 8-16 8 16"/>
    <circle cx="18" cy="20" r="5" fill={red}/><circle cx="18" cy="37" r="8" fill={red}/>
  </>,
  westlake: <>{lake}{tower(42,51,.76)}<path strokeWidth="5" stroke={cream} fill="none" d="M5 53q14-20 29 0"/></>,
  yuelu: <>{peaks}{hall(32,58,.86,red)}</>,
  sanfang: <>{steps}{hall(19,43,.62)}{hall(44,45,.66)}{hall(31,57,.81)}</>,
  cantontower: <>{lake}
    <path fill="#d55a32" d="M18 53Q34 29 21 15h22Q30 29 46 53Z"/>
    <path stroke={cream} fill="none" d="M23 52 40 17m1 35L24 17m8 0v34"/>
    <path stroke="#644430" strokeWidth="3" d="M32 3v13M19 14h26"/>
  </>,
  arcade: <>
    <path fill="#ffd191" d="M5 56V24h15q12-23 24 0h15v32Z"/>
    <path fill="#743e2b" stroke={cream} strokeWidth="3" d="M9 56V42q7-12 14 0v14m2 0V42q7-12 14 0v14m2 0V42q7-12 14 0v14"/>
    <path stroke={jade} strokeWidth="6" strokeDasharray="5 4" d="M9 28h47"/>
  </>,
};

export function LandmarkIcon({ cityId, size = 48 }: { cityId: CityId; size?: number }) {
  return (
    <svg className="landmark-icon" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true"
      stroke="#423527" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
      {cityById(cityId).landmark==='station'
        ? <image width="64" height="64" href={import.meta.env.BASE_URL+'art/cities/'+cityId+'.webp'}/>
        : art[cityById(cityId).landmark]}
    </svg>
  );
}
