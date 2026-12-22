'use client';
import {useEffect,useRef} from 'react';
export default function Reveal({children,className='',delay=0,y=26}){
 const ref=useRef(null);
 useEffect(()=>{
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  let ctx;
  (async()=>{
   const gsap=(await import('gsap')).default;
   const {ScrollTrigger}=await import('gsap/ScrollTrigger');
   gsap.registerPlugin(ScrollTrigger);
   ctx=gsap.context(()=>{
    gsap.from(ref.current,{opacity:0,y,duration:.85,delay,ease:'power3.out',
     scrollTrigger:{trigger:ref.current,start:'top 88%',once:true}});
   },ref);
  })();
  return()=>ctx&&ctx.revert();
 },[delay,y]);
 return <div ref={ref} className={className}>{children}</div>;
}
export function CountUp({value,suffix=''}){
 const ref=useRef(null);
 useEffect(()=>{
  const el=ref.current;if(!el)return;
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){el.textContent=value.toLocaleString()+suffix;return;}
  let ctx;
  (async()=>{
   const gsap=(await import('gsap')).default;
   const {ScrollTrigger}=await import('gsap/ScrollTrigger');
   gsap.registerPlugin(ScrollTrigger);
   const obj={n:0};
   ctx=gsap.context(()=>{
    gsap.to(obj,{n:value,duration:1.6,ease:'power2.out',
     scrollTrigger:{trigger:el,start:'top 92%',once:true},
     onUpdate:()=>{el.textContent=Math.round(obj.n).toLocaleString()+suffix;}});
   });
  })();
  return()=>ctx&&ctx.revert();
 },[value,suffix]);
 return <span ref={ref}>0{suffix}</span>;
}
