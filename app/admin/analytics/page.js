'use client';
import {useEffect,useState} from 'react';
import {PackageCheck,Percent,Building2,Users} from 'lucide-react';
import {api,PageHeader,StatCard,SkeletonCards} from '@/components/ui/index.jsx';
import {MonthlyChart,DonutChart,AreaBars} from '@/components/charts/Charts.jsx';
export default function AnalyticsPage(){
 const [data,setData]=useState(null);const [error,setError]=useState('');const [range,setRange]=useState('6');
 useEffect(()=>{api('/api/dashboard').then(setData).catch(e=>setError(e.message));},[]);
 if(error)return <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-danger">{error}</p>;
 if(!data)return <div className="space-y-5"><div className="skeleton h-10 w-64"/><SkeletonCards/><div className="skeleton h-80"/></div>;
 const chart=range==='3'?data.chart.slice(-3):data.chart;
 return <div>
  <PageHeader breadcrumb="Admin Command Center" title="Analytics" subtitle="Database-driven charts — monthly trends, categories, statuses, areas and pickup completion."
   actions={<select value={range} onChange={e=>setRange(e.target.value)} aria-label="Date range" className="field !w-auto">
    <option value="3">Last 3 months</option><option value="6">Last 6 months</option></select>}/>
  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
   <StatCard icon={PackageCheck} label="Completed donations" value={data.stats.completedDonations} sub="Verified collections"/>
   <StatCard icon={Percent} label="Pickup completion" value={`${data.pickupCompletionRate}%`} sub="Of all requests"/>
   <StatCard icon={Building2} label="Organizations" value={data.stats.organizations} sub={`${data.stats.pendingVerifications} pending verification`}/>
   <StatCard icon={Users} label="Donors" value={data.stats.donors} sub={`${data.stats.activeDonations} active listings`}/>
  </div>
  <div className="mt-5 grid items-start gap-5 lg:grid-cols-5">
   <div className="card p-6 lg:col-span-3"><h2 className="font-display text-lg font-bold text-ink">Monthly donations</h2>
    <p className="mb-4 text-sm text-muted">Listings created per month.</p><MonthlyChart data={chart}/></div>
   <div className="card p-6 lg:col-span-2"><h2 className="font-display text-lg font-bold text-ink">Category distribution</h2>
    <p className="mb-2 text-sm text-muted">Share by food category.</p><DonutChart data={data.categories}/></div>
  </div>
  <div className="mt-5 grid items-start gap-5 lg:grid-cols-2">
   <div className="card p-6"><h2 className="font-display text-lg font-bold text-ink">Donation statuses</h2>
    <p className="mb-2 text-sm text-muted">Lifecycle state of all listings.</p><DonutChart data={data.statuses}/></div>
   <div className="card p-6"><h2 className="font-display text-lg font-bold text-ink">Organization & area activity</h2>
    <p className="mb-4 text-sm text-muted">Donations by Karachi area.</p><AreaBars data={data.areas}/></div>
  </div>
 </div>;
}
