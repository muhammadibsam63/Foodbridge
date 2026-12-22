'use client';
import {useRef,useState,useEffect} from 'react';
import {MessageCircle,X,Send,Sparkles} from 'lucide-react';
import {api,Spinner} from '@/components/ui/index.jsx';
export default function ChatWidget(){
 const [open,setOpen]=useState(false);
 const [messages,setMessages]=useState([{role:'assistant',content:'Assalam-o-Alaikum! I am the FoodBridge assistant. Ask me how to donate food, register your organization, or verify a pickup.'}]);
 const [input,setInput]=useState('');const [busy,setBusy]=useState(false);const [modeLabel,setModeLabel]=useState('');
 const endRef=useRef(null);
 useEffect(()=>{endRef.current?.scrollIntoView({behavior:'smooth'});},[messages,open]);
 async function send(text){
  const q=(text||input).trim();if(!q||busy)return;
  setInput('');setMessages(m=>[...m,{role:'user',content:q}]);setBusy(true);
  try{const d=await api('/api/ai/chat',{method:'POST',body:JSON.stringify({message:q})});
   setMessages(m=>[...m,{role:'assistant',content:d.answer}]);setModeLabel(d.modeLabel||'');
  }catch(e){setMessages(m=>[...m,{role:'assistant',content:e.message}]);}
  setBusy(false);
 }
 return <>
  <button onClick={()=>setOpen(!open)} aria-label={open?'Close AI assistant':'Open AI assistant'}
   className="fixed bottom-5 right-5 z-[100] flex items-center gap-2 rounded-full bg-brand-dark py-3 pl-4 pr-5 font-semibold text-white shadow-lift transition hover:bg-brand">
   {open?<X size={20}/>:<><Sparkles size={19}/>Ask AI</>}</button>
  {open&&<div className="fixed bottom-24 right-4 z-[100] flex h-[min(560px,72vh)] w-[min(94vw,400px)] flex-col overflow-hidden rounded-3xl border border-line bg-white shadow-lift sm:right-5" role="dialog" aria-label="AI Food Assistant">
   <div className="bg-brand-dark px-5 py-4 text-white">
    <p className="font-display text-base font-extrabold">AI Food Assistant</p>
    <p className="text-xs text-white/75">{modeLabel||'Answers about donations, registration and pickups'}</p></div>
   <div className="flex-1 space-y-3 overflow-y-auto bg-paper px-4 py-4">
    {messages.map((m,i)=><div key={i} className={m.role==='user'?'flex justify-end':'flex justify-start'}>
     <div className={m.role==='user'?'max-w-[85%] rounded-2xl rounded-br-md bg-brand px-4 py-2.5 text-sm leading-relaxed text-white':'max-w-[85%] whitespace-pre-line rounded-2xl rounded-bl-md border border-line bg-white px-4 py-2.5 text-sm leading-relaxed text-ink'}>{m.content}</div></div>)}
    {busy&&<div className="flex items-center gap-2 text-sm text-muted"><Spinner size={16}/>Thinking…</div>}
    <div ref={endRef}/></div>
   <div className="flex flex-wrap gap-1.5 border-t border-line px-3 pt-3">
    {['How do I donate food?','How does pickup verification work?','How do organizations register?'].map(q=>
     <button key={q} onClick={()=>send(q)} className="rounded-full bg-brand-mint px-3 py-1.5 text-xs font-semibold text-brand-dark hover:bg-brand-mint/70">{q}</button>)}
   </div>
   <form className="flex gap-2 p-3" onSubmit={e=>{e.preventDefault();send();}}>
    <input value={input} onChange={e=>setInput(e.target.value)} placeholder="Ask any question" aria-label="Ask any question" className="field flex-1"/>
    <button className="btn-primary !px-3.5" disabled={busy||!input.trim()} aria-label="Send">{busy?<Spinner size={17}/>:<Send size={17}/>}</button>
   </form></div>}
 </>;
}
