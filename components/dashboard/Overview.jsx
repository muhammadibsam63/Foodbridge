'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {Package,PackageCheck,Clock,Inbox,Plus,Search,Building2,Users,ShieldAlert,ArrowRight,KeyRound,Sparkles} from 'lucide-react';
import {api,PageHeader,StatCard,SkeletonCards,Badge,EmptyState} from '@/components/ui/index.jsx';
import {MonthlyChart,DonutChart,AreaBars} from '@/components/charts/Charts.jsx';
import DonationCard from '@/components/public/DonationCard.jsx';
import {fmtDate} from '@/lib/utils.js';
export default function Overview({role}){
 const [data,setData]=useState(null);const [me,setMe]=useState(null);const [error,setError]=useState('');
 useEffect(()=>{(async()=>{
  try{const [d,m]=await Promise.all([api('/api/dashboard'),fetch('/api/auth/me').then(r=>r.json())]);setData(d);setMe(m);}
  catch(e){setError(e.message);}
 })();},[]);
 if(error)return <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-danger">{error}</p>;
 if(!data)return <div className="space-y-5"><div className="skeleton h-10 w-72"/><SkeletonCards/><div className="skeleton h-80"/></div>;
 const name=me?.user?.name?.split(' ')[0]||'there';
 if(role==='donor')return <div>
  <PageHeader breadcrumb="Donor Portal" title={`Assalam-o-Alaikum, ${name}`} subtitle="Your donation command center — listings, requests and impact at a glance."
   actions={<Link href="/donor/add" className="btn-primary"><Plus size={17}/>Add food donation</Link>}/>
  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
   <StatCard icon={Package} label="Total donations" value={data.stats.total} sub="All time listings"/>
   <StatCard icon={Clock} label="Active donations" value={data.stats.active} sub="Available or in progress"/>
   <StatCard icon={PackageCheck} label="Completed" value={data.stats.completed} sub="Verified pickups"/>
   <StatCard icon={Inbox} label="Pending requests" value={data.stats.pendingRequests} sub="Waiting for your decision" tone="bg-amber-50 text-amber-700"/>
  </div>
  <div className="mt-5 grid items-start gap-5 lg:grid-cols-5">
   <div className="card p-6 lg:col-span-3"><h2 className="font-display text-lg font-bold text-ink">Donation activity</h2>
    <p className="mb-4 text-sm text-muted">Your listings over the last six months.</p><MonthlyChart data={data.chart}/></div>
   <div className="card p-6 lg:col-span-2"><div className="flex items-center justify-between">
     <h2 className="font-display text-lg font-bold text-ink">Recent requests</h2>
     <Link href="/donor/requests" className="text-sm font-bold text-brand-dark hover:underline">View all</Link></div>
    {data.recentRequests.length?<ul className="mt-4 space-y-3">{data.recentRequests.map(r=>
     <li key={r.id} className="flex items-start justify-between gap-3 rounded-2xl bg-paper px-4 py-3">
      <span className="min-w-0"><span className="block truncate text-sm font-bold text-ink">{r.donation?.title}</span>
      <span className="text-[13px] text-muted">{r.organization?.organizationName} · {r.quantity} {r.unit}</span></span>
      <Badge status={r.status}>{r.status}</Badge></li>)}</ul>
    :<p className="mt-4 text-sm text-muted">No requests yet. When a verified organization requests your food, it will appear here.</p>}
    <Link href="/donor/pickups" className="btn-soft mt-5 w-full"><KeyRound size={16}/>Pickup status</Link>
   </div>
  </div>
  <h2 className="mb-4 mt-8 font-display text-xl font-extrabold text-ink">Recent donations</h2>
  {data.recentDonations.length?<div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
    {data.recentDonations.map(d=><DonationCard key={d.id} donation={d} href={`/donor/donations/${d.id}`}/>)}</div>
   :<EmptyState icon={Package} title="No donations yet" message="List your first surplus food and verified organizations across Karachi can request it." action={<Link href="/donor/add" className="btn-primary"><Plus size={16}/>Add your first donation</Link>}/>}
 </div>;
 if(role==='welfare')return <div>
  <PageHeader breadcrumb="Welfare Portal" title={data.organization?.organizationName||`Assalam-o-Alaikum, ${name}`}
   subtitle={`${data.organization?.area||'Karachi'} · Capacity ${data.organization?.capacityPerDay||'—'} servings/day · ${data.organization?.verificationStatus==='approved'?'Verified organization':'Verification '+data.organization?.verificationStatus}`}
   actions={<><Link href="/welfare/browse" className="btn-primary"><Search size={17}/>Browse available food</Link>
            <Link href="/welfare/verify" className="btn-ghost"><KeyRound size={17}/>Verify pickup</Link></>}/>
  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
   <StatCard icon={Inbox} label="Total requests" value={data.stats.total} sub="Sent to donors"/>
   <StatCard icon={Clock} label="Pending" value={data.stats.pending} sub="Waiting for donor decision" tone="bg-amber-50 text-amber-700"/>
   <StatCard icon={Package} label="Approved" value={data.stats.approved} sub="Ready to collect"/>
   <StatCard icon={PackageCheck} label="Completed pickups" value={data.stats.completed} sub="Verified collections"/>
  </div>
  <div className="mt-5 grid items-start gap-5 lg:grid-cols-5">
   <div className="card p-6 lg:col-span-3"><h2 className="font-display text-lg font-bold text-ink">Request activity</h2>
    <p className="mb-4 text-sm text-muted">Your requests over the last six months.</p><MonthlyChart data={data.chart} label="Requests"/></div>
   <div className="card p-6 lg:col-span-2"><div className="flex items-center justify-between">
     <h2 className="font-display text-lg font-bold text-ink">Recent requests</h2>
     <Link href="/welfare/requests" className="text-sm font-bold text-brand-dark hover:underline">View all</Link></div>
    {data.recentRequests.length?<ul className="mt-4 space-y-3">{data.recentRequests.map(r=>
     <li key={r.id} className="flex items-start justify-between gap-3 rounded-2xl bg-paper px-4 py-3">
      <span className="min-w-0"><span className="block truncate text-sm font-bold text-ink">{r.donation?.title}</span>
      <span className="text-[13px] text-muted">{r.quantity} {r.unit} · {fmtDate(r.createdAt)}</span></span>
      <Badge status={r.status}>{r.status}</Badge></li>)}</ul>
    :<p className="mt-4 text-sm text-muted">No requests yet. Browse available food to get started.</p>}
   </div>
  </div>
  <div className="mb-4 mt-8 flex flex-wrap items-center justify-between gap-3">
   <h2 className="flex items-center gap-2 font-display text-xl font-extrabold text-ink"><Sparkles size={20} className="text-brand"/>Recommended for your organization</h2>
   <span className="text-sm text-muted">Ranked by distance, category fit and capacity</span></div>
  {data.recommendations.length?<div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
    {data.recommendations.map(r=><div key={r.donation.id}>
      <DonationCard donation={r.donation} href={`/welfare/food/${r.donation.id}`}/>
      <div className="card mt-2 px-4 py-3"><p className="text-xs font-bold uppercase tracking-wider text-brand">Match score {r.score}{r.distanceKm!==null?` · ${r.distanceKm} km`:''}</p>
      <ul className="mt-1 space-y-0.5 text-[13px] text-muted">{r.reasons.map(x=><li key={x}>• {x}</li>)}</ul></div></div>)}
   </div>
   :<EmptyState icon={Search} title="No recommendations right now" message="When suitable donations are listed near your area, they will be ranked here." action={<Link href="/welfare/browse" className="btn-primary">Browse all food</Link>}/>}
 </div>;
 // admin
 return <div>
  <PageHeader breadcrumb="Admin Command Center" title="Platform overview" subtitle="Live operational picture of FoodBridge Karachi."
   actions={<><Link href="/admin/verification" className="btn-primary"><ShieldAlert size={17}/>Verification queue ({data.stats.pendingVerifications})</Link>
            <Link href="/admin/analytics" className="btn-ghost">Analytics <ArrowRight size={16}/></Link></>}/>
  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
   <StatCard icon={Users} label="Registered donors" value={data.stats.donors} sub="Sharing surplus food"/>
   <StatCard icon={Building2} label="Welfare organizations" value={data.stats.organizations} sub={`${data.stats.pendingVerifications} awaiting verification`}/>
   <StatCard icon={ShieldAlert} label="Pending verifications" value={data.stats.pendingVerifications} sub="Review to unlock requesting" tone="bg-amber-50 text-amber-700"/>
   <StatCard icon={Package} label="Active donations" value={data.stats.activeDonations} sub="Available or in progress"/>
   <StatCard icon={PackageCheck} label="Completed donations" value={data.stats.completedDonations} sub={`${data.pickupCompletionRate}% pickup completion`}/>
   <StatCard icon={Inbox} label="Pending requests" value={data.stats.pendingRequests} sub="Waiting for donor decisions" tone="bg-amber-50 text-amber-700"/>
  </div>
  <div className="mt-5 grid items-start gap-5 lg:grid-cols-5">
   <div className="card p-6 lg:col-span-3"><h2 className="font-display text-lg font-bold text-ink">Monthly donation analytics</h2>
    <p className="mb-4 text-sm text-muted">Listings created in the last six months.</p><MonthlyChart data={data.chart}/></div>
   <div className="card p-6 lg:col-span-2"><h2 className="font-display text-lg font-bold text-ink">Donations by category</h2>
    <p className="mb-2 text-sm text-muted">All recorded listings.</p><DonutChart data={data.categories}/></div>
  </div>
  <div className="mt-5 grid items-start gap-5 lg:grid-cols-2">
   <div className="card p-6"><h2 className="font-display text-lg font-bold text-ink">Verification queue</h2>
    {data.verificationQueue.length?<ul className="mt-4 space-y-3">{data.verificationQueue.map(o=>
     <li key={o.id} className="flex items-center justify-between gap-3 rounded-2xl bg-paper px-4 py-3">
      <span><span className="block text-sm font-bold text-ink">{o.organizationName}</span><span className="text-[13px] text-muted">{o.area} · {fmtDate(o.createdAt)}</span></span>
      <Link href="/admin/verification" className="btn-soft !px-3 !py-2">Review</Link></li>)}</ul>
    :<p className="mt-4 text-sm text-muted">No organizations are waiting for verification.</p>}</div>
   <div className="card p-6"><h2 className="font-display text-lg font-bold text-ink">Recent activity</h2>
    {data.recentLogs.length?<ul className="mt-4 space-y-3">{data.recentLogs.map(l=>
     <li key={l.id} className="rounded-2xl bg-paper px-4 py-3">
      <span className="flex flex-wrap justify-between gap-2"><span className="text-sm font-bold text-ink">{l.action}</span><span className="text-xs text-muted">{fmtDate(l.createdAt)}</span></span>
      <span className="text-[13px] text-muted">{l.actorName}{l.details?` · ${l.details}`:''}</span></li>)}</ul>
    :<p className="mt-4 text-sm text-muted">No activity recorded yet.</p>}
    <Link href="/admin/logs" className="mt-4 inline-block text-sm font-bold text-brand-dark hover:underline">View full activity log</Link></div>
  </div>
  <div className="card mt-5 p-6"><h2 className="font-display text-lg font-bold text-ink">Most active areas</h2>
   <p className="mb-4 text-sm text-muted">Donations by approximate pickup area.</p><AreaBars data={data.areas}/></div>
 </div>;
}
