'use client';
import {useEffect,useState} from 'react';
import {useRouter} from 'next/navigation';
import Image from 'next/image';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {Sparkles,ShieldAlert,Upload,Save,Send} from 'lucide-react';
import {donationSchema} from '@/lib/validation.js';
import {AREAS,CATEGORIES,UNITS,CATEGORY_IMAGES} from '@/lib/constants.js';
import {api,useToast,Spinner,PageHeader} from '@/components/ui/index.jsx';
function toLocalInput(d){if(!d)return'';const x=new Date(d);x.setMinutes(x.getMinutes()-x.getTimezoneOffset());return x.toISOString().slice(0,16);}
export default function DonationForm({existing=null}){
 const router=useRouter();const toast=useToast();
 const [aiBusy,setAiBusy]=useState('');const [aiNote,setAiNote]=useState('');const [safety,setSafety]=useState(null);
 const [uploading,setUploading]=useState(false);const [preview,setPreview]=useState(existing?.imageUrl||'');
 const now=new Date();const plus=(h)=>{const d=new Date(now.getTime()+h*3600*1000);return toLocalInput(d);};
 const {register,handleSubmit,getValues,setValue,watch,formState:{errors,isSubmitting}}=useForm({
  resolver:zodResolver(donationSchema),
  defaultValues:existing?{
   title:existing.title,category:existing.category,description:existing.description,quantity:existing.quantity,unit:existing.unit,
   preparedAt:toLocalInput(existing.preparedAt),pickupFrom:toLocalInput(existing.pickupFrom),pickupUntil:toLocalInput(existing.pickupUntil),
   expiryAt:toLocalInput(existing.expiryAt),storageConditions:existing.storageConditions||'',imageUrl:existing.imageUrl||'',
   area:existing.area,pickupAddress:existing.pickupAddress||'',specialInstructions:existing.specialInstructions||'',
   status:existing.status==='Draft'?'Draft':'Available',
  }:{category:'Cooked Meals',unit:'servings',area:'Clifton',preparedAt:plus(-1),pickupFrom:plus(1),pickupUntil:plus(7),expiryAt:plus(10),status:'Available',imageUrl:''}});
 const category=watch('category');
 useEffect(()=>{if(!preview)setPreview(CATEGORY_IMAGES[category]);},[category]); // eslint-disable-line
 async function generateDescription(){
  const v=getValues();
  if(!v.title||!v.quantity){toast('Add a title and quantity first, then generate a description.','error');return;}
  setAiBusy('describe');
  try{const d=await api('/api/ai/describe',{method:'POST',body:JSON.stringify({title:v.title,category:v.category,quantity:Number(v.quantity),unit:v.unit,storageConditions:v.storageConditions||'',notes:v.specialInstructions||''})});
   setValue('description',d.description,{shouldValidate:true});setAiNote(d.modeLabel+'. Review and edit it before publishing.');
   toast('Description generated — please review it.');
  }catch(e){toast(e.message,'error');}
  setAiBusy('');
 }
 async function checkSafety(){
  const v=getValues();setAiBusy('safety');
  try{const d=await api('/api/ai/safety',{method:'POST',body:JSON.stringify({category:v.category,preparedAt:v.preparedAt||'',storageConditions:v.storageConditions||'',expiryAt:v.expiryAt||''})});
   setSafety(d);
  }catch(e){toast(e.message,'error');}
  setAiBusy('');
 }
 async function onUpload(e){
  const file=e.target.files?.[0];if(!file)return;
  setUploading(true);
  try{const form=new FormData();form.append('file',file);
   const res=await fetch('/api/upload',{method:'POST',body:form});
   const d=await res.json();if(!res.ok)throw new Error(d.error||'Upload failed.');
   setValue('imageUrl',d.url);setPreview(d.url);toast(d.note||'Image uploaded.');
  }catch(err){toast(err.message,'error');}
  setUploading(false);
 }
 async function submit(values,status){
  const payload={...values,status,expiryAt:values.expiryAt||null};
  try{
   const d=existing
    ?await api(`/api/donations/${existing.id}`,{method:'PATCH',body:JSON.stringify(payload)})
    :await api('/api/donations',{method:'POST',body:JSON.stringify(payload)});
   toast(d.message);router.push('/donor/donations');router.refresh();
  }catch(e){toast(e.message,'error');}
 }
 const F=({id,label,error,children,hint})=><div><label className="label" htmlFor={id}>{label}</label>{children}
  {hint&&<p className="mt-1 text-xs text-muted">{hint}</p>}{error&&<p className="err">{error.message}</p>}</div>;
 return <div>
  <PageHeader breadcrumb="Donor Portal" title={existing?'Edit donation':'Add food donation'}
   subtitle="Honest details help organizations collect safely and quickly. Exact address stays private until you accept a request."/>
  <form onSubmit={handleSubmit(v=>submit(v,'Available'))} className="space-y-5" noValidate>
   <section className="card p-6">
    <h2 className="font-display text-lg font-bold text-ink">Food details</h2>
    <div className="mt-5 grid gap-4 sm:grid-cols-2">
     <F id="title" label="Food title" error={errors.title}><input id="title" className="field" placeholder="e.g. Chicken Biryani — 80 servings" {...register('title')}/></F>
     <F id="category" label="Category" error={errors.category}><select id="category" className="field" {...register('category')}>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></F>
     <F id="quantity" label="Quantity" error={errors.quantity}><input id="quantity" type="number" min="0.1" step="any" className="field" placeholder="80" {...register('quantity')}/></F>
     <F id="unit" label="Quantity unit" error={errors.unit}><select id="unit" className="field" {...register('unit')}>{UNITS.map(u=><option key={u}>{u}</option>)}</select></F>
    </div>
    <div className="mt-4">
     <div className="flex flex-wrap items-center justify-between gap-2">
      <label className="label" htmlFor="description">Description</label>
      <button type="button" onClick={generateDescription} disabled={aiBusy==='describe'} className="btn-soft !px-3 !py-1.5 !text-[13px]">
       {aiBusy==='describe'?<Spinner size={15}/>:<Sparkles size={15}/>}Generate with AI</button></div>
     <textarea id="description" rows={4} className="field" placeholder="What is the food, how is it packed, anything the collecting organization should know?" {...register('description')}/>
     {aiNote&&<p className="mt-1.5 text-xs font-medium text-brand-dark">{aiNote}</p>}
     {errors.description&&<p className="err">{errors.description.message}</p>}
    </div>
    <div className="mt-4 grid gap-4 sm:grid-cols-[220px_1fr]">
     <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-brand-mint">
      {preview&&<Image src={preview} alt="Donation preview" fill sizes="260px" className="object-cover"/>}</div>
     <div>
      <label className="label" htmlFor="image">Food image</label>
      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line bg-paper px-4 py-5 text-sm font-semibold text-muted transition hover:border-brand/50 hover:text-brand-dark">
       {uploading?<Spinner size={17}/>:<Upload size={17}/>}{uploading?'Uploading…':'Upload a photo (JPG/PNG/WebP, max 5 MB)'}
       <input id="image" type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" onChange={onUpload}/></label>
      <p className="mt-2 text-xs text-muted">No photo? A category photo is used automatically. Real photos build trust — please use a genuine photo of the food.</p>
      <input type="hidden" {...register('imageUrl')}/>
     </div>
    </div>
   </section>
   <section className="card p-6">
    <h2 className="font-display text-lg font-bold text-ink">Timing & storage</h2>
    <div className="mt-5 grid gap-4 sm:grid-cols-2">
     <F id="preparedAt" label="Preparation date & time" error={errors.preparedAt}><input id="preparedAt" type="datetime-local" className="field" {...register('preparedAt')}/></F>
     <F id="expiryAt" label="Expiry / safe-use deadline" error={errors.expiryAt}><input id="expiryAt" type="datetime-local" className="field" {...register('expiryAt')}/></F>
     <F id="pickupFrom" label="Pickup window starts" error={errors.pickupFrom}><input id="pickupFrom" type="datetime-local" className="field" {...register('pickupFrom')}/></F>
     <F id="pickupUntil" label="Pickup window ends" error={errors.pickupUntil}><input id="pickupUntil" type="datetime-local" className="field" {...register('pickupUntil')}/></F>
    </div>
    <div className="mt-4"><F id="storageConditions" label="Storage conditions" error={errors.storageConditions} hint="e.g. Refrigerated at 4°C in sealed food-grade boxes">
     <input id="storageConditions" className="field" placeholder="How has the food been stored?" {...register('storageConditions')}/></F></div>
    <div className="mt-5 rounded-2xl border border-line bg-paper p-4">
     <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="flex items-center gap-2 font-display font-bold text-ink"><ShieldAlert size={18} className="text-brand"/>AI food-safety guidance</p>
      <button type="button" onClick={checkSafety} disabled={aiBusy==='safety'} className="btn-soft !px-3 !py-1.5 !text-[13px]">
       {aiBusy==='safety'?<Spinner size={15}/>:<Sparkles size={15}/>}Check my listing</button></div>
     {safety?<div className="mt-3 space-y-2 text-sm">
       <p className="text-xs font-bold uppercase tracking-wider text-muted">{safety.modeLabel}</p>
       {safety.flags.length?safety.flags.map(f=><p key={f} className="rounded-xl bg-amber-50 px-3.5 py-2.5 font-medium text-amber-900 ring-1 ring-amber-200">{f}</p>)
        :<p className="rounded-xl bg-brand-mint px-3.5 py-2.5 font-medium text-brand-dark">No missing or concerning details detected. Still check the food carefully before listing.</p>}
       <p className="whitespace-pre-line leading-relaxed text-muted">{safety.guidance}</p>
       <p className="text-xs italic text-muted">{safety.disclaimer}</p></div>
      :<p className="mt-2 text-sm text-muted">Get educational guidance and flags for missing or concerning details. AI never certifies food as safe.</p>}
    </div>
   </section>
   <section className="card p-6">
    <h2 className="font-display text-lg font-bold text-ink">Pickup location</h2>
    <div className="mt-5 grid gap-4 sm:grid-cols-2">
     <F id="area" label="Karachi area (shown publicly)" error={errors.area}><select id="area" className="field" {...register('area')}>{AREAS.map(a=><option key={a}>{a}</option>)}</select></F>
     <F id="pickupAddress" label="Exact pickup address (private)" error={errors.pickupAddress} hint="Shared only with the organization you accept.">
      <input id="pickupAddress" className="field" placeholder="Street, block, landmark" {...register('pickupAddress')}/></F>
    </div>
    <div className="mt-4"><F id="specialInstructions" label="Special instructions (optional)" error={errors.specialInstructions}>
     <textarea id="specialInstructions" rows={2} className="field" placeholder="Gate, contact person, parking, loading help…" {...register('specialInstructions')}/></F></div>
   </section>
   <div className="flex flex-wrap justify-end gap-3 pb-4">
    <button type="button" className="btn-ghost !px-5 !py-3" disabled={isSubmitting} onClick={handleSubmit(v=>submit(v,'Draft'))}><Save size={17}/>Save as draft</button>
    <button type="submit" className="btn-primary !px-6 !py-3" disabled={isSubmitting}>{isSubmitting?<Spinner size={17}/>:<Send size={17}/>}{existing?'Save & publish':'Publish donation'}</button>
   </div>
  </form>
 </div>;
}
