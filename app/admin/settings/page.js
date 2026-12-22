'use client';
import {useEffect,useState} from 'react';
import {Save,Settings} from 'lucide-react';
import {api,PageHeader,useToast,Spinner} from '@/components/ui/index.jsx';
export default function SettingsPage(){
 const toast=useToast();const [form,setForm]=useState(null);const [busy,setBusy]=useState(false);
 useEffect(()=>{api('/api/admin?type=settings').then(d=>setForm(d.settings)).catch(e=>toast(e.message,'error'));},[]); // eslint-disable-line
 if(!form)return <div className="space-y-4"><div className="skeleton h-10 w-64"/><div className="skeleton h-96"/></div>;
 const set=(k,v)=>setForm(f=>({...f,[k]:v}));
 async function save(e){e.preventDefault();setBusy(true);
  try{const d=await api('/api/admin',{method:'PATCH',body:JSON.stringify({action:'saveSettings',settings:{...form,pickupCodeExpiryHours:Number(form.pickupCodeExpiryHours)||24}})});toast(d.message);}
  catch(err){toast(err.message,'error');}
  setBusy(false);}
 return <div className="max-w-2xl">
  <PageHeader breadcrumb="Admin Command Center" title="System settings" subtitle="Persisted platform settings. Changes are logged."/>
  <form onSubmit={save} className="card space-y-5 p-7">
   <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink"><Settings size={19} className="text-brand"/>Platform</h2>
   <div className="grid gap-4 sm:grid-cols-2">
    <div><label className="label" htmlFor="platformName">Platform name</label>
     <input id="platformName" className="field" value={form.platformName||''} onChange={e=>set('platformName',e.target.value)}/></div>
    <div><label className="label" htmlFor="city">City</label>
     <input id="city" className="field" value={form.city||''} onChange={e=>set('city',e.target.value)}/></div>
   </div>
   <div><label className="label" htmlFor="supportEmail">Support email</label>
    <input id="supportEmail" type="email" className="field" value={form.supportEmail||''} onChange={e=>set('supportEmail',e.target.value)}/></div>
   <div><label className="label" htmlFor="pickupCodeExpiryHours">Pickup code expiry (hours)</label>
    <input id="pickupCodeExpiryHours" type="number" min="1" max="168" className="field" value={form.pickupCodeExpiryHours??24} onChange={e=>set('pickupCodeExpiryHours',e.target.value)}/>
    <p className="mt-1 text-xs text-muted">Applied to newly accepted requests.</p></div>
   <div><label className="label" htmlFor="announcement">Announcement (optional)</label>
    <textarea id="announcement" rows={2} className="field" placeholder="Internal announcement text" value={form.announcement||''} onChange={e=>set('announcement',e.target.value)}/></div>
   <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold text-ink">
    <input type="checkbox" className="h-5 w-5 rounded accent-[#138A52]" checked={!!form.allowRegistrations} onChange={e=>set('allowRegistrations',e.target.checked)}/>
    Allow new registrations</label>
   <button className="btn-primary !px-5 !py-3" disabled={busy}>{busy?<Spinner size={16}/>:<Save size={16}/>}Save settings</button>
  </form>
  <div className="card mt-5 p-7 text-sm leading-relaxed text-muted">
   <h2 className="font-display text-lg font-bold text-ink">Environment</h2>
   <p className="mt-2">Database, Gemini AI, Cloudinary and email credentials are configured through server environment variables only — never in the browser and never in this panel. See <code className="rounded bg-paper px-1.5 py-0.5 text-[13px]">.env.example</code> in the project root.</p>
  </div>
 </div>;
}
