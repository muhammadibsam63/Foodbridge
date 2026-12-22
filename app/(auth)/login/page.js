'use client';
import {Suspense,useState} from 'react';
import Link from 'next/link';
import {useRouter,useSearchParams} from 'next/navigation';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {Eye,EyeOff,LogIn} from 'lucide-react';
import {loginSchema} from '@/lib/validation.js';
import {api,useToast,Spinner} from '@/components/ui/index.jsx';
function LoginForm(){
 const router=useRouter();const params=useSearchParams();const toast=useToast();
 const [show,setShow]=useState(false);const [error,setError]=useState('');
 const {register,handleSubmit,formState:{errors,isSubmitting}}=useForm({resolver:zodResolver(loginSchema)});
 async function onSubmit(values){
  setError('');
  try{const d=await api('/api/auth/login',{method:'POST',body:JSON.stringify(values)});
   toast(`Welcome back, ${d.user.name.split(' ')[0]}.`);
   const next=params.get('next');
   router.push(next&&next.startsWith('/')?next:d.redirect);router.refresh();
  }catch(e){setError(e.message);}
 }
 return <div className="card p-7 sm:p-9">
  <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink">Welcome back</h1>
  <p className="mt-2 text-sm text-muted">Sign in to your donor, welfare or admin account.</p>
  {error&&<p className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-danger" role="alert">{error}</p>}
  <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
   <div><label className="label" htmlFor="email">Email</label>
    <input id="email" type="email" autoComplete="email" className="field" placeholder="you@example.com" {...register('email')}/>
    {errors.email&&<p className="err">{errors.email.message}</p>}</div>
   <div><div className="flex items-center justify-between"><label className="label" htmlFor="password">Password</label>
    <Link href="/forgot-password" className="mb-1.5 text-[13px] font-semibold text-brand-dark hover:underline">Forgot password?</Link></div>
    <div className="relative"><input id="password" type={show?'text':'password'} autoComplete="current-password" className="field pr-11" placeholder="Your password" {...register('password')}/>
    <button type="button" onClick={()=>setShow(!show)} aria-label={show?'Hide password':'Show password'} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-muted hover:text-ink">{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></div>
    {errors.password&&<p className="err">{errors.password.message}</p>}</div>
   <button className="btn-primary w-full !py-3.5 !text-base" disabled={isSubmitting}>{isSubmitting?<Spinner size={18}/>:<LogIn size={18}/>}Sign in</button>
  </form>
  <p className="mt-6 text-center text-sm text-muted">New to FoodBridge? <Link href="/register" className="font-bold text-brand-dark hover:underline">Create an account</Link></p>
 </div>;
}
export default function LoginPage(){return <Suspense fallback={<div className="skeleton h-96"/>}><LoginForm/></Suspense>;}
