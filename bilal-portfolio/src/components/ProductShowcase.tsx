import { useEffect,useRef } from 'react';
import { ArrowUpRight, GitFork, Layers3 } from 'lucide-react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Project } from '../data/projects';
import { statusLabel } from '../data/projects';
export default function ProductShowcase({projects}:{projects:Project[]}){
  const section=useRef<HTMLDivElement>(null),track=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!section.current||!track.current)return;
    gsap.registerPlugin(ScrollTrigger);
    const mm=gsap.matchMedia();
    mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)',()=>{
      const el=section.current!,tr=track.current!;
      const viewport=el.querySelector<HTMLElement>('.showcase-viewport')!;
      const amount=()=>Math.max(0,tr.scrollWidth-viewport.clientWidth);
      if(amount()<12)return;el.classList.add('has-scroll-motion');
      let tilt=0;
      const cards=gsap.utils.toArray<HTMLElement>('.product-plate',tr);
      // Scrub a transform-only track; velocity is intentionally bounded to a few degrees.
      const tween=gsap.to(tr,{x:()=>-amount(),ease:'none',scrollTrigger:{
        trigger:el,start:'top 104px',end:()=>'+='+Math.max(360,amount()*1.25),pin:true,scrub:.6,invalidateOnRefresh:true,
        onUpdate(self){tilt=gsap.utils.clamp(-3,3,self.getVelocity()/1300);gsap.to(cards,{rotateY:tilt,skewX:tilt*.30,duration:.22,overwrite:true,ease:'power2.out'})},
        onScrubComplete(){gsap.to(cards,{rotateY:0,skewX:0,duration:.35,overwrite:true})},
        onLeave(){gsap.set(cards,{rotateY:0,skewX:0})},onLeaveBack(){gsap.set(cards,{rotateY:0,skewX:0})}
      }});
      return()=>{el.classList.remove('has-scroll-motion');tween.scrollTrigger?.kill();tween.kill();gsap.killTweensOf(cards);gsap.set(cards,{clearProps:'transform'});gsap.set(tr,{clearProps:'transform'})}
    });
    return()=>mm.revert();
  },[]);
  return <div className="showcase-block" ref={section}>
    <div className="showcase-top"><div><p className="eyebrow">02 / PRODUCT LAB</p><h2 className="section-heading">SHIPPED PRODUCTS<br/><span>&amp; SITES.</span></h2></div><p className="section-note">Independent projects, designed for real workflows. Source is public where available; release links appear only when configured.</p></div>
    <div className="showcase-viewport">
      <div ref={track} className="showcase-track">
        {projects.map(p=><article className="product-plate spotlight-card" key={p.id}>
          <div className="plate-stage">{p.image?<img src={p.image} width="960" height="600" alt={p.subtitle+' — illustrative mockup'} loading="lazy"/>:<div className="empty-art"><Layers3/></div>}<span className="plate-status status"><span className="live-dot"/>{statusLabel(p)}</span><span className="plate-index mono">{p.index} // {p.year}</span></div>
          <div className="plate-info"><div><h3>{p.title}</h3><p>{p.subtitle}</p></div><div className="plate-links">
            {p.liveUrl?<a data-cursor="LIVE" className="button btn-small btn-primary magnetic" href={p.liveUrl} target="_blank" rel="noopener noreferrer">Visit Site <ArrowUpRight size={16}/></a>:<span className="slot-label" title="Set liveUrl in src/data/projects.ts">Visit Site · pending</span>}
            {p.githubUrl&&<a data-cursor="OPEN" className="button btn-small magnetic" href={p.githubUrl} target="_blank" rel="noopener noreferrer"><GitFork size={16}/> Source <ArrowUpRight size={16}/></a>}
          </div></div>
          <div className="plate-meta mono"><span>{p.category}</span><span>{p.metric?.value} / {p.metric?.label}</span></div>
        </article>)}
      </div>
    </div>
    <p className="showcase-foot mono"><span>SCROLL TO EXPLORE</span><span>{String(projects.length).padStart(2,'0')} PROJECTS IN THE LAB</span></p>
  </div>
}
