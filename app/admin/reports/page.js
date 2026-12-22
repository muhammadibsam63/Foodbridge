'use client';
import {useEffect,useState} from 'react';
import {Download,FileSpreadsheet,Mail} from 'lucide-react';
import {api,PageHeader,useToast} from '@/components/ui/index.jsx';
import {fmtDate} from '@/lib/utils.js';
const REPORTS=[
 ['donations','Donations report','Every listing with quantity, status, area and donor.'],
 ['requests','Requests & pickups report','Request outcomes and completion times.'],
 ['organizations','Organizations report','Welfare organizations with verification status.'],
 ['donors','Donors report','Registered donors and account status.'],
];
export default function ReportsPage(){
 const toast=useToast();const [messages,setMessages]=useState(null);
 useEffect(()=>{api('/api/admin?type=messages').then(d=>setMessages(d.items)).catch(()=>setMessages([]));},[]);
 return <div>
  <PageHeader breadcrumb="Admin Command Center" title="Reports" subtitle="Export live database records as CSV for audits, partners and presentations."/>
  <div className="grid gap-5 sm:grid-cols-2">
   {REPORTS.map(([type,title,sub])=><div key={type} className="card p-6">
    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-mint text-brand-dark"><FileSpreadsheet size={22}/></span>
    <h2 className="mt-4 font-display text-lg font-bold text-ink">{title}</h2>
    <p className="mt-1 text-sm text-muted">{sub}</p>
    <a href={`/api/admin/reports?type=${type}`} download onClick={()=>toast('Preparing your CSV download…','info')} className="btn-primary mt-5"><Download size={16}/>Download CSV</a>
   </div>)}
  </div>
  <h2 className="mb-4 mt-10 flex items-center gap-2 font-display text-xl font-extrabold text-ink"><Mail size={20} className="text-brand"/>Contact messages</h2>
  {!messages?<div className="skeleton h-40"/>
  :!messages.length?<div className="card px-6 py-10 text-center text-sm text-muted">No contact messages yet.</div>
  :<div className="card divide-y divide-line">{messages.map(m=>
    <div key={m.id} className="px-6 py-4">
     <p className="flex flex-wrap justify-between gap-2"><strong className="text-ink">{m.subject||'No subject'}</strong><span className="text-xs text-muted">{fmtDate(m.createdAt)}</span></p>
     <p className="text-sm text-muted">{m.name} · {m.email}</p>
     <p className="mt-1.5 text-sm leading-relaxed text-ink">{m.message}</p></div>)}</div>}
 </div>;
}
