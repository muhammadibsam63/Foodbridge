'use client';
import {useState} from 'react';
import Link from 'next/link';
import {Mail,Send} from 'lucide-react';
import {api,useToast,Spinner} from '@/components/ui/index.jsx';
export default function ForgotPage(){
 const toast=useToast();const [email,setEmail]=useState('');const [busy,setBusy]=useState(false);const [result,setResult]=useState(null);
 async function submit(e){e.preventDefault();setBusy(true);
  try{const d=await api('/api/auth/forgot-password',{method:'POST',body:JSON.stringify({email})});setResult(d);toast('If the account exists, a reset link has been prepared.','info');}
  catch(err){toast(err.message,'error');}
  setBusy(false);}
 return <div className="card p-7 sm:p-9">
  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-mint text-brand-dark"><Mail size={22}/></span>
  <h1 className="mt-5 font-display text-3xl font-extrabold text-ink">Forgot your password?</h1>
  <p className="mt-2 text-sm text-muted">Enter your account email. We will prepare a secure, single-use reset link that expires in one hour.</p>
  {result?<div className="mt-6 space-y-3">
    <p className="rounded-2xl bg-brand-mint px-4 py-3 text-sm font-medium text-brand-dark">{result.message}</p>
    {result.emailDelivery&&<p className="rounded-2xl bg-paper px-4 py-3 text-sm text-muted">{result.emailDelivery}</p>}
    {result.devResetLink&&<Link href={result.devResetLink} className="btn-primary w-full !py-3">Reset my password (development link)</Link>}
    <Link href="/login" className="btn-ghost w-full">Back to sign in</Link></div>
  :<form onSubmit={submit} className="mt-6 space-y-4">
    <div><label className="label" htmlFor="email">Email</label>
    <input id="email" type="email" required className="field" placeholder="you@example.com" value={email} onChange={e=>setEmail(e.target.value)}/></div>
    <button className="btn-primary w-full !py-3.5" disabled={busy}>{busy?<Spinner size={17}/>:<Send size={17}/>}Send reset link</button>
    <p className="text-center text-sm text-muted"><Link href="/login" className="font-bold text-brand-dark hover:underline">Back to sign in</Link></p>
   </form>}
 </div>;
}
