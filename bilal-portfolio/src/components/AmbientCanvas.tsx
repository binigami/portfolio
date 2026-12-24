import { useEffect, useRef } from 'react';
import { finePointer, reducedMotion } from '../lib/motion';
export default function AmbientCanvas(){
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas=ref.current; if(!canvas)return;
    const ctx=canvas.getContext('2d',{alpha:true}); if(!ctx)return;
    let width=1,height=1,px=.5,py=.5,tx=.5,ty=.5,raf=0,visible=false;
    const media=reducedMotion(),fine=finePointer();
    function draw(){
      if(!ctx)return;ctx.clearRect(0,0,width,height);
      const r=Math.max(width,height)*.55;
      const g=ctx.createRadialGradient(px*width,py*height,0,px*width,py*height,r);
      g.addColorStop(0,'rgba(255,77,28,.12)');g.addColorStop(.28,'rgba(255,77,28,.035)');g.addColorStop(1,'rgba(255,77,28,0)');
      ctx.fillStyle=g;ctx.fillRect(0,0,width,height);
    }
    function schedule(){if(!raf&&visible&&!document.hidden)raf=requestAnimationFrame(step)}
    function step(){raf=0;if(!visible||document.hidden)return;px+=(tx-px)*.085;py+=(ty-py)*.085;draw();if(!media.matches&&Math.abs(tx-px)+Math.abs(ty-py)>.002)schedule()}
    function resize(){const b=canvas!.getBoundingClientRect();const dpr=Math.min(window.devicePixelRatio||1,1.25);width=Math.max(1,Math.round(b.width*dpr));height=Math.max(1,Math.round(b.height*dpr));canvas!.width=width;canvas!.height=height;schedule()}
    function move(e:PointerEvent){if(!visible||media.matches||!fine.matches||e.pointerType==='touch')return;const b=canvas!.getBoundingClientRect();tx=Math.max(0,Math.min(1,(e.clientX-b.left)/Math.max(1,b.width)));ty=Math.max(0,Math.min(1,(e.clientY-b.top)/Math.max(1,b.height)));schedule()}
    const io=new IntersectionObserver(([entry])=>{visible=!!entry?.isIntersecting;if(visible)schedule();else{cancelAnimationFrame(raf);raf=0}});
    const ro=new ResizeObserver(resize);io.observe(canvas);ro.observe(canvas);
    const visibility=()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0}else schedule()};
    const preference=()=>{if(media.matches){tx=px=.5;ty=py=.5;}schedule()};
    window.addEventListener('pointermove',move,{passive:true});document.addEventListener('visibilitychange',visibility);media.addEventListener('change',preference);
    resize();
    return()=>{io.disconnect();ro.disconnect();cancelAnimationFrame(raf);window.removeEventListener('pointermove',move);document.removeEventListener('visibilitychange',visibility);media.removeEventListener('change',preference)};
  },[]);
  return <canvas ref={ref} className="ambient-canvas" aria-hidden="true"/>;
}
