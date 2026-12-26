import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { RouteControls } from '../../src/components/RouteControls';
import { reduceGame,startGame } from '../../src/game/reducer';
import { reachableCityIds } from '../../src/game/movement';
import type { GameState,TicketColor } from '../../src/game/types';

function Trip({hand}:{hand:TicketColor[]}) {
  const [g,set]=useState<GameState>(()=>{
    const game=startGame(()=>.1,['panda','bronze']);
    game.players[0].hand=hand;
    return reduceGame({...game,phase:'awaitMove',reachableCityIds:reachableCityIds(game.players[0])},
      {type:'SELECT_CITY',cityId:'nanjing'},()=>.1);
  });
  if (g.journey) return <output>{g.journey.path.join('/')} — {g.players[0].hand.join()}</output>;
  return <RouteControls player={g.players[0]} state={g} dispatch={a=>set(reduceGame(g,a,()=>.1))}/>;
}

it('previews tickets, switches back and follows the chosen trip',()=>{
  render(<Trip hand={['green','blue','purple']}/>);
  const panel=screen.getByRole('group',{name:'可选路线'});
  expect(panel).toHaveTextContent('北京蓝郑州紫南京');
  const next=within(panel).getByRole('button',{name:'下一条路线'});
  fireEvent.click(next);
  expect(panel).toHaveTextContent('北京绿天津紫南京');
  fireEvent.click(within(panel).getByRole('button',{name:'上一条路线'}));
  expect(panel).toHaveTextContent('北京蓝郑州紫南京');
  fireEvent.click(next);
  fireEvent.click(screen.getByRole('button',{name:'确认前行'}));
  expect(screen.getByRole('status')).toHaveTextContent('beijing/tianjin/nanjing — blue');
});

it('does not add a step for a unique route',()=>{
  render(<Trip hand={['green','purple']}/>);
  expect(screen.queryByRole('group',{name:'可选路线'})).toBeNull();
  expect(screen.getByRole('button',{name:'确认前行'})).toBeEnabled();
});
