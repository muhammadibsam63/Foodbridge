'use client';
import {useEffect,useState,useCallback} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {Inbox,Check,X,PackageCheck,MapPin,Clock,KeyRound} from 'lucide-react';
import {api,PageHeader,EmptyState,SkeletonList,Badge,useToast,ConfirmDialog,Spinner,Pagination} from '@/components/ui/index.jsx';
import {fmtDate} from '@/lib/utils.js';
import {CATEGORY_IMAGES} from '@/lib/constants.js';
const FILTERS=['','Pending','Accepted','Ready for Pickup','Completed','Rejected','Cancelled'];
export default function RequestsList({role,mode='all'}){
 const toast=useToast();
 const [items,setItems]=useState(null);const [filter,setFilter]=useState(mode==='accepted'?'Accepted':mode==='history'?'Completed':'');
 const [page,setPage]=useState(1);const [pages,setPages]=useState(1);const [error,setError]=useState('');
 const [confirm,setConfirm]=useState(null);const [busy,setBusy]=useState(false);const [note,setNote]=useState('');
 const load=useCallback(async()=>{
  try{const sp=new URLSearchParams({page:String(page),limit:'10'});if(filter)sp.set('status',filter);
   const d=await api('/api/requests?'+sp);setItems(d.requests);setPages(d.pages);
  }catch(e){setError(e.message);}
 },[filter,page]);
 useEffect(()=>{load();},[load]);
 async function act(request,action){
  setBusy(true);
  try{const d=await api(`/api/requests/${request.id}`,{method:'PATCH',body:JSON.stringify({action,note})});
   toast(d.message);setConfirm(null);setNote('');load();
  }catch(e){toast(e.message,'error');}
  setBusy(false);
 }
 const titles={
  donor:{all:['Incoming Requests','Review requests from verified welfare organizations. Accepting reserves the quantity and sends a one-time pickup code.'],pickups:['Pickup Status','Accepted pickups, ready-for-collection items and completed handovers.'],history:['Donation History','Completed donations and past requests.']},
  welfare:{all:['My Requests','Track every request you have sent to donors.'],accepted:['Accepted Donations','Approved requests with pickup details and your one-time code in notifications.'],pickups:['Pickup Management','Your pickup timeline — from acceptance to verified collection.'],history:['Distribution History','Completed pickups ready for your distribution records.']},
 };
 const [title,subtitle]=titles[role][mode]||titles[role].all;
 return <div>
  <PageHeader breadcrumb={role==='donor'?'Donor Portal':'Welfare Portal'} title={title} subtitle={subtitle}
   actions={role==='welfare'&&<Link href="/welfare/verify" className="btn-primary"><KeyRound size={17}/>Verify a pickup</Link>}/>
  <div className="mb-5 flex flex-wrap gap-2">
   {FILTERS.map(f=><button key={f||'all'} onClick={()=>{setFilter(f);setPage(1);}}
    className={filter===f?'btn-primary !px-3.5 !py-2':'btn-ghost !px-3.5 !py-2'}>{f||'All'}</button>)}
  </div>
  {error&&<p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-danger">{error}</p>}
  {!items&&!error?<SkeletonList/>
  :!items.length?<EmptyState icon={Inbox} title="Nothing here yet" message={role==='donor'?'When a verified organization requests your food, it will appear here.':'Browse available food and send your first request.'}
     action={role==='welfare'?<Link href="/welfare/browse" className="btn-primary">Browse available food</Link>:<Link href="/donor/add" className="btn-primary">Add a donation</Link>}/>
  :<div className="space-y-4">{items.map(r=>{
    const d=typeof r.donation==='object'?r.donation:{};
    return <article key={r.id} className="card overflow-hidden">
     <div className="flex flex-col gap-4 p-5 sm:flex-row">
      <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-2xl bg-brand-mint sm:w-40">
       <Image src={d.imageUrl||CATEGORY_IMAGES[d.category]||CATEGORY_IMAGES.Other} alt={d.title||'Donation'} fill sizes="200px" className="object-cover"/></div>
      <div className="min-w-0 flex-1">
       <div className="flex flex-wrap items-center gap-2"><Badge status={r.status}>{r.status}</Badge>
        <span className="text-xs text-muted">Requested {fmtDate(r.createdAt)}</span></div>
       <h3 className="mt-2 font-display text-lg font-bold text-ink">{d.title||'Donation'}</h3>
       <p className="mt-1 text-sm text-muted">
        {role==='donor'?<>From <strong className="text-ink">{r.organization?.organizationName}</strong> ({r.organization?.area})</>
                      :<>Donor: <strong className="text-ink">{r.donor?.name}</strong></>}
        {' · '}<strong className="text-ink">{r.quantity} {r.unit}</strong> requested</p>
       {r.collectionDetails&&<p className="mt-1.5 text-sm text-muted">“{r.collectionDetails}”</p>}
       <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
        <span className="flex items-center gap-1.5"><MapPin size={14} className="text-brand"/>{d.pickupAddress||`${d.area||''}, Karachi`}</span>
        {d.pickupUntil&&<span className="flex items-center gap-1.5"><Clock size={14} className="text-brand"/>Collect by {fmtDate(d.pickupUntil)}</span>}
        {r.completedAt&&<span className="flex items-center gap-1.5"><PackageCheck size={14} className="text-brand"/>Completed {fmtDate(r.completedAt)}</span>}
       </div>
       {r.decisionNote&&<p className="mt-2 text-sm text-muted">Donor note: {r.decisionNote}</p>}
       {/* timeline */}
       <div className="mt-4 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
        {['Pending','Accepted','Ready for Pickup','Completed'].map((s,i,arr)=>{
         const order=['Pending','Accepted','Ready for Pickup','Picked Up','Completed'];
         const done=order.indexOf(r.status)>=order.indexOf(s)||r.status==='Completed';
         return <span key={s} className="flex items-center gap-1.5">
          <span className={done?'rounded-full bg-brand px-2.5 py-1 text-white':'rounded-full bg-paper px-2.5 py-1 text-muted ring-1 ring-line'}>{s}</span>
          {i<arr.length-1&&<span className="h-px w-4 bg-line"/>}</span>;})}
       </div>
      </div>
      <div className="flex shrink-0 flex-row gap-2 sm:flex-col">
       {role==='donor'&&r.status==='Pending'&&<>
        <button className="btn-primary" onClick={()=>setConfirm({request:r,action:'accept'})}><Check size={16}/>Accept</button>
        <button className="btn-ghost !text-danger" onClick={()=>setConfirm({request:r,action:'reject'})}><X size={16}/>Reject</button></>}
       {role==='donor'&&r.status==='Accepted'&&<button className="btn-primary" onClick={()=>act(r,'ready')} disabled={busy}><PackageCheck size={16}/>Mark ready</button>}
       {role==='welfare'&&['Pending','Accepted'].includes(r.status)&&<button className="btn-ghost !text-danger" onClick={()=>setConfirm({request:r,action:'cancel'})}>Cancel request</button>}
       {role==='welfare'&&['Accepted','Ready for Pickup'].includes(r.status)&&<Link href="/welfare/verify" className="btn-primary"><KeyRound size={16}/>Verify pickup</Link>}
       {d.id&&<Link href={role==='donor'?`/donor/donations/${d.id}`:`/welfare/food/${d.id}`} className="btn-ghost">Details</Link>}
      </div>
     </div></article>;})}
    <Pagination page={page} pages={pages} onPage={setPage}/></div>}
  <ConfirmDialog open={!!confirm} onClose={()=>setConfirm(null)} loading={busy}
   title={confirm?.action==='accept'?'Accept this request?':confirm?.action==='reject'?'Reject this request?':'Cancel this request?'}
   message={confirm?.action==='accept'
    ?`Accepting reserves ${confirm.request.quantity} ${confirm.request.unit} and sends the organization a one-time pickup code plus your exact pickup address.`
    :confirm?.action==='reject'?'The organization will be notified. You can add an optional reason below.'
    :'The reserved quantity will be released back to the listing.'}
   confirmLabel={confirm?.action==='accept'?'Accept request':confirm?.action==='reject'?'Reject request':'Cancel request'}
   danger={confirm?.action!=='accept'}
   onConfirm={()=>confirm&&act(confirm.request,confirm.action)}/>
  {confirm?.action==='reject'&&<div className="fixed inset-x-0 bottom-24 z-[115] mx-auto w-[min(92vw,480px)]">
   <input value={note} onChange={e=>setNote(e.target.value)} placeholder="Optional reason for the organization…" className="field shadow-lift" aria-label="Rejection reason"/></div>}
 </div>;
}
