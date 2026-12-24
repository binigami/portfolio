import { useEffect, useState } from 'react';
export default function LocalTime({timezone}:{timezone:string}) {
  const [clock,setClock] = useState('--:--');
  useEffect(() => {
    const format = new Intl.DateTimeFormat('en-GB',{timeZone:timezone,hour:'2-digit',minute:'2-digit',hour12:false});
    const tick=()=>setClock(format.format(new Date()));
    tick(); const timer=window.setInterval(tick,1000 * 15);
    return ()=>window.clearInterval(timer);
  },[timezone]);
  return <span className="local-time" aria-label={clock === '--:--' ? 'Pakistan time' : 'Pakistan time '+clock}><span className="live-dot" aria-hidden="true"/><span>LAHORE, PK</span><span className="nav-time">{clock} PKT</span></span>;
}
