'use client';
import {useState} from 'react';
import Link from 'next/link';
import {KeyRound,CircleCheck,ShieldCheck} from 'lucide-react';
import {api,PageHeader,useToast,Spinner} from '@/components/ui/index.jsx';
export default function VerifyPage(){
 const toast=useToast();
 const [code,setCode]=useState('');const [busy,setBusy]=useState(false);const [result,setResult]=useState(null);const [error,setError]=useState('');
 async function submit(e){
  e.preventDefault();setBusy(true);setError('');setResult(null);
  try{const d=await api('/api/pickups/verify',{method:'POST',body:JSON.stringify({code})});
   setResult(d);toast(d.message);setCode('');
  }catch(err){setError(err.message);toast(err.message,'error');}
  setBusy(false);
 }
 return <div className="mx-auto max-w-xl">
  <PageHeader breadcrumb="Welfare Portal" title="Pickup verification"
   subtitle="Enter the one-time 6-digit code from your accepted request notification. Each code works once and expires."/>
  <div className="card p-7 sm:p-9">
   <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-mint text-brand-dark"><KeyRound size={28}/></span>
   {result?<div className="mt-6 text-center">
     <CircleCheck size={52} className="mx-auto text-brand"/>
     <h2 className="mt-4 font-display text-2xl font-extrabold text-ink">Pickup verified</h2>
     <p className="mt-2 text-sm text-muted">{result.message}</p>
     <p className="mt-1 text-sm text-muted">Verified at {new Date(result.verifiedAt).toLocaleString('en-GB')}</p>
     <div className="mt-6 flex flex-wrap justify-center gap-2">
      <Link href="/welfare/history" className="btn-primary">View distribution history</Link>
      <Link href="/welfare/browse" className="btn-ghost">Browse more food</Link></div></div>
   :<form onSubmit={submit} className="mt-6 space-y-4">
     <div><label className="label" htmlFor="code">6-digit pickup code</label>
      <input id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required
       value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,''))}
       placeholder="••••••" className="field text-center font-display !text-3xl font-extrabold tracking-[.45em]"/></div>
     {error&&<p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-danger" role="alert">{error}</p>}
     <button className="btn-primary w-full !py-3.5 !text-base" disabled={busy||code.length!==6}>
      {busy?<Spinner size={18}/>:<ShieldCheck size={18}/>}Verify pickup</button>
     <p className="text-center text-sm text-muted">Your code was sent in your notifications when the donor accepted. <Link href="/welfare/notifications" className="font-bold text-brand-dark hover:underline">Open notifications</Link></p>
    </form>}
  </div>
  <div className="card mt-5 p-6 text-sm leading-relaxed text-muted">
   <h2 className="font-display text-base font-bold text-ink">How verification protects everyone</h2>
   <ul className="mt-2 list-disc space-y-1.5 pl-5">
    <li>Codes are generated only after a donor accepts your request.</li>
    <li>Each code is single-use — duplicate verification is rejected.</li>
    <li>Codes expire, and the verification time and user are recorded.</li>
    <li>Keep your code private until you are at the pickup point.</li>
   </ul></div>
 </div>;
}
