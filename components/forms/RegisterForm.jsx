'use client';
import {useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {Eye,EyeOff,UserPlus,MailCheck} from 'lucide-react';
import {registerDonorSchema,registerWelfareSchema} from '@/lib/validation.js';
import {AREAS} from '@/lib/constants.js';
import {api,useToast,Spinner} from '@/components/ui/index.jsx';
export default function RegisterForm({role}){
 const router=useRouter();const toast=useToast();
 const [show,setShow]=useState(false);const [error,setError]=useState('');const [result,setResult]=useState(null);
 const isDonor=role==='donor';
 const {register,handleSubmit,formState:{errors,isSubmitting}}=useForm({resolver:zodResolver(isDonor?registerDonorSchema:registerWelfareSchema),defaultValues:{area:'Clifton',donorType:'Individual',capacityPerDay:100}});
 async function onSubmit(values){
  setError('');
  try{const d=await api('/api/auth/register',{method:'POST',body:JSON.stringify({...values,role})});
   setResult(d);toast(d.message);
  }catch(e){setError(e.message);}
 }
 if(result)return <div className="card p-7 sm:p-9">
  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-mint text-brand-dark"><MailCheck size={28}/></span>
  <h1 className="mt-5 font-display text-3xl font-extrabold text-ink">Account created</h1>
  <p className="mt-2 text-sm leading-relaxed text-muted">{isDonor?'You can start listing surplus food right away. Please also verify your email.':'Your organization is now pending admin verification. You can browse food immediately; requesting unlocks after approval.'}</p>
  {result.emailDelivery&&<p className="mt-4 rounded-2xl bg-paper px-4 py-3 text-sm text-muted">{result.emailDelivery}</p>}
  {result.devVerificationLink&&<Link href={result.devVerificationLink} className="btn-soft mt-4 w-full">Verify my email (development link)</Link>}
  <button className="btn-primary mt-3 w-full !py-3.5" onClick={()=>{router.push(isDonor?'/donor':'/welfare');router.refresh();}}>Go to my dashboard</button>
 </div>;
 const F=({id,label,error,children})=><div><label className="label" htmlFor={id}>{label}</label>{children}{error&&<p className="err">{error.message}</p>}</div>;
 return <div className="card p-7 sm:p-9">
  <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink">{isDonor?'Create a donor account':'Register your organization'}</h1>
  <p className="mt-2 text-sm text-muted">{isDonor?'Share surplus food with verified welfare organizations across Karachi.':'An admin will verify your organization before you can request food.'}</p>
  {error&&<p className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-danger" role="alert">{error}</p>}
  <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
   {!isDonor&&<F id="organizationName" label="Organization name" error={errors.organizationName}><input id="organizationName" className="field" placeholder="e.g. Hope Welfare Trust" {...register('organizationName')}/></F>}
   <div className="grid gap-4 sm:grid-cols-2">
    <F id="name" label={isDonor?'Your name':'Contact person name'} error={errors.name}><input id="name" className="field" placeholder="Full name" {...register('name')}/></F>
    <F id="phone" label="Phone (WhatsApp)" error={errors.phone}><input id="phone" className="field" placeholder="+92 3xx xxxxxxx" {...register('phone')}/></F>
   </div>
   <F id="email" label="Email" error={errors.email}><input id="email" type="email" autoComplete="email" className="field" placeholder="you@example.com" {...register('email')}/></F>
   <div><label className="label" htmlFor="password">Password</label>
    <div className="relative"><input id="password" type={show?'text':'password'} autoComplete="new-password" className="field pr-11" placeholder="At least 8 characters" {...register('password')}/>
    <button type="button" onClick={()=>setShow(!show)} aria-label={show?'Hide password':'Show password'} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-muted hover:text-ink">{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></div>
    {errors.password&&<p className="err">{errors.password.message}</p>}</div>
   <div className="grid gap-4 sm:grid-cols-2">
    <F id="area" label="Karachi area" error={errors.area}><select id="area" className="field" {...register('area')}>{AREAS.map(a=><option key={a}>{a}</option>)}</select></F>
    {isDonor
     ?<F id="donorType" label="Donor type" error={errors.donorType}><select id="donorType" className="field" {...register('donorType')}>{['Individual','Restaurant','Hotel','Bakery','Caterer','Grocery','Other'].map(t=><option key={t}>{t}</option>)}</select></F>
     :<F id="capacityPerDay" label="Capacity (servings/day)" error={errors.capacityPerDay}><input id="capacityPerDay" type="number" min="1" className="field" {...register('capacityPerDay')}/></F>}
   </div>
   {isDonor
    ?<F id="businessName" label="Business name (optional)" error={errors.businessName}><input id="businessName" className="field" placeholder="Restaurant / bakery / kitchen name" {...register('businessName')}/></F>
    :<>
     <div className="grid gap-4 sm:grid-cols-2">
      <F id="registrationNumber" label="Registration number" error={errors.registrationNumber}><input id="registrationNumber" className="field" placeholder="NGO / trust registration" {...register('registrationNumber')}/></F>
      <F id="contactPerson" label="Contact person" error={errors.contactPerson}><input id="contactPerson" className="field" placeholder="Name for coordination" {...register('contactPerson')}/></F>
     </div>
     <F id="address" label="Organization address" error={errors.address}><input id="address" className="field" placeholder="Street, area, Karachi" {...register('address')}/></F>
     <F id="description" label="About your organization" error={errors.description}><textarea id="description" rows={3} className="field" placeholder="Who do you serve, and how do you distribute food?" {...register('description')}/></F>
     <F id="documentNote" label="Verification documents note" error={errors.documentNote}><input id="documentNote" className="field" placeholder="e.g. Registration certificate available on request" {...register('documentNote')}/></F>
    </>}
   <button className="btn-primary w-full !py-3.5 !text-base" disabled={isSubmitting}>{isSubmitting?<Spinner size={18}/>:<UserPlus size={18}/>}Create account</button>
  </form>
  <p className="mt-6 text-center text-sm text-muted">Already registered? <Link href="/login" className="font-bold text-brand-dark hover:underline">Sign in</Link></p>
 </div>;
}
