import { useEffect, useRef, useState } from 'react';
import { Copy, Check } from 'lucide-react';
export default function ContactCopy({email}:{email:string}) {
  const [status,setStatus]=useState<'idle'|'copied'|'failed'>('idle');const timer=useRef<number|undefined>(undefined);
  useEffect(()=>()=>window.clearTimeout(timer.current),[]);
  const copy=async()=>{
    window.clearTimeout(timer.current);
    try{await navigator.clipboard.writeText(email);setStatus('copied')}
    catch {setStatus('failed')}
    timer.current=window.setTimeout(()=>setStatus('idle'),3000);
  };
  return <div className="copy-control"><button className="button btn-primary magnetic" data-cursor="COPY" type="button" onClick={()=>void copy()}>{status==='copied'?<Check size={19}/>:<Copy size={19}/>} {status==='copied'?'COPIED ✓':'COPY EMAIL'}</button><span className="copy-status" role="status">{status==='copied'?'Email copied to clipboard.':status==='failed'?'Copy unavailable. Select the email address above.':''}</span></div>
}
