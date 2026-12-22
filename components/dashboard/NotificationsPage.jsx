'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {Bell,BellRing,CheckCheck} from 'lucide-react';
import {api,PageHeader,EmptyState,SkeletonList,useToast} from '@/components/ui/index.jsx';
import {timeAgo,cn} from '@/lib/utils.js';
export default function NotificationsPage(){
 const toast=useToast();const [items,setItems]=useState(null);const [error,setError]=useState('');
 async function load(){try{const d=await api('/api/notifications');setItems(d.notifications);}catch(e){setError(e.message);}}
 useEffect(()=>{load();},[]);
 async function markAll(){await api('/api/notifications',{method:'PATCH',body:JSON.stringify({all:true})});toast('All notifications marked as read.');load();}
 async function markOne(n){if(n.read)return;await api('/api/notifications',{method:'PATCH',body:JSON.stringify({id:n.id})});setItems(x=>x.map(i=>i.id===n.id?{...i,read:true}:i));}
 const unread=items?.filter(n=>!n.read).length||0;
 return <div>
  <PageHeader breadcrumb="Notifications" title="Notifications" subtitle="Requests, approvals, pickup updates and account events."
   actions={unread>0&&<button className="btn-soft" onClick={markAll}><CheckCheck size={17}/>Mark all read ({unread})</button>}/>
  {error&&<p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-danger">{error}</p>}
  {!items&&!error?<SkeletonList/>
  :!items.length?<EmptyState icon={Bell} title="No notifications yet" message="When something happens — a new request, an approval, a pickup — it will appear here."/>
  :<div className="card divide-y divide-line overflow-hidden">
    {items.map(n=>{const inner=<>
      <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',n.read?'bg-paper text-muted':'bg-brand-mint text-brand-dark')}><BellRing size={18}/></span>
      <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2">
        <span className={cn('font-semibold text-ink',!n.read&&'font-bold')}>{n.title}</span>
        {!n.read&&<span className="h-2 w-2 rounded-full bg-brand"/>}
        <span className="text-xs text-muted">{timeAgo(n.createdAt)}</span></span>
       <span className="mt-0.5 block text-sm leading-relaxed text-muted">{n.message}</span></span></>;
     return n.link
      ?<Link key={n.id} href={n.link} onClick={()=>markOne(n)} className={cn('flex gap-3.5 px-5 py-4 transition hover:bg-brand-soft/60',!n.read&&'bg-brand-soft/40')}>{inner}</Link>
      :<button key={n.id} onClick={()=>markOne(n)} className={cn('flex w-full gap-3.5 px-5 py-4 text-left transition hover:bg-brand-soft/60',!n.read&&'bg-brand-soft/40')}>{inner}</button>;
    })}</div>}
 </div>;
}
