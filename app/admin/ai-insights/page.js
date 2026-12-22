'use client';
import {useEffect,useState} from 'react';
import {Sparkles,TrendingUp,AlertTriangle,RefreshCw} from 'lucide-react';
import {api,PageHeader,useToast,Spinner} from '@/components/ui/index.jsx';
export default function AiInsightsPage(){
 const toast=useToast();const [data,setData]=useState(null);const [busy,setBusy]=useState(false);
 async function load(){setBusy(true);
  try{setData(await api('/api/ai/insights'));}catch(e){toast(e.message,'error');}
  setBusy(false);}
 useEffect(()=>{load();},[]); // eslint-disable-line
 return <div>
  <PageHeader breadcrumb="Admin Command Center" title="AI Insights"
   subtitle="Operational insight computed from real database aggregates. Statistics are never invented."
   actions={<button className="btn-ghost" onClick={load} disabled={busy}>{busy?<Spinner size={16}/>:<RefreshCw size={16}/>}Regenerate</button>}/>
  {!data?<div className="space-y-4"><div className="skeleton h-48"/><div className="skeleton h-64"/></div>
  :<><div className="card p-7">
    <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-brand"><Sparkles size={16}/>{data.modeLabel}</p>
    <p className="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-ink">{data.narrative}</p>
    {data.facts.includesSampleData&&<p className="mt-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">Demo environment: aggregates include clearly labelled sample records.</p>}
   </div>
   <div className="mt-5 grid gap-5 lg:grid-cols-2">
    <div className="card p-6"><h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink"><TrendingUp size={19} className="text-brand"/>Key figures</h2>
     <dl className="mt-4 space-y-2.5 text-sm">
      {[['Total donation records',data.facts.totalDonations],['Completed',data.facts.completed],['Active now',data.facts.active],
        ['Top category',data.facts.topCategory?`${data.facts.topCategory.name} (${data.facts.topCategory.count})`:'—'],
        ['Most active area',data.facts.topArea?`${data.facts.topArea.name} (${data.facts.topArea.count})`:'—'],
        ['Requests',data.facts.requests],['Completed pickups',data.facts.completedPickups],
        ['Verified organizations',data.facts.verifiedOrganizations],['Donors',data.facts.donors]].map(([k,v])=>
       <div key={k} className="flex justify-between gap-4 border-b border-line pb-2 last:border-0">
        <dt className="text-muted">{k}</dt><dd className="font-bold tabular-nums text-ink">{v}</dd></div>)}
     </dl></div>
    <div className="card p-6"><h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink"><AlertTriangle size={19} className="text-warn"/>Bottlenecks & suggestions</h2>
     <ul className="mt-4 space-y-3">{data.bottlenecks.map(b=>
      <li key={b} className="rounded-2xl bg-paper px-4 py-3 text-sm leading-relaxed text-ink">{b}</li>)}</ul>
     <p className="mt-4 text-sm text-muted">Suggestions are operational only. Food-safety decisions always rest with donors and collecting organizations.</p></div>
   </div></>}
 </div>;
}
