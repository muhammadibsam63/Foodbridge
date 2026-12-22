'use client';
import {useState} from 'react';
import Link from 'next/link';
import {Mail,MapPin,Clock,Send,CircleHelp} from 'lucide-react';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {contactSchema} from '@/lib/validation.js';
import PageHero from '@/components/public/PageHero.jsx';
import {api,useToast,Spinner} from '@/components/ui/index.jsx';
export default function ContactPage(){
 const toast=useToast();const [done,setDone]=useState(false);
 const {register,handleSubmit,formState:{errors,isSubmitting},reset}=useForm({resolver:zodResolver(contactSchema)});
 async function onSubmit(values){
  try{const d=await api('/api/contact',{method:'POST',body:JSON.stringify(values)});toast(d.message);setDone(true);reset();}
  catch(e){toast(e.message,'error');}
 }
 return <><PageHero eyebrow="Contact" title="Talk to the FoodBridge team" subtitle="Questions about donating, verification, pickups or partnerships — send a message and we will get back to you."/>
 <section className="mx-auto grid max-w-7xl items-start gap-8 px-4 pb-20 sm:px-6 lg:grid-cols-5 lg:px-8">
  <div className="space-y-4 lg:col-span-2">
   {[[Mail,'Email support','support@foodbridge.local'],[MapPin,'Based in','Karachi, Sindh, Pakistan'],[Clock,'Support hours','Monday–Saturday, 9am–7pm PKT']].map(([Icon,t,s])=>(
    <div key={t} className="card flex gap-4 p-5"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-mint text-brand-dark"><Icon size={20}/></span>
     <span><span className="block font-bold text-ink">{t}</span><span className="text-sm text-muted">{s}</span></span></div>))}
   <div className="card p-5"><h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink"><CircleHelp size={20} className="text-brand"/>Quick answers</h2>
    <ul className="mt-3 space-y-2.5 text-sm font-medium">
     <li><Link className="text-brand-dark underline-offset-2 hover:underline" href="/how-it-works">How does FoodBridge work?</Link></li>
     <li><Link className="text-brand-dark underline-offset-2 hover:underline" href="/available-food">What food is available now?</Link></li>
     <li><Link className="text-brand-dark underline-offset-2 hover:underline" href="/register/welfare">How do organizations register?</Link></li>
     <li><Link className="text-brand-dark underline-offset-2 hover:underline" href="/impact">See our impact numbers</Link></li>
    </ul><p className="mt-3 text-sm text-muted">You can also use the “Ask AI” assistant on any page.</p></div>
  </div>
  <div className="card p-6 sm:p-8 lg:col-span-3">
   <h2 className="font-display text-2xl font-extrabold text-ink">Send a message</h2>
   {done&&<p className="mt-4 rounded-2xl bg-brand-mint px-4 py-3 text-sm font-semibold text-brand-dark">Message received and saved. Thank you — we will reply to your email.</p>}
   <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
    <div className="grid gap-4 sm:grid-cols-2">
     <div><label className="label" htmlFor="name">Your name</label><input id="name" className="field" placeholder="Full name" {...register('name')}/>{errors.name&&<p className="err">{errors.name.message}</p>}</div>
     <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" className="field" placeholder="you@example.com" {...register('email')}/>{errors.email&&<p className="err">{errors.email.message}</p>}</div>
    </div>
    <div><label className="label" htmlFor="subject">Subject</label><input id="subject" className="field" placeholder="What is this about?" {...register('subject')}/>{errors.subject&&<p className="err">{errors.subject.message}</p>}</div>
    <div><label className="label" htmlFor="message">Message</label><textarea id="message" rows={6} className="field" placeholder="How can we help?" {...register('message')}/>{errors.message&&<p className="err">{errors.message.message}</p>}</div>
    <button className="btn-primary !px-6 !py-3" disabled={isSubmitting}>{isSubmitting?<Spinner size={17}/>:<Send size={17}/>}Send message</button>
   </form>
  </div>
 </section></>;
}
