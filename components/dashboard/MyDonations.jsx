'use client';
import {useEffect,useState,useCallback} from 'react';
import Link from 'next/link';
import {useSearchParams} from 'next/navigation';
import {Search,Plus,Package,PenLine,Ban,Rocket} from 'lucide-react';
import {api,PageHeader,EmptyState,SkeletonCards,Pagination,useToast,ConfirmDialog,Badge} from '@/components/ui/index.jsx';
import DonationCard from '@/components/public/DonationCard.jsx';
import {DONATION_STATUSES} from '@/lib/constants.js';
export default function MyDonations(){
 const params=useSearchParams();const toast=useToast();
 const [q,setQ]=useState(params.get('q')||'');const [status,setStatus]=useState('');const [page,setPage]=useState(1);
 const [data,setData]=useState(null);const [error,setError]=useState('');const [confirm,setConfirm]=useState(null);const [busy,setBusy]=useState(false);
 const load=useCallback(async()=>{
  const sp=new URLSearchParams({mine:'1',page:String(page),limit:'9'});
  if(q)sp.set('q',q);if(status)sp.set('status',status);
  try{setData(await api('/api/donations?'+sp));}catch(e){setError(e.message);}
 },[q,status,page]);
 useEffect(()=>{const t=setTimeout(load,250);return()=>clearTimeout(t);},[load]);
 async function act(d,action){
  setBusy(true);
  try{const r=await api(`/api/donations/${d.id}`,{method:'PATCH',body:JSON.stringify({action})});toast(r.message);setConfirm(null);load();}
  catch(e){toast(e.message,'error');}
  setBusy(false);
 }
 return <div>
  <PageHeader breadcrumb="Donor Portal" title="My donations" subtitle="Search, filter, edit or cancel your listings."
   actions={<Link href="/donor/add" className="btn-primary"><Plus size={17}/>Add donation</Link>}/>
  <div className="card mb-6 grid gap-3 p-4 md:grid-cols-[1fr_220px]">
   <div className="relative"><Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"/>
    <input value={q} onChange={e=>{setQ(e.target.value);setPage(1);}} placeholder="Search your donations…" aria-label="Search your donations" className="field !pl-11"/></div>
   <select value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}} aria-label="Filter by status" className="field">
    <option value="">All statuses</option>{DONATION_STATUSES.map(s=><option key={s}>{s}</option>)}</select>
  </div>
  {error&&<p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-danger">{error}</p>}
  {!data&&!error?<SkeletonCards count={6}/>
  :!data.donations.length?<EmptyState icon={Package} title="No donations found" message="Try clearing the search, or add a new donation for Karachi families."
     action={<Link href="/donor/add" className="btn-primary"><Plus size={16}/>Add donation</Link>}/>
  :<><div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{data.donations.map(d=>
     <div key={d.id}><DonationCard donation={d} href={`/donor/donations/${d.id}`}/>
      <div className="mt-2 flex gap-2">
       {['Draft','Available','Requested'].includes(d.status)&&<Link href={`/donor/donations/${d.id}/edit`} className="btn-ghost flex-1 !py-2"><PenLine size={15}/>Edit</Link>}
       {d.status==='Draft'&&<button className="btn-soft flex-1 !py-2" onClick={()=>act(d,'publish')}><Rocket size={15}/>Publish</button>}
       {['Draft','Available','Requested'].includes(d.status)&&<button className="btn-ghost flex-1 !py-2 !text-danger" onClick={()=>setConfirm(d)}><Ban size={15}/>Cancel</button>}
      </div></div>)}
    </div><Pagination page={data.page} pages={data.pages} onPage={setPage}/></>}
  <ConfirmDialog open={!!confirm} onClose={()=>setConfirm(null)} loading={busy} danger
   title="Cancel this donation?" message={`“${confirm?.title}” will be removed from public listings and pending requests will be cancelled.`}
   confirmLabel="Cancel donation" onConfirm={()=>confirm&&act(confirm,'cancel')}/>
 </div>;
}
