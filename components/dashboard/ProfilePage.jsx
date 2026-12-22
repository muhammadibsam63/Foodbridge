'use client';
import {useEffect,useState} from 'react';
import {Save,KeyRound,BadgeCheck,ShieldAlert} from 'lucide-react';
import {api,PageHeader,useToast,Spinner,Badge} from '@/components/ui/index.jsx';
import {AREAS,CATEGORIES} from '@/lib/constants.js';
export default function ProfilePage({role}){
 const toast=useToast();
 const [data,setData]=useState(null);const [form,setForm]=useState({});const [busy,setBusy]=useState(false);
 const [pw,setPw]=useState({currentPassword:'',newPassword:''});const [pwBusy,setPwBusy]=useState(false);
 useEffect(()=>{(async()=>{
  try{const d=await api('/api/profile');setData(d);
   setForm({name:d.user.name,phone:d.user.phone||'',area:d.user.area||'Clifton',
    donorType:d.donorProfile?.donorType||'Individual',businessName:d.donorProfile?.businessName||'',bio:d.donorProfile?.bio||'',
    address:d.organization?.address||d.donorProfile?.address||'',
    organizationName:d.organization?.organizationName||'',registrationNumber:d.organization?.registrationNumber||'',
    contactPerson:d.organization?.contactPerson||'',capacityPerDay:d.organization?.capacityPerDay||100,
    description:d.organization?.description||'',documentNote:d.organization?.documentNote||'',
    preferredCategories:d.organization?.preferredCategories||[]});
  }catch(e){toast(e.message,'error');}
 })();},[]); // eslint-disable-line
 if(!data)return <div className="space-y-4"><div className="skeleton h-10 w-64"/><div className="skeleton h-96"/></div>;
 const set=(k,v)=>setForm(f=>({...f,[k]:v}));
 async function save(e,reapply=false){e.preventDefault();setBusy(true);
  try{const d=await api('/api/profile',{method:'PATCH',body:JSON.stringify({...form,reapply})});
   toast(reapply?'Profile saved and verification re-applied. An admin will review it.':d.message);
   if(reapply)setTimeout(()=>window.location.reload(),800);
  }catch(err){toast(err.message,'error');}
  setBusy(false);}
 async function changePw(e){e.preventDefault();setPwBusy(true);
  try{const d=await api('/api/profile',{method:'PATCH',body:JSON.stringify({action:'changePassword',...pw})});
   toast(d.message);setPw({currentPassword:'',newPassword:''});
  }catch(err){toast(err.message,'error');}
  setPwBusy(false);}
 const org=data.organization;
 return <div>
  <PageHeader breadcrumb={role==='donor'?'Donor Portal':role==='welfare'?'Welfare Portal':'Admin'} title={role==='welfare'?'Organization profile':'Profile settings'}
   subtitle={role==='welfare'?'Keep these details complete — admins use them for verification.':'Your account and public donor details.'}/>
  {role==='welfare'&&org&&<div className={`mb-5 flex gap-3 rounded-2xl border px-4 py-3.5 text-sm ${org.verificationStatus==='approved'?'border-emerald-200 bg-emerald-50 text-emerald-900':'border-amber-200 bg-amber-50 text-amber-900'}`}>
   {org.verificationStatus==='approved'?<BadgeCheck size={19} className="mt-0.5 shrink-0"/>:<ShieldAlert size={19} className="mt-0.5 shrink-0"/>}
   <p><strong>Verification: {org.verificationStatus}.</strong>{org.verificationNote?` Admin note: ${org.verificationNote}`:''}
   {org.verificationStatus==='approved'?' You can request available food.':' Requesting unlocks after admin approval.'}</p></div>}
  <div className="grid items-start gap-5 lg:grid-cols-3">
   <form onSubmit={save} className="card space-y-4 p-6 lg:col-span-2">
    <h2 className="font-display text-lg font-bold text-ink">{role==='welfare'?'Organization details':'Your details'}</h2>
    {role==='welfare'&&<div><label className="label" htmlFor="organizationName">Organization name</label>
     <input id="organizationName" className="field" value={form.organizationName} onChange={e=>set('organizationName',e.target.value)}/></div>}
    <div className="grid gap-4 sm:grid-cols-2">
     <div><label className="label" htmlFor="name">{role==='welfare'?'Account holder name':'Your name'}</label>
      <input id="name" className="field" value={form.name} onChange={e=>set('name',e.target.value)}/></div>
     <div><label className="label" htmlFor="phone">Phone (WhatsApp)</label>
      <input id="phone" className="field" value={form.phone} onChange={e=>set('phone',e.target.value)}/></div>
    </div>
    <div><label className="label" htmlFor="email">Email</label>
     <input id="email" className="field bg-paper" value={data.user.email} disabled/>
     <p className="mt-1 flex items-center gap-2 text-xs text-muted">Email {data.user.emailVerified?<Badge status="Verified">Verified</Badge>:<Badge status="Pending">Not verified</Badge>}</p></div>
    <div className="grid gap-4 sm:grid-cols-2">
     <div><label className="label" htmlFor="area">Karachi area</label>
      <select id="area" className="field" value={form.area} onChange={e=>set('area',e.target.value)}>{AREAS.map(a=><option key={a}>{a}</option>)}</select></div>
     {role==='donor'&&<div><label className="label" htmlFor="donorType">Donor type</label>
      <select id="donorType" className="field" value={form.donorType} onChange={e=>set('donorType',e.target.value)}>
       {['Individual','Restaurant','Hotel','Bakery','Caterer','Grocery','Other'].map(t=><option key={t}>{t}</option>)}</select></div>}
     {role==='welfare'&&<div><label className="label" htmlFor="capacityPerDay">Capacity (servings/day)</label>
      <input id="capacityPerDay" type="number" min="1" className="field" value={form.capacityPerDay} onChange={e=>set('capacityPerDay',Number(e.target.value))}/></div>}
    </div>
    {role==='donor'&&<><div><label className="label" htmlFor="businessName">Business name</label>
      <input id="businessName" className="field" value={form.businessName} onChange={e=>set('businessName',e.target.value)}/></div>
     <div><label className="label" htmlFor="bio">About you / your kitchen</label>
      <textarea id="bio" rows={3} className="field" value={form.bio} onChange={e=>set('bio',e.target.value)}/></div></>}
    {role==='welfare'&&<>
     <div className="grid gap-4 sm:grid-cols-2">
      <div><label className="label" htmlFor="registrationNumber">Registration number</label>
       <input id="registrationNumber" className="field" value={form.registrationNumber} onChange={e=>set('registrationNumber',e.target.value)}/></div>
      <div><label className="label" htmlFor="contactPerson">Contact person</label>
       <input id="contactPerson" className="field" value={form.contactPerson} onChange={e=>set('contactPerson',e.target.value)}/></div>
     </div>
     <div><label className="label" htmlFor="address">Organization address</label>
      <input id="address" className="field" value={form.address} onChange={e=>set('address',e.target.value)}/></div>
     <div><label className="label" htmlFor="description">About your organization</label>
      <textarea id="description" rows={3} className="field" value={form.description} onChange={e=>set('description',e.target.value)}/></div>
     <div><label className="label" htmlFor="documentNote">Verification documents note</label>
      <input id="documentNote" className="field" value={form.documentNote} onChange={e=>set('documentNote',e.target.value)}/></div>
     <div><span className="label">Preferred food categories</span>
      <div className="flex flex-wrap gap-2">{CATEGORIES.map(c=>{
       const on=form.preferredCategories?.includes(c);
       return <button type="button" key={c} aria-pressed={on}
        onClick={()=>set('preferredCategories',on?form.preferredCategories.filter(x=>x!==c):[...(form.preferredCategories||[]),c])}
        className={on?'btn-primary !px-3 !py-1.5 !text-[13px]':'btn-ghost !px-3 !py-1.5 !text-[13px]'}>{c}</button>;})}</div>
      <p className="mt-1.5 text-xs text-muted">Used by smart matching to rank donations for you.</p></div>
    </>}
    <div className="flex flex-wrap gap-2 pt-1">
     <button className="btn-primary !px-5 !py-3" disabled={busy}>{busy?<Spinner size={16}/>:<Save size={16}/>}Save profile</button>
     {role==='welfare'&&org?.verificationStatus==='rejected'&&
      <button type="button" className="btn-dark !px-5 !py-3" disabled={busy} onClick={e=>save(e,true)}>Save & re-apply for verification</button>}
    </div>
   </form>
   <form onSubmit={changePw} className="card space-y-4 p-6">
    <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink"><KeyRound size={19} className="text-brand"/>Change password</h2>
    <div><label className="label" htmlFor="currentPassword">Current password</label>
     <input id="currentPassword" type="password" autoComplete="current-password" required className="field" value={pw.currentPassword} onChange={e=>setPw({...pw,currentPassword:e.target.value})}/></div>
    <div><label className="label" htmlFor="newPassword">New password</label>
     <input id="newPassword" type="password" autoComplete="new-password" required minLength={8} className="field" placeholder="At least 8 characters" value={pw.newPassword} onChange={e=>setPw({...pw,newPassword:e.target.value})}/></div>
    <button className="btn-ghost w-full !py-3" disabled={pwBusy}>{pwBusy&&<Spinner size={16}/>}Update password</button>
   </form>
  </div>
 </div>;
}
