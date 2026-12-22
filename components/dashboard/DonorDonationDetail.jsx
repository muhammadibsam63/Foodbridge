'use client';
import {useEffect,useState,useCallback} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {ArrowLeft,MapPin,Clock,Package,Thermometer,CalendarClock,PenLine,Sparkles,Building2,Check,X,PackageCheck} from 'lucide-react';
import {api,Badge,useToast,ConfirmDialog,EmptyState,Spinner} from '@/components/ui/index.jsx';
import {fmtDate} from '@/lib/utils.js';
import {CATEGORY_IMAGES} from '@/lib/constants.js';
export default function DonorDonationDetail({id}){
 const toast=useToast();
 const [data,setData]=useState(null);const [error,setError]=useState('');
 const [matching,setMatching]=useState(null);const [matchBusy,setMatchBusy]=useState(false);
 const [confirm,setConfirm]=useState(null);const [busy,setBusy]=useState(false);
 const load=useCallback(async()=>{
  try{setData(await api(`/api/donations/${id}`));}catch(e){setError(e.message);}
 },[id]);
 useEffect(()=>{load();},[load]);
 if(error)return <EmptyState title="Donation not found" message={error} action={<Link href="/donor/donations" className="btn-primary">Back to my donations</Link>}/>;
 if(!data)return <div className="grid gap-6 lg:grid-cols-2"><div className="skeleton aspect-[4/3]"/><div className="skeleton h-96"/></div>;
 const d=data.donation;
 async function loadMatching(){
  setMatchBusy(true);
  try{setMatching(await api(`/api/ai/matching?donationId=${id}`));}
  catch(e){toast(e.message,'error');}
  setMatchBusy(false);
 }
 async function actRequest(r,action){
  setBusy(true);
  try{const res=await api(`/api/requests/${r.id}`,{method:'PATCH',body:JSON.stringify({action})});
   toast(res.message);setConfirm(null);load();
  }catch(e){toast(e.message,'error');}
  setBusy(false);
 }
 async function actDonation(action){
  setBusy(true);
  try{const res=await api(`/api/donations/${id}`,{method:'PATCH',body:JSON.stringify({action})});
   toast(res.message);load();
  }catch(e){toast(e.message,'error');}
  setBusy(false);
 }
 const rows=[[MapPin,'Area',`${d.area}, Karachi`],[Package,'Quantity',`${d.quantity} ${d.unit} · ${d.reservedQuantity} reserved · ${d.remainingQuantity} remaining`],
  [CalendarClock,'Prepared',fmtDate(d.preparedAt)],[Clock,'Pickup window',`${fmtDate(d.pickupFrom)} → ${fmtDate(d.pickupUntil)}`],
  [Clock,'Expiry',d.expiryAt?fmtDate(d.expiryAt):'Not supplied'],[Thermometer,'Storage',d.storageConditions||'Not specified'],
  [MapPin,'Exact address (private)',d.pickupAddress||'—']];
 return <div>
  <Link href="/donor/donations" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-brand-dark hover:text-brand"><ArrowLeft size={16}/>Back to my donations</Link>
  <div className="grid items-start gap-8 lg:grid-cols-2">
   <div>
    <div className="relative aspect-[4/3] overflow-hidden rounded-[28px] bg-brand-mint shadow-card">
     <Image src={d.imageUrl||CATEGORY_IMAGES[d.category]} alt={d.title} fill sizes="(max-width:1024px) 100vw, 600px" className="object-cover"/>
     <div className="absolute left-4 top-4"><Badge status={d.status}>{d.status}</Badge></div></div>
    <div className="card mt-5 p-6">
     <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink"><Sparkles size={19} className="text-brand"/>Smart matching</h2>
      <button className="btn-soft !py-2" onClick={loadMatching} disabled={matchBusy}>{matchBusy?<Spinner size={15}/>:<Sparkles size={15}/>}Find best organizations</button></div>
     <p className="mt-1.5 text-sm text-muted">Verified organizations ranked by distance, category fit and capacity — from real records.</p>
     {matching&&<div className="mt-4 space-y-3">
      {matching.explanation&&<p className="rounded-2xl bg-brand-soft px-4 py-3 text-sm leading-relaxed text-ink">{matching.explanation}</p>}
      <p className="text-xs text-muted">{matching.note}</p>
      {matching.matches.length?matching.matches.map(m=>
       <div key={m.organization.id} className="flex gap-3 rounded-2xl bg-paper px-4 py-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-mint text-brand-dark"><Building2 size={18}/></span>
        <span className="min-w-0 flex-1"><span className="flex flex-wrap justify-between gap-2">
          <strong className="text-sm text-ink">{m.organization.organizationName}</strong>
          <span className="text-xs font-bold text-brand-dark">Score {m.score}{m.distanceKm!==null?` · ${m.distanceKm} km`:''}</span></span>
         <span className="text-[13px] text-muted">{m.organization.area} · capacity {m.organization.capacityPerDay}/day</span>
         <span className="block text-[13px] text-muted">{m.reasons.join(' · ')}</span></span></div>)
      :<p className="text-sm text-muted">No verified organizations yet. Admins verify organizations before they appear here.</p>}
     </div>}
    </div>
   </div>
   <div>
    <p className="text-sm font-bold uppercase tracking-widest text-brand">{d.category}</p>
    <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink">{d.title}</h1>
    <p className="mt-3 leading-relaxed text-muted">{d.description}</p>
    <div className="card mt-6 divide-y divide-line">
     {rows.map(([Icon,label,value])=><div key={label} className="flex gap-3.5 px-5 py-3.5">
      <Icon size={19} className="mt-0.5 shrink-0 text-brand"/>
      <span><span className="block text-xs font-bold uppercase tracking-wider text-muted">{label}</span>
      <span className="text-sm font-medium text-ink">{value}</span></span></div>)}
    </div>
    <div className="mt-4 flex flex-wrap gap-2">
     {['Draft','Available','Requested'].includes(d.status)&&<Link href={`/donor/donations/${id}/edit`} className="btn-ghost"><PenLine size={16}/>Edit donation</Link>}
     {d.status==='Accepted'&&<button className="btn-primary" onClick={()=>actDonation('ready')} disabled={busy}><PackageCheck size={16}/>Mark ready for pickup</button>}
     {d.status==='Draft'&&<button className="btn-primary" onClick={()=>actDonation('publish')} disabled={busy}>Publish</button>}
    </div>
    <h2 className="mb-3 mt-8 font-display text-xl font-extrabold text-ink">Requests for this donation</h2>
    {data.requests?.length?<div className="space-y-3">{data.requests.map(r=>
     <div key={r.id} className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
       <span><strong className="text-ink">{r.organization?.organizationName}</strong>
        <span className="block text-sm text-muted">{r.organization?.area} · {r.quantity} {r.unit} · {fmtDate(r.createdAt)}</span></span>
       <Badge status={r.status}>{r.status}</Badge></div>
      {r.collectionDetails&&<p className="mt-2 text-sm text-muted">“{r.collectionDetails}”</p>}
      {r.status==='Pending'&&<div className="mt-4 flex gap-2">
       <button className="btn-primary" onClick={()=>setConfirm({r,action:'accept'})}><Check size={16}/>Accept</button>
       <button className="btn-ghost !text-danger" onClick={()=>setConfirm({r,action:'reject'})}><X size={16}/>Reject</button></div>}
      {r.status==='Accepted'&&<button className="btn-primary mt-4" onClick={()=>actRequest(r,'ready')} disabled={busy}><PackageCheck size={16}/>Mark ready</button>}
     </div>)}</div>
    :<p className="card px-5 py-6 text-sm text-muted">No requests yet. Verified organizations will appear here when they request this food.</p>}
    {d.history?.length>0&&<><h2 className="mb-3 mt-8 font-display text-lg font-bold text-ink">Audit trail</h2>
     <ol className="space-y-2">{[...d.history].reverse().map((h,i)=>
      <li key={i} className="flex flex-wrap items-center gap-2.5 text-sm">
       <Badge status={h.status}>{h.status}</Badge><span className="text-muted">{fmtDate(h.at)}{h.note?` · ${h.note}`:''}</span></li>)}</ol></>}
   </div>
  </div>
  <ConfirmDialog open={!!confirm} onClose={()=>setConfirm(null)} loading={busy}
   title={confirm?.action==='accept'?'Accept this request?':'Reject this request?'}
   message={confirm?.action==='accept'?`Accepting reserves ${confirm.r.quantity} ${confirm.r.unit} and sends a one-time pickup code plus your exact address to ${confirm.r.organization?.organizationName}.`:'The organization will be notified of your decision.'}
   confirmLabel={confirm?.action==='accept'?'Accept request':'Reject request'} danger={confirm?.action!=='accept'}
   onConfirm={()=>confirm&&actRequest(confirm.r,confirm.action)}/>
 </div>;
}
