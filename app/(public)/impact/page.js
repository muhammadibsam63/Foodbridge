'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {PackageCheck,UtensilsCrossed,Building2,HandHeart,ArrowRight} from 'lucide-react';
import PageHero from '@/components/public/PageHero.jsx';
import {api,StatCard,SkeletonCards} from '@/components/ui/index.jsx';
import {TrendLine,DonutChart,AreaBars} from '@/components/charts/Charts.jsx';
export default function ImpactPage(){
 const [data,setData]=useState(null);const [error,setError]=useState('');
 useEffect(()=>{api('/api/stats').then(setData).catch(e=>setError(e.message));},[]);
 return <><PageHero eyebrow="Our Impact" title="Real numbers, from real records" subtitle="Every figure on this page is calculated live from the FoodBridge database — donations, pickups and verified organizations as they actually stand."/>
 <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
  {error&&<div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-danger">{error}</div>}
  {!data&&!error&&<SkeletonCards/>}
  {data&&<>
   {data.includesSampleData&&<p className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Demo environment: these figures include {data.sampleCount} clearly labelled sample records seeded for demonstration. In production, only real operational records are counted.</p>}
   <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
    <StatCard icon={PackageCheck} label="Donations completed" value={data.stats.completedDonations} sub="Fully collected and verified"/>
    <StatCard icon={UtensilsCrossed} label="Servings distributed" value={data.stats.servingsDistributed.toLocaleString()} sub="From completed serving-based donations"/>
    <StatCard icon={Building2} label="Verified organizations" value={data.stats.verifiedOrganizations} sub="Admin-approved welfare partners"/>
    <StatCard icon={HandHeart} label="Active donors" value={data.stats.activeDonors} sub={`${data.stats.activeDonations} listings active right now`}/>
   </div>
   <div className="mt-6 grid gap-5 lg:grid-cols-5">
    <div className="card p-6 lg:col-span-3"><h2 className="font-display text-lg font-bold text-ink">Monthly completed donations</h2>
     <p className="mb-4 text-sm text-muted">Trend from completed donation records.</p><TrendLine data={data.monthly}/></div>
    <div className="card p-6 lg:col-span-2"><h2 className="font-display text-lg font-bold text-ink">Food categories rescued</h2>
     <p className="mb-4 text-sm text-muted">Share of completed donations by category.</p><DonutChart data={data.categories}/></div>
   </div>
   <div className="card mt-5 p-6"><h2 className="font-display text-lg font-bold text-ink">Most active Karachi areas</h2>
    <p className="mb-4 text-sm text-muted">Completed donations by approximate pickup area. Exact addresses are never published.</p>
    <AreaBars data={data.areas}/></div>
   <div className="mt-10 rounded-[28px] bg-brand px-6 py-12 text-center text-white sm:px-12">
    <h2 className="font-display text-3xl font-extrabold">Add your impact to these numbers</h2>
    <p className="mx-auto mt-3 max-w-xl text-white/85">One listing can feed dozens of people. Join as a donor or register your welfare organization today.</p>
    <div className="mt-7 flex flex-wrap justify-center gap-3">
     <Link href="/register/donor" className="btn bg-white !px-6 !py-3 text-brand-dark hover:bg-brand-mint">Donate Food <ArrowRight size={16}/></Link>
     <Link href="/register/welfare" className="btn border border-white/50 !px-6 !py-3 text-white hover:bg-white/10">Register Organization</Link>
    </div></div>
  </>}
 </section></>;
}
