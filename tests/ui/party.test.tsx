import { cityById } from '../../src/data/cities';
import { act, fireEvent, render, renderHook, waitFor, within } from '@testing-library/react';
import { partyInvite, usePartyHost, usePartyPhone } from '../../src/components/useParty';
import { PartyPhone } from '../../src/components/PartyPhone';
import { PublicScreen } from '../../src/components/Projection';

const transport=vi.hoisted(()=>({receipts:[] as (()=>void)[],peers:new Map<string,{
  channels:{open:boolean;close:()=>void;received:unknown[]}[];
  reconnects:number;disconnect:()=>void;emit:(name:string,data?:unknown)=>void;
}>()}));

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
    received:unknown[]=[];
    override emit(name:string,data?:unknown){
      if (name==='data') this.received.push(data);
      super.emit(name,data);
    }
    open=true;
    metadata:unknown;
    constructor(metadata:unknown){super();this.metadata=metadata;}
    send(data:unknown){
      const deliver=()=>{if(this.open)this.remote.emit('data',structuredClone(data));};
      // Hold preload receipts to exercise independently delayed devices.
      const message=data as {type?:string;id?:string};
      if(message?.type==='echo' && message.id) transport.receipts.push(deliver);
      else Promise.resolve().then(deliver);
    }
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
    disconnected=false;
    reconnects=0;
    disconnect(){this.disconnected=true;this.emit('disconnected');}
    reconnect(){
      if (!this.disconnected) throw Error('already connected');
      this.disconnected=false;
      this.reconnects++;
      this.emit('open');
    }
    constructor(id:string){
      super();this.id=id;
      peers.set(id,this);transport.peers.set(id,this);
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
    destroy(){transport.peers.delete(this.id);peers.delete(this.id);this.channels.forEach(c=>c.close());}
  }
  return {Peer};
});

it('connects two controllers, keeps cards private and accepts a quiz outside the turn',async()=>{
  const random=vi.spyOn(Math,'random').mockReturnValue(.091);
  const host=renderHook(usePartyHost);
  const invite=host.result.current.invite;
  expect(partyInvite('#play='+invite)).toBe(invite);
  expect(partyInvite('#join='+invite)).toBeUndefined();
  const phone=()=>{
    sessionStorage.clear();
    localStorage.clear();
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
    for (const [i,device] of [a,b].entries()) {
      await device.get.findByText('秘密目的地');
      expect(device.get.queryByRole('button',{name:'掷骰'})).toBeNull();
      const goal=host.result.current.room.game!.players[i].destinationId;
      expect(device.view.container.querySelector('.card-obverse strong')).toHaveTextContent(cityById(goal).name);
      device.click('收起卡牌');
    }
    await a.get.findByRole('button',{name:'掷骰'},{timeout:2000});
    await waitFor(()=>expect(b.get.queryByText('秘密目的地')).toBeNull());
    expect(b.get.queryByRole('button',{name:'掷骰'})).toBeNull();
    b.click('查看我的卡牌');
    b.click('翻开目的地');
    expect(a.get.queryByText('秘密目的地')).toBeNull();
    b.click('收起卡牌');
    a.click('掷骰');
    await a.get.findByRole('button',{name:'确认前行'});
    expect(a.get.queryByRole('button',{name:'掷骰'})).toBeNull();
    const clock=vi.spyOn(Date,'now').mockReturnValue(Date.now()+2200);
    a.click('沈阳');
    await waitFor(()=>expect(a.button('确认前行')).toBeEnabled());
    a.click('确认前行');
    await waitFor(()=>expect(host.result.current.board?.prize).toBe('shenyang'));
    act(()=>host.result.current.beginQuiz());
    await b.get.findByRole('dialog',{name:'城市抢答'});
    const tv=render(<PublicScreen host={host.result.current}/>);
    expect(within(tv.container).getByRole('dialog',{name:'城市抢答'})).toHaveTextContent('沈阳');
    expect(transport.receipts).toHaveLength(2);
    act(()=>transport.receipts.shift()!());
    expect(host.result.current.board?.quiz?.readAt).toBe(0);
    expect(a.view.container.querySelector('.quiz-choices')).toBeNull();
    act(()=>transport.receipts.shift()!());
    expect(host.result.current.board?.quiz?.readAt).toBeGreaterThan(0);
    const {id,correct,readAt,question}=host.result.current.room.game!.quiz!;
    for (const device of [a,b]) {
      expect(device.get.queryByText(question)).toBeNull();
      expect(device.view.container.querySelectorAll('.quiz-choices button')).toHaveLength(0);
    }
    clock.mockReturnValue(readAt+150);
    await b.get.findByText(question,{},{timeout:4000});
    const opts=b.view.container.querySelectorAll('.quiz-choices button');
    expect(opts[correct]).toBeDisabled();
    fireEvent.click(opts[correct]);
    expect(host.result.current.board?.quiz?.attempted).toEqual([]);
    expect(host.result.current.board?.quiz?.deadline).toBe(0);
    act(()=>host.result.current.finishReading(id));
    const startAt=host.result.current.board!.quiz!.startAt;
    clock.mockReturnValue(startAt+150);
    await waitFor(()=>expect(opts[correct]).toBeEnabled());
    fireEvent.click(opts[correct]);
    await waitFor(()=>expect(host.result.current.board?.quiz?.attempted).toEqual([1]));
    expect(host.result.current.board?.scores).toEqual([2,0]);
    expect(host.result.current.board?.quiz?.answer).toBeNull();
    await a.get.findByText(question);
    clock.mockReturnValue(startAt+750);
    fireEvent.click(a.view.container.querySelectorAll('.quiz-choices button')[correct]);
    await waitFor(()=>expect(a.view.container.querySelector('.quiz-podium')).toHaveTextContent('醒狮'));
    expect(host.result.current.board?.scores).toEqual([2,2]);
    clock.mockRestore();
    act(()=>b.view.unmount());
    await waitFor(()=>expect(host.result.current.room.members[1].online).toBe(false));
  } finally {
    random.mockRestore();
    vi.restoreAllMocks();
    sessionStorage.clear();
    localStorage.clear();
  }
},15000);

