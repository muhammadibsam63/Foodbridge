'use client';
import {useEffect,useState,useCallback} from 'react';
import {useSearchParams} from 'next/navigation';
import {Search,SlidersHorizontal,PackageSearch} from 'lucide-react';
import DonationCard from './DonationCard.jsx';
import {api,EmptyState,SkeletonCards,Pagination} from '@/components/ui/index.jsx';
import {AREAS,CATEGORIES} from '@/lib/constants.js';
export default function BrowseFood({detailBase='/available-food',showQuantityFilter=false}){
 const params=useSearchParams();
 const [q,setQ]=useState(params.get('q')||'');const [category,setCategory]=useState('');const [area,setArea]=useState('');
 const [minQuantity,setMinQuantity]=useState('');const [page,setPage]=useState(1);
 const [data,setData]=useState(null);const [loading,setLoading]=useState(true);const [error,setError]=useState('');
 const load=useCallback(async()=>{
  setLoading(true);setError('');
  const sp=new URLSearchParams({page:String(page),limit:'12'});
  if(q)sp.set('q',q);if(category)sp.set('category',category);if(area)sp.set('area',area);if(minQuantity)sp.set('minQuantity',minQuantity);
  try{setData(await api('/api/donations?'+sp));}catch(e){setError(e.message);}
  setLoading(false);
 },[q,category,area,minQuantity,page]);
 useEffect(()=>{const t=setTimeout(load,250);return()=>clearTimeout(t);},[load]);
 return <div>
  <div className="card mb-6 grid gap-3 p-4 md:grid-cols-[1fr_200px_200px] xl:grid-cols-[1fr_220px_220px_auto]">
   <div className="relative"><Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"/>
    <input value={q} onChange={e=>{setQ(e.target.value);setPage(1);}} placeholder="Search food, e.g. biryani, bread, vegetables…" aria-label="Search food" className="field !pl-11"/></div>
   <select value={category} onChange={e=>{setCategory(e.target.value);setPage(1);}} aria-label="Filter by category" className="field">
    <option value="">All categories</option>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select>
   <select value={area} onChange={e=>{setArea(e.target.value);setPage(1);}} aria-label="Filter by area" className="field">
    <option value="">All Karachi areas</option>{AREAS.map(a=><option key={a}>{a}</option>)}</select>
   {showQuantityFilter&&<input type="number" min="1" value={minQuantity} onChange={e=>{setMinQuantity(e.target.value);setPage(1);}} placeholder="Min quantity" aria-label="Minimum quantity" className="field md:w-36"/>}
  </div>
  {error&&<div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-danger">{error} <button className="ml-2 underline" onClick={load}>Retry</button></div>}
  {loading?<SkeletonCards count={6}/>
   :!data?.donations?.length?<EmptyState icon={PackageSearch} title="No food matches your search" message="Try a different category or area — new donations are added throughout the day across Karachi." action={<button className="btn-soft" onClick={()=>{setQ('');setCategory('');setArea('');setMinQuantity('');}}>Clear all filters</button>}/>
   :<><p className="mb-4 flex items-center gap-2 text-sm font-medium text-muted"><SlidersHorizontal size={15}/>{data.total} listing{data.total===1?'':'s'} available</p>
     <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{data.donations.map(d=><DonationCard key={d.id} donation={d} href={`${detailBase}/${d.id}`}/>)}</div>
     <Pagination page={data.page} pages={data.pages} onPage={setPage}/></>}
 </div>;
}
