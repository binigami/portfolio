/** Runtime motion preferences; never measure a pointer on touch-only devices. */
export const finePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)');
export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)');
export const clamp = (n:number, min:number,max:number) => Math.max(min,Math.min(max,n));
