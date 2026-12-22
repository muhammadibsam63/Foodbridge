'use client';
import {Suspense,useEffect,useState} from 'react';
import Link from 'next/link';
import {useSearchParams} from 'next/navigation';
import {MailCheck,MailX} from 'lucide-react';
import {api,Spinner} from '@/components/ui/index.jsx';
function Verify(){
 const params=useSearchParams();const token=params.get('token')||'';
 const [state,setState]=useState('working');const [message,setMessage]=useState('');
 useEffect(()=>{(async()=>{
  if(!token){setState('error');setMessage('Verification token is missing.');return;}
  try{const d=await api('/api/auth/verify-email',{method:'POST',body:JSON.stringify({token})});setState('done');setMessage(d.message);}
  catch(e){setState('error');setMessage(e.message);}
 })();},[token]);
 return <div className="card p-7 text-center sm:p-9">
  {state==='working'?<><div className="flex justify-center text-brand"><Spinner size={34}/></div>
   <h1 className="mt-5 font-display text-2xl font-extrabold text-ink">Verifying your email…</h1></>
  :<><span className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${state==='done'?'bg-brand-mint text-brand-dark':'bg-red-50 text-danger'}`}>
    {state==='done'?<MailCheck size={28}/>:<MailX size={28}/>}</span>
   <h1 className="mt-5 font-display text-2xl font-extrabold text-ink">{state==='done'?'Email verified':'Verification failed'}</h1>
   <p className="mt-2 text-sm text-muted">{message}</p>
   <Link href="/login" className="btn-primary mt-6 w-full !py-3">Continue to sign in</Link></>}
 </div>;
}
export default function Page(){return <Suspense fallback={<div className="skeleton h-64"/>}><Verify/></Suspense>;}
