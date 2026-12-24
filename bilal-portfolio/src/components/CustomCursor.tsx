import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { useEffect, useState } from 'react';
import { finePointer, reducedMotion } from '../lib/motion';
export default function CustomCursor(){
  const x=useMotionValue(-120), y=useMotionValue(-120);
  const sx=useSpring(x,{stiffness:400,damping:33,mass:.48}), sy=useSpring(y,{stiffness:400,damping:33,mass:.48});
  const [label,setLabel]=useState(''),[visible,setVisible]=useState(false),[down,setDown]=useState(false),[enabled,setEnabled]=useState(false);
  const left=useTransform(sx,n=>n), top=useTransform(sy,n=>n);
  useEffect(()=>{
    const mq=finePointer(),rm=reducedMotion();
    let active=false;
    function sync(){active=mq.matches&&!rm.matches;setEnabled(active);if(!active){setVisible(false);setDown(false);setLabel('');document.documentElement.classList.remove('cursor-enhanced');} }
    function move(e:PointerEvent){
      if(!active||e.pointerType==='touch')return;
      x.set(e.clientX);y.set(e.clientY);setVisible(true);document.documentElement.classList.add('cursor-enhanced');
      const el=e.target instanceof Element?e.target.closest<HTMLElement>('[data-cursor]'):null;
      setLabel(el?.dataset.cursor?.slice(0,12)??'');
    }
    const leave=()=>{setVisible(false);setDown(false);document.documentElement.classList.remove('cursor-enhanced')};
    const press=(e:PointerEvent)=>{if(active&&e.pointerType!=='touch')setDown(true)};
    const release=()=>setDown(false);
    const reset=()=>{if(document.hidden)leave()};
    sync();mq.addEventListener('change',sync);rm.addEventListener('change',sync);
    window.addEventListener('pointermove',move,{passive:true});document.documentElement.addEventListener('pointerleave',leave);
    window.addEventListener('pointerdown',press);window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
    window.addEventListener('blur',leave);document.addEventListener('visibilitychange',reset);
    return()=>{document.documentElement.classList.remove('cursor-enhanced');mq.removeEventListener('change',sync);rm.removeEventListener('change',sync);window.removeEventListener('pointermove',move);document.documentElement.removeEventListener('pointerleave',leave);window.removeEventListener('pointerdown',press);window.removeEventListener('pointerup',release);window.removeEventListener('pointercancel',release);window.removeEventListener('blur',leave);document.removeEventListener('visibilitychange',reset)};
  },[x,y]);
  if(!enabled)return null;
  return <div className="cursor-layer" aria-hidden="true">
    <motion.div className="cursor-anchor" style={{x:left,y:top}} initial={false} animate={{opacity:visible?1:0}}>
      <motion.div className={'cursor-ring'+(label?' cursor-label':'')} style={{x:'-50%',y:'-50%'}} initial={false} animate={{scale:down ? .78 : 1,width:label?Math.max(68,label.length*8+28):32,height:label?34:32}} transition={{type:'spring',stiffness:520,damping:32}}>
        {label&&<span>{label}</span>}
      </motion.div>
    </motion.div>
    <motion.div className="cursor-anchor" style={{x,y}} initial={false} animate={{opacity:visible&&!label?1:0}}><span className="cursor-point"/></motion.div>
  </div>;
}
