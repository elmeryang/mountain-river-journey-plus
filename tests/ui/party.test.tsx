import { act, fireEvent, render, renderHook, waitFor, within } from '@testing-library/react';
import { partyInvite, usePartyHost } from '../../src/components/useParty';
import { PartyPhone } from '../../src/components/PartyPhone';
import { PublicScreen } from '../../src/components/Projection';

// A pair of in-memory data channels for each phone. Messages are delivered
// asynchronously and cloned, so no test component shares a board object.
vi.mock('peerjs',()=>{
  class Events {
    handlers=new Map<string,(data?:unknown)=>void>();
    on(name:string,fn:(data?:unknown)=>void){this.handlers.set(name,fn);}
    emit(name:string,data?:unknown){this.handlers.get(name)?.(data);}
  }
  class Channel extends Events {
    remote!:Channel;
    open=true;
    metadata:unknown;
    constructor(metadata:unknown){super();this.metadata=metadata;}
    send(data:unknown){Promise.resolve().then(()=>{if(this.open)this.remote.emit('data',structuredClone(data));});}
    close(){
      if (!this.open) return;
      this.open=false;
      this.remote.open=false;
      this.emit('close');
      this.remote.emit('close');
    }
  }
  const peers=new Map<string,Peer>();
  class Peer extends Events {
    channels:Channel[]=[];
    id:string;
    constructor(id:string){
      super();this.id=id;
      peers.set(id,this);
      Promise.resolve().then(()=>this.emit('open'));
    }
    connect(id:string,{metadata}:{metadata:unknown}){
      const target=peers.get(id)!;
      const client=new Channel(metadata),server=new Channel(metadata);
      client.remote=server;
      server.remote=client;
      target.channels.push(server);
      this.channels.push(client);
      Promise.resolve().then(()=>{target.emit('connection',server);client.emit('open');});
      return client;
    }
    destroy(){peers.delete(this.id);this.channels.forEach(c=>c.close());}
  }
  return {Peer};
});

it('connects two controllers, keeps cards private and accepts a quiz outside the turn',async()=>{
  const random=vi.spyOn(Math,'random').mockReturnValue(.1);
  const host=renderHook(usePartyHost);
  const invite=host.result.current.invite;
  expect(partyInvite('#play='+invite)).toBe(invite);
  expect(partyInvite('#join='+invite)).toBeUndefined();
  const phone=()=>{
    sessionStorage.clear();
    const view=render(<PartyPhone invite={invite}/>);
    const get=within(view.container);
    return {get,view,button:(name:string)=>get.getByRole('button',{name}),click:(name:string)=>fireEvent.click(get.getByRole('button',{name}))};
  };
  try {
    await waitFor(()=>expect(host.result.current.online).toBe('ready'));
    const a=phone();
    await a.get.findByText('选择你的旅人');
    a.click('熊猫');
    await waitFor(()=>expect(a.button('熊猫')).toHaveAttribute('aria-pressed','true'));
    const b=phone();
    await b.get.findByText('选择你的旅人');
    expect(b.button('熊猫')).toBeDisabled();
    b.click('醒狮');
    await waitFor(()=>expect(a.button('开始旅程')).toBeEnabled());
    a.click('开始旅程');
    await a.get.findByRole('button',{name:'掷骰'});
    expect(b.get.queryByRole('button',{name:'掷骰'})).toBeNull();
    b.click('查看我的卡牌');
    b.click('翻开目的地');
    expect(a.get.queryByText('秘密目的地')).toBeNull();
    b.click('收起卡牌');
    a.click('掷骰');
    await a.get.findByRole('button',{name:'确认前行'});
    const clock=vi.spyOn(Date,'now').mockReturnValue(Date.now()+2200);
    a.click('沈阳');
    await waitFor(()=>expect(a.button('确认前行')).toBeEnabled());
    a.click('确认前行');
    await waitFor(()=>expect(host.result.current.board?.prize).toBe('shenyang'));
    act(()=>host.result.current.beginQuiz());
    await b.get.findByRole('dialog',{name:'风物抢答'});
    const tv=render(<PublicScreen host={host.result.current}/>);
    expect(within(tv.container).getByRole('dialog',{name:'风物抢答'})).toHaveTextContent('沈阳');
    const correct=host.result.current.room.game!.quiz!.correct;
    const opts=b.view.container.querySelectorAll('.quiz-choices button');
    fireEvent.click(opts[correct]);
    await a.get.findByText(/醒狮 抢答成功/);
    expect(host.result.current.board?.scores).toEqual([2,1]);
    clock.mockRestore();
    act(()=>b.view.unmount());
    await waitFor(()=>expect(host.result.current.room.members[1].online).toBe(false));
  } finally {
    random.mockRestore();
    vi.restoreAllMocks();
    sessionStorage.clear();
  }
},15000);
