'use client';
import {createContext,useContext,useState,useCallback} from 'react';
import {X,CheckCircle2,AlertCircle,Info,Loader2,Inbox} from 'lucide-react';
import {cn,statusTone} from '@/lib/utils.js';
const ToastCtx=createContext(null);
export function ToastProvider({children}){
 const [toasts,setToasts]=useState([]);
 const push=useCallback((message,type='success')=>{
  const id=Date.now()+Math.random();
  setToasts(t=>[...t,{id,message,type}]);
  setTimeout(()=>setToasts(t=>t.filter(x=>x.id!==id)),4500);
 },[]);
 return <ToastCtx.Provider value={push}>{children}
  <div className="fixed bottom-4 right-4 z-[120] flex w-[min(92vw,360px)] flex-col gap-2" role="status" aria-live="polite">
   {toasts.map(t=><div key={t.id} className={cn('flex items-start gap-2.5 rounded-2xl px-4 py-3 text-sm font-medium text-white shadow-lift',t.type==='error'?'bg-danger':t.type==='info'?'bg-ink':'bg-brand-dark')}>
    {t.type==='error'?<AlertCircle size={18} className="mt-0.5 shrink-0"/>:t.type==='info'?<Info size={18} className="mt-0.5 shrink-0"/>:<CheckCircle2 size={18} className="mt-0.5 shrink-0"/>}
    <span className="flex-1">{t.message}</span>
    <button aria-label="Dismiss" onClick={()=>setToasts(x=>x.filter(y=>y.id!==t.id))} className="opacity-80 hover:opacity-100"><X size={16}/></button>
   </div>)}
  </div></ToastCtx.Provider>;
}
export function useToast(){const ctx=useContext(ToastCtx);if(!ctx)throw new Error('ToastProvider missing');return ctx;}
export function Badge({children,status}){return <span className={cn('chip',statusTone(status||children))}>{children}</span>;}
export function Spinner({size=18}){return <Loader2 size={size} className="animate-spin"/>;}
export function PageHeader({title,subtitle,actions,breadcrumb}){
 return <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
  <div>{breadcrumb&&<p className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted">{breadcrumb}</p>}
  <h1 className="text-2xl font-extrabold tracking-tight text-ink md:text-[28px]">{title}</h1>
  {subtitle&&<p className="mt-1 max-w-2xl text-sm text-muted">{subtitle}</p>}</div>
  {actions&&<div className="flex flex-wrap gap-2">{actions}</div>}</div>;
}
export function StatCard({icon:Icon,label,value,sub,tone='bg-brand-mint text-brand-dark'}){
 return <div className="card group p-5 transition hover:-translate-y-0.5 hover:shadow-lift">
  <div className={cn('mb-4 flex h-11 w-11 items-center justify-center rounded-xl',tone)}><Icon size={21}/></div>
  <p className="font-display text-[28px] font-extrabold leading-none tabular-nums text-ink">{value}</p>
  <p className="mt-1.5 text-sm font-semibold text-ink">{label}</p>
  {sub&&<p className="mt-0.5 text-[13px] text-muted">{sub}</p>}</div>;
}
export function EmptyState({icon:Icon=Inbox,title,message,action}){
 return <div className="card flex flex-col items-center px-6 py-14 text-center">
  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-mint text-brand-dark"><Icon size={26}/></div>
  <h3 className="text-lg font-bold text-ink">{title}</h3>
  <p className="mt-1 max-w-sm text-sm text-muted">{message}</p>
  {action&&<div className="mt-5">{action}</div>}</div>;
}
export function SkeletonCards({count=4}){return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({length:count}).map((_,i)=><div key={i} className="skeleton h-36"/>)}</div>;}
export function SkeletonList({count=5}){return <div className="space-y-3">{Array.from({length:count}).map((_,i)=><div key={i} className="skeleton h-20"/>)}</div>;}
export function Modal({open,onClose,title,children}){
 if(!open)return null;
 return <div className="fixed inset-0 z-[110] flex items-end justify-center bg-ink/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
  <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-6 shadow-lift sm:rounded-3xl" onClick={e=>e.stopPropagation()}>
   <div className="mb-4 flex items-start justify-between gap-4"><h2 className="text-lg font-extrabold text-ink">{title}</h2>
   <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-muted hover:bg-paper hover:text-ink"><X size={19}/></button></div>
   {children}</div></div>;
}
export function ConfirmDialog({open,onClose,onConfirm,title,message,confirmLabel='Confirm',danger=false,loading=false}){
 return <Modal open={open} onClose={onClose} title={title}>
  <p className="text-sm leading-relaxed text-muted">{message}</p>
  <div className="mt-6 flex justify-end gap-2">
   <button className="btn-ghost" onClick={onClose} disabled={loading}>Cancel</button>
   <button className={danger?'btn bg-danger text-white hover:bg-red-700':'btn-primary'} onClick={onConfirm} disabled={loading}>{loading&&<Spinner size={16}/>}{confirmLabel}</button>
  </div></Modal>;
}
export function Pagination({page,pages,onPage}){
 if(pages<=1)return null;
 return <div className="mt-5 flex items-center justify-center gap-2">
  <button className="btn-ghost !px-3 !py-2" disabled={page<=1} onClick={()=>onPage(page-1)}>Previous</button>
  <span className="text-sm font-medium text-muted">Page {page} of {pages}</span>
  <button className="btn-ghost !px-3 !py-2" disabled={page>=pages} onClick={()=>onPage(page+1)}>Next</button></div>;
}
export async function api(url,options={}){
 const res=await fetch(url,{headers:{'Content-Type':'application/json',...(options.headers||{})},...options});
 let data={};try{data=await res.json();}catch{}
 if(!res.ok)throw new Error(data.error||'Something went wrong. Please try again.');
 return data;
}
