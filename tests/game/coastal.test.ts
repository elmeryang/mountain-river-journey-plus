import { collectScoringCardsAlongPath } from '../../src/game/scoring';
import { startGame, reduceGame } from '../../src/game/reducer';
import { publicBoard, isPublicBoardState } from '../../src/game/publicBoard';
import { destinationPool } from '../../src/game/setup';
import { track } from '../../src/components/travel';
import { canTraversePath, reachableCityIds } from '../../src/game/movement';
import type { CityId, TicketColor } from '../../src/game/types';

const quiet=()=>.95;

it('keeps an unoccupied Zhengzhou card on the table even when flipped during a journey via Zhengzhou',()=>{
  const g=startGame(quiet,['lion','panda']);
  const p=g.players[0];
  p.hand=['blue','green'];
  g.scoringFaceUp=['wuhan','taiwan','macau'];
  g.scoringDeck=['zhengzhou'];
  const selected=reduceGame({...g,phase:'awaitMove'},{type:'SELECT_CITY',cityId:'wuhan'},quiet);
  expect(selected.selectedPath).toEqual(['beijing','zhengzhou','wuhan']);
  const arrived=reduceGame(selected,{type:'CONFIRM'},quiet);
  expect(arrived.players.map(p=>p.cityId)).toEqual(['wuhan','beijing']);
  expect(arrived.players.map(p=>p.scoringCards)).toEqual([['wuhan'],[]]);
  expect(publicBoard(arrived)).toMatchObject({prize:'wuhan',scores:[2,0]});
  const next=reduceGame(arrived,{type:'DISMISS_SCORING'},quiet);
  expect(publicBoard(next)).toMatchObject({prize:null,scores:[2,0]});
  expect(next.scoringFaceUp).toContain('zhengzhou');
  expect(reduceGame(next,{type:'BEGIN_QUIZ',now:500},quiet).quiz).toBeUndefined();
  const stale=collectScoringCardsAlongPath(next.players[0],['beijing','zhengzhou'],next.scoringFaceUp,[]);
  expect(stale.overlays).toEqual([]);
  expect(stale.player.scoringCards).toEqual(['wuhan']);
});

const routes:[CityId,CityId,TicketColor,number][]=[
  ['xiamen','taiwan','red',4],['fuzhou','taiwan','blue',4],
  ['guangzhou','hongkong','purple',3],['xiamen','hongkong','yellow',3],
  ['guangzhou','macau','blue',3],['hongkong','macau','green',3],
];
it.each(routes)('travels %s → %s, scores once and immediately enters the local reading',(from,to,color,points)=>{
  const g=startGame(quiet,['lion','panda']);
  const p=g.players[0];
  Object.assign(p,{cityId:from,destinationId:'lhasa',hand:[color,'black']});
  g.scoringFaceUp=['taiwan','hongkong','macau'];
  g.scoringDeck=['xian'];
  expect(destinationPool()).toContain(to);
  expect(canTraversePath({...p,cityId:to},[to,from])).toBe(true);
  const selected=reduceGame({...g,phase:'awaitMove',reachableCityIds:reachableCityIds(p)},{type:'SELECT_CITY',cityId:to},quiet);
  expect(selected.selectedPath).toEqual([from,to]);
  const arrived=reduceGame(selected,{type:'CONFIRM'},quiet);
  expect(arrived.players[0]).toMatchObject({cityId:to,hand:['black'],scoringCards:[to]});
  const reading=reduceGame(arrived,{type:'BEGIN_QUIZ',now:1000},quiet);
  const board=publicBoard(reading);
  expect(board).toMatchObject({scores:[points,0],prize:to,quiz:{readAt:1000,startAt:0,deadline:0}});
  expect(isPublicBoardState(board)).toBe(true);
});

it('keeps both directions on the same sea crossing',()=>{
  const out=track('haikou','xiamen'),back=track('xiamen','haikou');
  for (let i=0;i<=out.count;i++) {
    const a=out.point(i/out.count),b=back.point(1-i/out.count);
    expect(a.x).toBeCloseTo(b.x);
    expect(a.y).toBeCloseTo(b.y);
  }
});
