import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../src/App';
import { PublicCards } from '../../src/components/PublicCards';

it('shows each western illustration exactly once, including the bottom right tile', () => {
  const {container}=render(<PublicCards cities={['kashgar','yining','hotan','shigatse']} />);
  const art=Array.from(container.querySelectorAll<HTMLElement>('.postcard-art > span'));
  expect(art.every(tile=>tile.style.backgroundImage.includes('postcards-4.webp'))).toBe(true);
  expect(art.map(tile=>tile.style.backgroundPosition)).toEqual(['0% 0%','100% 0%','0% 100%','100% 100%']);
  expect(container.querySelector('.coin')).toHaveTextContent('5');
});

it('previews art without collecting, and distinguishes the wallet from both GO choices', async () => {
  const user = userEvent.setup();
  let value = .091;
  render(<App rng={() => value} />);
  const click = (name: string) => user.click(screen.getByRole('button', {name}));
  await click('熊猫');
  await click('醒狮');
  await click('开始旅程');
  await click('跳过讲解');
  await click('沈阳城市卡，2分，查看介绍');
  expect(screen.getByRole('dialog', {name:'城市卡介绍'})).toHaveTextContent('八角大殿');
  await click('放回桌面');
  expect(screen.getByLabelText('当前旅人')).toHaveTextContent('0 分');
  await click('掷骰');
  await click('留票停留');
  await click('接过手机');
  await click('掷骰');
  await click('留票停留');
  await click('接过手机');
  value = .99;
  await click('掷骰');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByLabelText('山河地图')).toHaveAttribute('data-zoom','1');
  const go = within(screen.getByRole('region', {name:'选择GO颜色'}));
  expect(go.getByLabelText('红票，2张')).toBeInTheDocument();
  await user.click(go.getByRole('button', {name:'绿票'}));
  expect(go.getByLabelText('绿票，0张')).toBeInTheDocument();
  expect(screen.getByLabelText('骰子')).toHaveTextContent('绿票');
  await user.click(go.getByRole('button', {name:'蓝票'}));
  expect(screen.getByLabelText('绿票，1张')).toBeVisible();
  expect(screen.getByLabelText('山河地图')).not.toHaveAttribute('data-zoom');
  await click('天津');
  expect(screen.getByRole('button', {name:'天津'})).toHaveAttribute('aria-pressed','true');
  await click('沈阳');
  expect(screen.getByRole('button', {name:'天津'})).toHaveAttribute('aria-pressed','false');
  expect(screen.getByRole('button', {name:'沈阳'})).toHaveAttribute('aria-pressed','true');
  await click('确认前行');
  expect(screen.getByRole('dialog',{name:'得分卡'})).toHaveTextContent('当前积分 2 分');
  vi.useFakeTimers();
  try {
    act(()=>screen.getByRole('button',{name:'收下城市卡'}).click());
    expect(screen.getByRole('dialog',{name:'城市抢答'})).toHaveTextContent('沈阳');
    expect(screen.queryByRole('button',{name:'熊猫选A'})).toBeNull();
    expect(screen.getByText('读题中')).toBeVisible();
    expect(screen.queryByRole('button',{name:'熊猫选A'})).toBeNull();
    act(()=>vi.advanceTimersByTime(16000));
    expect(screen.getByRole('button',{name:'熊猫选A'})).toBeEnabled();
    act(()=>vi.advanceTimersByTime(15100));
    act(()=>vi.advanceTimersByTime(3600));
  } finally { vi.useRealTimers(); }
  expect(screen.getByRole('dialog',{name:'传递手机'})).toHaveTextContent('2 分');
  await click('接过手机');
  expect(screen.getByLabelText('当前旅人')).toHaveTextContent('醒狮');
  expect(screen.getByLabelText('城市见闻')).toHaveTextContent('熊猫在沈阳的见闻');
});

it('previews Zhengzhou without an award or a quiz while both travelers are in Beijing',async()=>{
  const user=userEvent.setup();
  render(<App rng={()=>.084} />);
  const click=(name:string)=>user.click(screen.getByRole('button',{name}));
  await click('熊猫');
  await click('醒狮');
  await click('开始旅程');
  await click('跳过讲解');
  await click('郑州城市卡，1分，查看介绍');
  const preview=screen.getByRole('dialog',{name:'城市卡介绍'});
  expect(preview).toHaveTextContent('预览 · 未计分');
  expect(preview.querySelector('.reveal-flip,.reveal-points,.particles')).toBeNull();
  await click('放回桌面');
  expect(screen.getByLabelText('当前旅人')).toHaveTextContent('0 分');
  expect(screen.getByRole('button',{name:'郑州城市卡，1分，查看介绍'})).toBeEnabled();
  expect(screen.queryByRole('dialog',{name:'城市抢答'})).toBeNull();
});
