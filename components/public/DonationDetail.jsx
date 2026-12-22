'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {MapPin,Clock,Package,Thermometer,CalendarClock,ShieldAlert,ArrowLeft,HandHeart,Lock} from 'lucide-react';
import {api,Badge,useToast,Spinner,EmptyState} from '@/components/ui/index.jsx';
import {fmtDate} from '@/lib/utils.js';
import {CATEGORY_IMAGES} from '@/lib/constants.js';
export default function DonationDetail({id,backHref='/available-food',backLabel='Back to available food',requestMode=false}){
 const toast=useToast();
 const [data,setData]=useState(null);const [loading,setLoading]=useState(true);const [error,setError]=useState('');
 const [me,setMe]=useState(null);
 const [qty,setQty]=useState('');const [details,setDetails]=useState('');const [planned,setPlanned]=useState('');const [busy,setBusy]=useState(false);
 useEffect(()=>{(async()=>{
  try{const [d,m]=await Promise.all([api(`/api/donations/${id}`),fetch('/api/auth/me').then(r=>r.json())]);
   setData(d);setMe(m);setQty(d.donation.remainingQuantity||'');
  }catch(e){setError(e.message);}
  setLoading(false);
 })();},[id]);
 if(loading)return <div className="grid gap-6 lg:grid-cols-2"><div className="skeleton aspect-[4/3]"/><div className="space-y-3"><div className="skeleton h-8 w-2/3"/><div className="skeleton h-24"/><div className="skeleton h-40"/></div></div>;
 if(error||!data)return <EmptyState title="Donation not found" message={error||'This listing may have been removed.'} action={<Link href={backHref} className="btn-primary">{backLabel}</Link>}/>;
 const d=data.donation;
 const isWelfare=me?.user?.role==='welfare';
 const verified=me?.organization?.verificationStatus==='approved';
 async function submitRequest(e){
  e.preventDefault();setBusy(true);
  try{const r=await api(`/api/donations/${id}/requests`,{method:'POST',body:JSON.stringify({quantity:Number(qty),collectionDetails:details,plannedPickupAt:planned||null})});
   toast(r.message);setTimeout(()=>{window.location.href='/welfare/requests';},700);
  }catch(err){toast(err.message,'error');}
  setBusy(false);
 }
 const rows=[
  [MapPin,'Pickup area',`${d.area}, Karachi (approximate)`],
  [Package,'Quantity',`${d.quantity} ${d.unit} total · ${d.remainingQuantity} ${d.unit} still available`],
  [CalendarClock,'Prepared',fmtDate(d.preparedAt)],
  [Clock,'Pickup window',`${fmtDate(d.pickupFrom)} → ${fmtDate(d.pickupUntil)}`],
  [Clock,'Expiry / safe-use deadline',d.expiryAt?fmtDate(d.expiryAt):'Not supplied by donor'],
  [Thermometer,'Storage conditions',d.storageConditions||'Not specified — ask the donor'],
 ];
 return <div>
  <Link href={backHref} className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-brand-dark hover:text-brand"><ArrowLeft size={16}/>{backLabel}</Link>
  <div className="grid items-start gap-8 lg:grid-cols-2">
   <div className="relative aspect-[4/3] overflow-hidden rounded-[28px] bg-brand-mint shadow-card">
    <Image src={d.imageUrl||CATEGORY_IMAGES[d.category]} alt={d.title} fill sizes="(max-width:1024px) 100vw, 620px" className="object-cover"/>
    <div className="absolute left-4 top-4 flex gap-1.5"><Badge status={d.status}>{d.status}</Badge>{d.isSample&&<span className="chip bg-white/95 text-ink ring-line">Sample listing</span>}</div>
   </div>
   <div>
    <p className="text-sm font-bold uppercase tracking-widest text-brand">{d.category}</p>
    <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{d.title}</h1>
    <p className="mt-2 text-sm text-muted">Donated by <strong className="text-ink">{typeof d.donor==='object'?d.donor.name:'a FoodBridge donor'}</strong></p>
    <p className="mt-4 leading-relaxed text-muted">{d.description}</p>
    <div className="card mt-6 divide-y divide-line">
     {rows.map(([Icon,label,value])=><div key={label} className="flex gap-3.5 px-5 py-3.5">
      <Icon size={19} className="mt-0.5 shrink-0 text-brand"/>
      <span><span className="block text-xs font-bold uppercase tracking-wider text-muted">{label}</span><span className="text-sm font-medium text-ink">{value}</span></span></div>)}
     {data.canSeeAddress&&d.pickupAddress&&<div className="flex gap-3.5 bg-brand-soft/70 px-5 py-3.5">
      <MapPin size={19} className="mt-0.5 shrink-0 text-brand-dark"/>
      <span><span className="block text-xs font-bold uppercase tracking-wider text-brand-dark">Exact pickup address (private)</span>
      <span className="text-sm font-medium text-ink">{d.pickupAddress}</span>
      {d.specialInstructions&&<span className="block text-sm text-muted">{d.specialInstructions}</span>}</span></div>}
    </div>
    <div className="mt-4 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-900">
     <ShieldAlert size={19} className="mt-0.5 shrink-0"/>
     <p>This food is <strong>not certified safe</strong> by FoodBridge. Check preparation time, storage and condition on arrival. Do not distribute food that smells off or looks spoiled.</p></div>
    <div className="card mt-6 p-5">
     <h2 className="font-display text-lg font-bold text-ink">Request this donation</h2>
     {!me?.user?<><p className="mt-1.5 text-sm text-muted">Only admin-verified welfare organizations can request food.</p>
      <div className="mt-4 flex flex-wrap gap-2"><Link href="/register/welfare" className="btn-primary"><HandHeart size={17}/>Register your organization</Link>
      <Link href={`/login?next=${encodeURIComponent(backHref+'/'+id)}`} className="btn-ghost">Sign in</Link></div></>
     :!isWelfare?<p className="mt-1.5 flex gap-2 text-sm text-muted"><Lock size={16} className="mt-0.5 shrink-0"/>Requests are available to verified welfare organization accounts. Your account role is <strong className="text-ink">{me.user.role}</strong>.</p>
     :!verified?<p className="mt-1.5 flex gap-2 text-sm text-muted"><Lock size={16} className="mt-0.5 shrink-0"/>Your organization is <strong className="text-ink">{me.organization?.verificationStatus||'pending'}</strong> verification. Requesting unlocks after admin approval.</p>
     :d.remainingQuantity<=0?<p className="mt-1.5 text-sm text-muted">All of this donation has been reserved.</p>
     :<form onSubmit={submitRequest} className="mt-4 space-y-4">
       <div><label className="label" htmlFor="qty">Quantity needed ({d.unit}) — max {d.remainingQuantity}</label>
        <input id="qty" type="number" min="0.1" step="any" max={d.remainingQuantity} required value={qty} onChange={e=>setQty(e.target.value)} className="field"/></div>
       <div><label className="label" htmlFor="planned">Planned pickup time</label>
        <input id="planned" type="datetime-local" value={planned} onChange={e=>setPlanned(e.target.value)} className="field"/></div>
       <div><label className="label" htmlFor="details">Collection details</label>
        <textarea id="details" rows={3} value={details} onChange={e=>setDetails(e.target.value)} placeholder="Vehicle, volunteers, how you will transport and distribute…" className="field"/></div>
       <button className="btn-primary w-full !py-3" disabled={busy}>{busy&&<Spinner size={17}/>}Send request to donor</button>
       <p className="text-center text-xs text-muted">The donor reviews and approves each request. You will be notified of the decision.</p>
      </form>}
    </div>
   </div>
  </div>
 </div>;
}
