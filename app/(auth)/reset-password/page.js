'use client';
import {Suspense,useState} from 'react';
import Link from 'next/link';
import {useSearchParams,useRouter} from 'next/navigation';
import {KeyRound} from 'lucide-react';
import {api,useToast,Spinner} from '@/components/ui/index.jsx';
function ResetForm(){
 const params=useSearchParams();const router=useRouter();const toast=useToast();
 const token=params.get('token')||'';
 const [password,setPassword]=useState('');const [confirm,setConfirm]=useState('');const [busy,setBusy]=useState(false);const [error,setError]=useState('');
 async function submit(e){e.preventDefault();setError('');
  if(password.length<8)return setError('Password must be at least 8 characters.');
  if(password!==confirm)return setError('Passwords do not match.');
  setBusy(true);
  try{const d=await api('/api/auth/reset-password',{method:'POST',body:JSON.stringify({token,password})});
   toast(d.message);router.push('/login');
  }catch(err){setError(err.message);}
  setBusy(false);}
 if(!token)return <div className="card p-7 sm:p-9"><h1 className="font-display text-2xl font-extrabold text-ink">Reset link missing</h1>
  <p className="mt-2 text-sm text-muted">This page needs a valid reset token. Please request a new link.</p>
  <Link href="/forgot-password" className="btn-primary mt-6 w-full !py-3">Request a new link</Link></div>;
 return <div className="card p-7 sm:p-9">
  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-mint text-brand-dark"><KeyRound size={22}/></span>
  <h1 className="mt-5 font-display text-3xl font-extrabold text-ink">Set a new password</h1>
  <p className="mt-2 text-sm text-muted">Choose a strong password of at least 8 characters. This link works only once.</p>
  {error&&<p className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-danger" role="alert">{error}</p>}
  <form onSubmit={submit} className="mt-6 space-y-4">
   <div><label className="label" htmlFor="password">New password</label>
   <input id="password" type="password" autoComplete="new-password" required className="field" value={password} onChange={e=>setPassword(e.target.value)}/></div>
   <div><label className="label" htmlFor="confirm">Confirm new password</label>
   <input id="confirm" type="password" autoComplete="new-password" required className="field" value={confirm} onChange={e=>setConfirm(e.target.value)}/></div>
   <button className="btn-primary w-full !py-3.5" disabled={busy}>{busy&&<Spinner size={17}/>}Update password</button>
  </form></div>;
}
export default function Page(){return <Suspense fallback={<div className="skeleton h-80"/>}><ResetForm/></Suspense>;}
