import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'motion/react';
import { ArrowUpRight, X, GitFork } from 'lucide-react';
import type { Project } from '../data/projects';
import { statusLabel } from '../data/projects';
import { finePointer, reducedMotion, clamp } from '../lib/motion';
export default function WorkIndex({projects}:{projects:Project[]}){
  const [hover,setHover]=useState<Project|null>(null),[selected,setSelected]=useState<Project|null>(null);
  const [previews,setPreviews]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null), opener=useRef<HTMLElement|null>(null);
  const x=useMotionValue(0), y=useMotionValue(0);
  const sx=useSpring(x,{stiffness:320,damping:30}),sy=useSpring(y,{stiffness:320,damping:30});
  useEffect(()=>{
    const fq=finePointer(),mq=reducedMotion();
    const sync=()=>{const active=fq.matches&&!mq.matches;setPreviews(active);if(!active)setHover(null)};
    sync();fq.addEventListener('change',sync);mq.addEventListener('change',sync);
    const dismiss=()=>setHover(null);window.addEventListener('scroll',dismiss,{passive:true});window.addEventListener('blur',dismiss);
    return()=>{fq.removeEventListener('change',sync);mq.removeEventListener('change',sync);window.removeEventListener('scroll',dismiss);window.removeEventListener('blur',dismiss)}
  },[]);
  useEffect(()=>{
    if(!selected)return;
    const d=dialog.current;if(!d)return;
    const old=document.body.style.overflow;document.body.style.overflow='hidden';
    if(!d.open)d.showModal();
    d.querySelector<HTMLElement>('.drawer-close')?.focus();
    return()=>{if(d.open)d.close();document.body.style.overflow=old;opener.current?.focus({preventScroll:true})};
  },[selected]);
  function move(e:PointerEvent){
    if(!previews||e.pointerType==='touch')return;
    const w=300,h=250,gap=22;
    x.set(clamp(e.clientX+gap,16,Math.max(16,window.innerWidth-w-16)));
    y.set(clamp(e.clientY-h*.4,16,Math.max(16,window.innerHeight-h-16)));
  }
  function open(p:Project,el:HTMLElement){opener.current=el;setHover(null);setSelected(p)}
  function close(){setSelected(null)}
  function key(e:KeyboardEvent<HTMLDialogElement>){if(e.key==='Escape'){e.preventDefault();close()}}
  return <>
    <div className="work-list">
      {projects.map(p=><button key={p.id} className="work-row" type="button" data-cursor="VIEW"
        onPointerEnter={e=>{if(previews&&e.pointerType!=='touch'){x.jump(clamp(e.clientX+22,16,Math.max(16,window.innerWidth-316)));y.jump(clamp(e.clientY-100,16,Math.max(16,window.innerHeight-266)));setHover(p)}}}
        onPointerMove={move} onPointerLeave={()=>setHover(null)}
        onClick={e=>open(p,e.currentTarget)} aria-label={'Open case study: '+p.subtitle}>
        <span className="work-number">{p.index}<span>.</span></span>
        <span className="work-name"><span className="work-title">{p.title}</span><span className="work-subtitle">{p.subtitle}</span></span>
        <span className="work-meta"><span className="tag">{p.category}</span><span className="mono">{p.year}</span></span>
        <span className="work-arrow"><ArrowUpRight size={24} strokeWidth={1.6}/></span>
      </button>)}
    </div>
    <AnimatePresence>{hover&&previews&&!selected&&<motion.div key={hover.id} className="work-float" aria-hidden="true"
      style={{x:sx,y:sy}} initial={{opacity:0,scale:.94}} animate={{opacity:1,scale:1}} exit={{opacity:0,scale:.96}} transition={{duration:.18}}>
      {hover.image&&<img src={hover.image} alt="" width="300" height="158"/>}
      <div className="float-body"><div className="float-top"><span className="mono">{statusLabel(hover)}</span><strong>{hover.metric?.value??hover.year}</strong></div><span>{hover.metric?.label??hover.category}</span><div className="tags">{hover.stack.slice(0,3).map(t=><span className="tag" key={t}>{t}</span>)}</div></div>
    </motion.div>}</AnimatePresence>
    <dialog className="project-dialog" ref={dialog} aria-labelledby="case-title" data-lenis-prevent onKeyDown={key} onCancel={e=>{e.preventDefault();close()}} onClose={close} onClick={e=>{if(e.target===e.currentTarget)close()}}>
      {selected&&<div className="drawer">
        <div className="drawer-top"><span className="eyebrow">CASE STUDY / {selected.index}</span><button className="drawer-close circle-button" type="button" onClick={close} aria-label="Close case study" data-cursor="CLOSE"><X/></button></div>
        <div className="drawer-head"><span className="status"><span className="live-dot"/>{statusLabel(selected)}</span><h2 id="case-title">{selected.title}</h2><p>{selected.subtitle}</p></div>
        {selected.image&&<img className="case-art" src={selected.image} alt={selected.subtitle+' — illustrative architecture visual'} width="960" height="600"/>}
        {selected.video&&<video className="case-art" src={selected.video} controls muted playsInline preload="metadata" aria-label={selected.title+' video preview'}/>}
        <p className="case-summary">{selected.summary}</p>
        <h3>Architecture highlights</h3><ol className="architecture-list">{selected.architectureHighlights.map((s,i)=><li key={s}><span className="mono">{String(i+1).padStart(2,'0')}</span>{s}</li>)}</ol>
        <h3>Stack</h3><div className="tags">{selected.stack.map(s=><span key={s} className="tag">{s}</span>)}</div>
        <div className="case-links">
          {selected.liveUrl&&<a className="button btn-primary" data-cursor="LIVE" href={selected.liveUrl} target="_blank" rel="noopener noreferrer">Visit Site <ArrowUpRight size={18}/></a>}
          {selected.githubUrl&&<a className="button" data-cursor="OPEN" href={selected.githubUrl} target="_blank" rel="noopener noreferrer"><GitFork size={18}/> Source <ArrowUpRight size={18}/></a>}
          {!selected.githubUrl&&!selected.liveUrl&&<span className="muted">Public project link not provided.</span>}
        </div>
      </div>}
    </dialog>
  </>
}
