import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useGameScreen } from '../../src/components/useGameScreen';

function Screen() {
  const {button,hint,compact} = useGameScreen();
  return <main data-compact={compact}>{button}{hint}</main>;
}

function stub(obj: object, name:string, value:unknown) {
  const old = Object.getOwnPropertyDescriptor(obj,name);
  Object.defineProperty(obj,name,{configurable:true, value});
  return () => {
    if (old) Object.defineProperty(obj,name,old);
    else Reflect.deleteProperty(obj,name);
  };
}

it('enters fullscreen from a tap and follows browser exits without navigating', async () => {
  const root = document.documentElement;
  const changes: Array<() => void> = [];
  const update = (el:Element|null) => {
    changes.push(stub(document,'fullscreenElement',el));
    document.dispatchEvent(new Event('fullscreenchange'));
  };
  const request = vi.fn(async () => update(root));
  changes.push(stub(root,'requestFullscreen',request),stub(document,'fullscreenEnabled',true),
    stub(document,'exitFullscreen',async () => update(null)));
  try {
    render(<Screen/>);
    fireEvent.click(screen.getByLabelText('全屏'));
    await waitFor(() => expect(screen.getByLabelText('退出全屏')).toBeVisible());
    expect(request).toHaveBeenCalledWith({navigationUI:'hide'});
    fireEvent.click(screen.getByLabelText('退出全屏'));
    await waitFor(() => expect(screen.getByLabelText('全屏')).toBeVisible());
    act(() => update(root));
    expect(screen.getByLabelText('退出全屏')).toBeVisible();
    act(() => update(null));
    expect(screen.getByLabelText('全屏')).toBeVisible();
  } finally { changes.reverse().forEach(restore => restore()); }
});

it('explains the home-screen fallback if browser fullscreen is unavailable', () => {
  const restore = stub(document,'fullscreenEnabled',false);
  try {
    render(<Screen/>);
    fireEvent.click(screen.getByLabelText('全屏'));
    expect(screen.getByRole('status')).toHaveTextContent('添加到主屏幕');
    expect(screen.getByRole('main')).toHaveAttribute('data-compact','true');
    fireEvent.click(screen.getByLabelText('关闭全屏说明'));
    expect(screen.queryByRole('status')).toBeNull();
    fireEvent.click(screen.getByLabelText('恢复菜单'));
    expect(screen.getByRole('main')).toHaveAttribute('data-compact','false');
  } finally { restore(); }
});

it('uses the WebKit fullscreen gesture on tablets that lack the standard API', async () => {
  const root=document.documentElement;
  const changes:Array<()=>void>=[];
  const change=(el:Element|null)=>{
    changes.push(stub(document,'webkitFullscreenElement',el));
    document.dispatchEvent(new Event('webkitfullscreenchange'));
  };
  changes.push(stub(document,'fullscreenEnabled',false),
    stub(root,'webkitRequestFullscreen',()=>change(root)),
    stub(document,'webkitExitFullscreen',()=>change(null)));
  try {
    render(<Screen/>);
    fireEvent.click(screen.getByLabelText('全屏'));
    await waitFor(()=>expect(screen.getByLabelText('退出全屏')).toBeVisible());
    fireEvent.click(screen.getByLabelText('退出全屏'));
    await waitFor(()=>expect(screen.getByLabelText('全屏')).toBeVisible());
  } finally { changes.reverse().forEach(restore=>restore()); }
});

it('keeps a standalone display free of browser controls',()=>{
  const restore=stub(navigator,'standalone',true);
  try {
    render(<Screen/>);
    expect(screen.queryByRole('button')).toBeNull();
  } finally { restore(); }
});
