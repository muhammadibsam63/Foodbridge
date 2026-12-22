'use client';
import Link from 'next/link';
import {usePathname,useRouter} from 'next/navigation';
import {useEffect,useState} from 'react';
import {Menu,X,Bell,LogOut,LayoutDashboard} from 'lucide-react';
import Logo from './Logo.jsx';
import {cn} from '@/lib/utils.js';
const LINKS=[['Home','/'],['About','/about'],['How It Works','/how-it-works'],['Available Food','/available-food'],['Impact','/impact'],['Contact','/contact']];
export default function PublicNav(){
 const pathname=usePathname();const router=useRouter();
 const [scrolled,setScrolled]=useState(false);const [open,setOpen]=useState(false);const [me,setMe]=useState(null);
 useEffect(()=>{const on=()=>setScrolled(window.scrollY>12);on();window.addEventListener('scroll',on,{passive:true});return()=>window.removeEventListener('scroll',on);},[]);
 useEffect(()=>{fetch('/api/auth/me').then(r=>r.json()).then(d=>setMe(d)).catch(()=>{});},[pathname]);
 const dash=me?.user?(me.user.role==='admin'?'/admin':me.user.role==='welfare'?'/welfare':'/donor'):null;
 async function logout(){await fetch('/api/auth/logout',{method:'POST'});setMe(null);setOpen(false);router.push('/');router.refresh();}
 return <header className={cn('sticky top-0 z-50 transition-all',scrolled?'border-b border-line bg-white/95 shadow-card backdrop-blur':'bg-paper/80 backdrop-blur')}>
  <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
   <Logo/>
   <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
    {LINKS.map(([label,href])=><Link key={href} href={href} className={cn('rounded-xl px-3.5 py-2 text-sm font-semibold transition',pathname===href?'bg-brand-mint text-brand-dark':'text-ink/80 hover:bg-brand-soft hover:text-brand-dark')}>{label}</Link>)}
   </nav>
   <div className="hidden items-center gap-2 lg:flex">
    {me?.user?<>
     <Link href={dash} className="btn-soft"><LayoutDashboard size={17}/>Dashboard</Link>
     <button onClick={logout} className="btn-ghost"><LogOut size={17}/>Sign out</button></>
    :<><Link href="/login" className="btn-ghost">Login</Link><Link href="/register" className="btn-primary">Get Started</Link></>}
   </div>
   <button className="rounded-xl border border-line bg-white p-2.5 lg:hidden" onClick={()=>setOpen(!open)} aria-label={open?'Close menu':'Open menu'} aria-expanded={open}>{open?<X size={20}/>:<Menu size={20}/>}</button>
  </div>
  {open&&<div className="border-t border-line bg-white px-4 pb-5 pt-3 lg:hidden">
   <nav className="flex flex-col" aria-label="Mobile">
    {LINKS.map(([label,href])=><Link key={href} href={href} onClick={()=>setOpen(false)} className={cn('rounded-xl px-3 py-3 text-[15px] font-semibold',pathname===href?'bg-brand-mint text-brand-dark':'text-ink')}>{label}</Link>)}
   </nav>
   <div className="mt-3 flex gap-2">
    {me?.user?<><Link href={dash} onClick={()=>setOpen(false)} className="btn-primary flex-1">Dashboard</Link><button onClick={logout} className="btn-ghost flex-1">Sign out</button></>
    :<><Link href="/login" onClick={()=>setOpen(false)} className="btn-ghost flex-1">Login</Link><Link href="/register" onClick={()=>setOpen(false)} className="btn-primary flex-1">Get Started</Link></>}
   </div></div>}
 </header>;
}
