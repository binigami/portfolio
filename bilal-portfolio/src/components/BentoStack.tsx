import { useRef } from 'react';
import type { PointerEvent } from 'react';
import { Code2, Server, BrainCircuit, PanelsTopLeft } from 'lucide-react';
const stack = [
  {id:'lang', name:'Core Languages', number:'01', icon:Code2, tags:['C++','Python','Rust','Kotlin','TypeScript'], text:'From native code to typed interfaces.'},
  {id:'infra', name:'Systems & Infra',number:'02',icon:Server,tags:['Tauri','Linux / Ubuntu','Nginx + TLS','Docker Compose','SQLite FTS5'],text:'Local execution, isolation and dependable boundaries.'},
  {id:'ai', name:'AI & Vision',number:'03',icon:BrainCircuit,tags:['Multi-LLM Routers','Ollama','PyTorch','OpenCV','RapidOCR'],text:'Resilient models, perception and retrieval.'},
  {id:'web', name:'Web & Motion',number:'04',icon:PanelsTopLeft,tags:['Astro','React','Tailwind CSS v4','GSAP','Next.js'],text:'Static-first delivery and deliberate interaction.'}
];
export default function BentoStack(){
  const root=useRef<HTMLDivElement>(null);
  function move(e:PointerEvent<HTMLElement>){if(e.pointerType==='touch')return;const b=e.currentTarget.getBoundingClientRect();e.currentTarget.style.setProperty('--spot-x',((e.clientX-b.left)/b.width*100)+'%');e.currentTarget.style.setProperty('--spot-y',((e.clientY-b.top)/b.height*100)+'%')}
  return <div ref={root} className="bento">
    {stack.map(s=>{const Icon=s.icon;return <article onPointerMove={move} className={'bento-card spotlight-card bento-'+s.id} key={s.id}>
      <div className="bento-top"><Icon size={28} strokeWidth={1.4}/><span className="mono">SYS / {s.number}</span></div>
      <h3>{s.name}</h3><p>{s.text}</p><div className="tags">{s.tags.map(t=><span className="tag" key={t}>{t}</span>)}</div>
    </article>})}
  </div>
}
