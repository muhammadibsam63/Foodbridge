'use client';
import {useEffect,useState,useCallback} from 'react';
import Link from 'next/link';
import {useSearchParams} from 'next/navigation';
import {Search,Inbox,Ban,CircleCheck,Trash2,Eye} from 'lucide-react';
import {api,PageHeader,EmptyState,SkeletonList,Badge,useToast,ConfirmDialog,Pagination,Modal} from '@/components/ui/index.jsx';
import {fmtDate,fmtDay} from '@/lib/utils.js';
const CONFIG={
 donors:{title:'Donor Management',subtitle:'All registered donors. Suspend accounts only when justified — every action is logged.'},
 organizations:{title:'Welfare Organization Management',subtitle:'All registered welfare organizations and their verification status.'},
 verification:{title:'Organization Verification',subtitle:'Review organization applications. Approving unlocks food requesting; every decision is logged and the organization is notified.'},
 donations:{title:'Donation Management',subtitle:'Review all listings. Remove problematic listings with a confirmation — the donor is notified.'},
 requests:{title:'Request Management',subtitle:'Monitor donation requests across the platform.'},
 pickups:{title:'Pickup Management',subtitle:'Accepted, ready and completed pickups across the platform.'},
 logs:{title:'Activity Logs',subtitle:'Audit trail of important platform and admin actions.'},
};
export default function AdminList({type}){
 const params=useSearchParams();const toast=useToast();
 const [q,setQ]=useState(params.get('q')||'');const [status,setStatus]=useState('');const [page,setPage]=useState(1);
 const [data,setData]=useState(null);const [error,setError]=useState('');
 const [confirm,setConfirm]=useState(null);const [busy,setBusy]=useState(false);const [detail,setDetail]=useState(null);const [note,setNote]=useState('');
 const load=useCallback(async()=>{
  const sp=new URLSearchParams({type,page:String(page),limit:'15'});
  if(q)sp.set('q',q);if(status)sp.set('status',status);
  try{setData(await api('/api/admin?'+sp));}catch(e){setError(e.message);}
 },[type,q,status,page]);
 useEffect(()=>{const t=setTimeout(load,250);return()=>clearTimeout(t);},[load]);
 async function run(fn){
  setBusy(true);
  try{const d=await fn();toast(d.message||'Done.');setConfirm(null);setDetail(null);setNote('');load();}
  catch(e){toast(e.message,'error');}
  setBusy(false);
 }
 const cfg=CONFIG[type];
 const statusOptions=type==='organizations'?['pending','approved','rejected']:type==='donations'?['Available','Requested','Accepted','Ready for Pickup','Completed','Cancelled','Expired','Draft']:type==='requests'||type==='pickups'?['Pending','Accepted','Ready for Pickup','Completed','Rejected','Cancelled']:[];
 return <div>
  <PageHeader breadcrumb="Admin Command Center" title={cfg.title} subtitle={cfg.subtitle}/>
  <div className="card mb-5 grid gap-3 p-4 md:grid-cols-[1fr_220px]">
   <div className="relative"><Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"/>
    <input value={q} onChange={e=>{setQ(e.target.value);setPage(1);}} placeholder="Search…" aria-label="Search" className="field !pl-11"/></div>
   {statusOptions.length?<select value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}} aria-label="Filter by status" className="field">
    <option value="">All statuses</option>{statusOptions.map(s=><option key={s} value={s}>{s}</option>)}</select>:<span/>}
  </div>
  {error&&<p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-danger">{error}</p>}
  {!data&&!error?<SkeletonList/>
  :!data.items.length?<EmptyState icon={Inbox} title="Nothing found" message={type==='verification'?'No organizations are waiting for verification. Well done.':'Try a different search or filter.'}/>
  :<><div className="table-wrap"><div className="overflow-x-auto"><table className="fb min-w-[760px]">
    <thead><tr>{head(type).map(h=><th key={h}>{h}</th>)}<th>Actions</th></tr></thead>
    <tbody>{data.items.map(item=><tr key={item.id}>
      {cells(type,item)}
      <td><div className="flex flex-wrap gap-1.5">{actions(type,item,{setConfirm,setDetail})}</div></td>
     </tr>)}</tbody></table></div></div>
    <Pagination page={data.page} pages={data.pages} onPage={setPage}/></>}
  <ConfirmDialog open={!!confirm} onClose={()=>setConfirm(null)} loading={busy}
   title={confirm?.title||'Confirm'} message={confirm?.message||''} confirmLabel={confirm?.label||'Confirm'} danger={confirm?.danger}
   onConfirm={()=>confirm&&run(confirm.fn)}/>
  <Modal open={!!detail} onClose={()=>setDetail(null)} title={detail?.organizationName||'Organization details'}>
   {detail&&<div className="space-y-3 text-sm">
    {[['Contact',detail.contactPerson||detail.user?.name],['Email',detail.user?.email],['Phone',detail.user?.phone],['Area',detail.area],['Address',detail.address],
      ['Registration',detail.registrationNumber||'Not provided'],['Capacity',`${detail.capacityPerDay} servings/day`],
      ['About',detail.description||'—'],['Documents note',detail.documentNote||'—'],['Registered',fmtDate(detail.createdAt)]].map(([k,v])=>
     <p key={k} className="flex gap-3"><span className="w-32 shrink-0 font-bold text-ink">{k}</span><span className="text-muted">{v||'—'}</span></p>)}
    <p className="flex items-center gap-3"><span className="w-32 shrink-0 font-bold text-ink">Status</span><Badge status={detail.verificationStatus}>{detail.verificationStatus}</Badge></p>
    {type==='verification'&&<><input value={note} onChange={e=>setNote(e.target.value)} placeholder="Optional note for the organization…" className="field" aria-label="Decision note"/>
     <div className="flex gap-2 pt-1">
      <button className="btn-primary flex-1" disabled={busy} onClick={()=>run(()=>api('/api/admin',{method:'PATCH',body:JSON.stringify({action:'approveOrg',id:detail.id,note})}))}><CircleCheck size={16}/>Approve organization</button>
      <button className="btn bg-danger text-white hover:bg-red-700" disabled={busy} onClick={()=>setConfirm({title:'Reject this organization?',message:`${detail.organizationName} will be notified and can update their profile and re-apply.`,label:'Reject',danger:true,fn:()=>api('/api/admin',{method:'PATCH',body:JSON.stringify({action:'rejectOrg',id:detail.id,note})})})}>Reject</button>
     </div></>}
   </div>}
  </Modal>
 </div>;
}
function head(type){
 return{donors:['Donor','Contact','Area','Donations','Status','Joined'],
  organizations:['Organization','Area','Capacity','Verification','Registered'],
  verification:['Organization','Area','Capacity','Registration','Submitted'],
  donations:['Donation','Category','Quantity','Area','Status','Created'],
  requests:['Donation','Organization','Quantity','Status','Created'],
  pickups:['Donation','Organization','Quantity','Status','Completed'],
  logs:['Action','Actor','Details','When']}[type]||[];
}
function cells(type,i){
 const td=(c,key)=><td key={key}>{c}</td>;
 if(type==='donors')return[
  td(<span><strong className="text-ink">{i.name}</strong><span className="block text-[13px] text-muted">{i.email}</span></span>,'a'),
  td(i.phone||'—','b'),td(i.area||'—','c'),td(<strong className="tabular-nums">{i.donations}</strong>,'d'),
  td(<Badge status={i.status==='active'?'Active':'Suspended'}>{i.status}</Badge>,'e'),td(fmtDay(i.createdAt),'f')];
 if(type==='organizations'||type==='verification')return[
  td(<span><strong className="text-ink">{i.organizationName}</strong><span className="block text-[13px] text-muted">{i.user?.email}</span></span>,'a'),
  td(i.area,'b'),td(`${i.capacityPerDay}/day`,'c'),
  type==='organizations'?td(<Badge status={i.verificationStatus}>{i.verificationStatus}</Badge>,'d'):td(i.registrationNumber||'—','d'),
  td(fmtDay(i.createdAt),'e')];
 if(type==='donations')return[
  td(<span><strong className="text-ink">{i.title}</strong>{i.isSample&&<span className="ml-2 chip bg-paper text-muted ring-line">Sample</span>}<span className="block text-[13px] text-muted">{i.donor?.name} · {i.donorEmail}</span></span>,'a'),
  td(i.category,'b'),td(`${i.quantity} ${i.unit}`,'c'),td(i.area,'d'),
  td(<Badge status={i.status}>{i.status}</Badge>,'e'),td(fmtDay(i.createdAt),'f')];
 if(type==='requests'||type==='pickups')return[
  td(<strong className="text-ink">{i.donation?.title||'—'}</strong>,'a'),
  td(i.organization?.organizationName||'—','b'),td(`${i.quantity} ${i.unit}`,'c'),
  td(<Badge status={i.status}>{i.status}</Badge>,'d'),
  td(fmtDate(type==='pickups'?(i.completedAt||i.createdAt):i.createdAt),'e')];
 if(type==='logs')return[
  td(<strong className="text-ink">{i.action}</strong>,'a'),td(i.actorName,'b'),
  td(<span className="text-muted">{i.details||i.entity}</span>,'c'),td(fmtDate(i.createdAt),'d')];
 return[];
}
function actions(type,i,{setConfirm,setDetail}){
 const btn='btn-ghost !px-3 !py-1.5 !text-[13px]';
 if(type==='donors')return i.status==='active'
  ?<button className={`${btn} !text-danger`} onClick={()=>setConfirm({title:'Suspend this donor?',message:`${i.name} will no longer be able to sign in. This is logged.`,label:'Suspend account',danger:true,fn:()=>api('/api/admin',{method:'PATCH',body:JSON.stringify({action:'suspendUser',id:i.id})})})}><Ban size={14}/>Suspend</button>
  :<button className={btn} onClick={()=>setConfirm({title:'Reactivate this donor?',message:`${i.name} will be able to sign in again.`,label:'Reactivate',fn:()=>api('/api/admin',{method:'PATCH',body:JSON.stringify({action:'activateUser',id:i.id})})})}><CircleCheck size={14}/>Reactivate</button>;
 if(type==='organizations'||type==='verification')return <>
  <button className={btn} onClick={()=>setDetail(i)}><Eye size={14}/>Review</button>
  {type==='verification'&&<button className="btn-primary !px-3 !py-1.5 !text-[13px]" onClick={()=>setConfirm({title:'Approve this organization?',message:`${i.organizationName} will be able to request food immediately and will be notified.`,label:'Approve',fn:()=>api('/api/admin',{method:'PATCH',body:JSON.stringify({action:'approveOrg',id:i.id})})})}><CircleCheck size={14}/>Approve</button>}
 </>;
 if(type==='donations')return <>
  <Link href={`/available-food/${i.id}`} className={btn}><Eye size={14}/>View</Link>
  {!['Completed','Cancelled','Rejected'].includes(i.status)&&
   <button className={`${btn} !text-danger`} onClick={()=>setConfirm({title:'Remove this listing?',message:`“${i.title}” will be removed and the donor notified. This is logged.`,label:'Remove listing',danger:true,fn:()=>api(`/api/donations/${i.id}`,{method:'DELETE'})})}><Trash2 size={14}/>Remove</button>}
 </>;
 if(type==='requests'||type==='pickups')return i.donation?.id
  ?<Link href={`/available-food/${i.donation.id}`} className={btn}><Eye size={14}/>Donation</Link>:<span className="text-muted">—</span>;
 return <span className="text-muted">—</span>;
}