afterEach(()=>{
  localStorage.clear();
  sessionStorage.clear();
});

async function singlePhone() {
  const host=renderHook(usePartyHost);
  await waitFor(()=>expect(host.result.current.online).toBe('ready'));
  const invite=host.result.current.invite;
  const phone=renderHook(()=>usePartyPhone(invite));
  await waitFor(()=>expect(phone.result.current.packet?.me).toBe(0));
  return {host,phone,invite};
}

it('recovers host signalling in place and pauses the disconnected phone until pageshow',async()=>{
  const {host,phone,invite}=await singlePhone();
  const id=invite.split('.')[0];
  const server=transport.peers.get(id)!;
  const original=host.result.current.room.members[0].key;
  act(()=>{server.emit('error',{type:'network'}); server.disconnect();});
  expect(host.result.current.online).toBe('failed');
  await waitFor(()=>expect(host.result.current.online).toBe('ready'),{timeout:2000});
  expect(transport.peers.get(id)).toBe(server);
  expect(server.channels[0].open).toBe(true);
  act(()=>{host.result.current.retry();});
  await waitFor(()=>expect(server.reconnects).toBe(2));
  expect(server.channels[0].open).toBe(true);
  act(()=>{window.dispatchEvent(new Event('pagehide'));server.channels[0].close();});
  expect(phone.result.current.packet).toBeUndefined();
  await act(async()=>{await new Promise(resolve=>setTimeout(resolve,700));});
  expect(server.channels).toHaveLength(1);
  act(()=>{window.dispatchEvent(new Event('pageshow'));});
  await waitFor(()=>expect(phone.result.current.packet?.me).toBe(0));
  expect(host.result.current.room.members[0].key).toBe(original);
  const count=server.channels.length;
  act(()=>{window.dispatchEvent(new Event('pagehide'));window.dispatchEvent(new Event('pageshow'));});
  await waitFor(()=>expect(server.channels[count-1].received).toContainEqual({type:'sync'}));
  expect(server.channels).toHaveLength(count);
});

it('resumes a seat in a new tab, stops the older page and requires host approval in a different browser',async()=>{
  const {host,phone,invite}=await singlePhone();
  act(()=>phone.result.current.send({type:'pick',piece:'panda'}));
  await waitFor(()=>expect(host.result.current.room.members[0].piece).toBe('panda'));
  sessionStorage.clear();
  localStorage.clear();
  const second=renderHook(()=>usePartyPhone(invite));
  await waitFor(()=>expect(second.result.current.packet?.me).toBe(1));
  act(()=>second.result.current.send({type:'pick',piece:'lion'}));
  await waitFor(()=>expect(host.result.current.room.members[1].piece).toBe('lion'));
  act(()=>host.result.current.start());
  await waitFor(()=>expect(second.result.current.packet?.play).toBeTruthy());
  const own=second.result.current.packet!.play!.own;
  const initial=host.result.current.room.game;
  sessionStorage.clear();
  const replacement=renderHook(()=>usePartyPhone(invite));
  await waitFor(()=>expect(replacement.result.current.packet?.play?.own).toEqual(own));
  act(()=>{window.dispatchEvent(new StorageEvent('storage',{key:'journey-seat-'+invite.split('.')[0]}));});
  expect(second.result.current.error).toContain('另一个页面');
  expect(second.result.current.packet).toBeUndefined();
  expect(host.result.current.room.members).toHaveLength(2);
  sessionStorage.clear();
  localStorage.clear();
  const guest=renderHook(()=>usePartyPhone(invite));
  await waitFor(()=>expect(guest.result.current.error).toBe('本局已开始'));
  act(()=>{host.result.current.recover(true);guest.result.current.retry();});
  await waitFor(()=>expect(guest.result.current.code).toMatch(/^\d{4}$/));
  expect(guest.result.current.code).toBe(host.result.current.code);
  act(()=>host.result.current.approve(1));
  expect(guest.result.current.packet).toBeUndefined();
  act(()=>replacement.unmount());
  expect(host.result.current.room.members[1].online).toBe(false);
  act(()=>host.result.current.approve(1));
  await waitFor(()=>expect(guest.result.current.packet?.play?.own).toEqual(own));
  expect(host.result.current.recovering).toBe(false);
  expect(host.result.current.room.game).toBe(initial);
});
