'use client';
import Link from 'next/link';
import {usePathname,useRouter} from 'next/navigation';
import {useEffect,useState} from 'react';
import {Menu,X,Bell,LogOut,Search,ChevronRight,ShieldAlert,LayoutDashboard,PlusCircle,Package,Inbox,Truck,History,UserRound,PackageCheck,KeyRound,Building2,Users,ShieldCheck,FileSpreadsheet,BarChart3,Sparkles,ScrollText,Settings} from 'lucide-react';
import Logo from './Logo.jsx';
import {cn} from '@/lib/utils.js';

const NAVS={
 donor:[
  {label:'Overview',href:'/donor',icon:LayoutDashboard,exact:true},
  {label:'Add Food Donation',href:'/donor/add',icon:PlusCircle},
  {label:'My Donations',href:'/donor/donations',icon:Package},
  {label:'Incoming Requests',href:'/donor/requests',icon:Inbox},
  {label:'Pickup Status',href:'/donor/pickups',icon:Truck},
  {label:'Donation History',href:'/donor/history',icon:History},
  {label:'Profile Settings',href:'/donor/profile',icon:UserRound},
  {label:'Notifications',href:'/donor/notifications',icon:Bell}],
 welfare:[
  {label:'Overview',href:'/welfare',icon:LayoutDashboard,exact:true},
  {label:'Browse Available Food',href:'/welfare/browse',icon:Search},
  {label:'My Requests',href:'/welfare/requests',icon:Inbox},
  {label:'Accepted Donations',href:'/welfare/accepted',icon:PackageCheck},
  {label:'Pickup Management',href:'/welfare/pickups',icon:Truck},
  {label:'Pickup Verification',href:'/welfare/verify',icon:KeyRound},
  {label:'Distribution History',href:'/welfare/history',icon:History},
  {label:'Organization Profile',href:'/welfare/profile',icon:Building2},
  {label:'Notifications',href:'/welfare/notifications',icon:Bell}],
 admin:[
  {label:'Overview',href:'/admin',icon:LayoutDashboard,exact:true},
  {label:'Donor Management',href:'/admin/donors',icon:Users},
  {label:'Welfare Organizations',href:'/admin/organizations',icon:Building2},
  {label:'Organization Verification',href:'/admin/verification',icon:ShieldCheck},
  {label:'Donation Management',href:'/admin/donations',icon:Package},
  {label:'Request Management',href:'/admin/requests',icon:Inbox},
  {label:'Pickup Management',href:'/admin/pickups',icon:Truck},
  {label:'Reports',href:'/admin/reports',icon:FileSpreadsheet},
  {label:'Analytics',href:'/admin/analytics',icon:BarChart3},
  {label:'AI Insights',href:'/admin/ai-insights',icon:Sparkles},
  {label:'Notifications',href:'/admin/notifications',icon:Bell},
  {label:'Activity Logs',href:'/admin/logs',icon:ScrollText},
  {label:'System Settings',href:'/admin/settings',icon:Settings}],
};

export default function DashboardShell({role,children}){
 const nav=NAVS[role]||[];
 const pathname=usePathname();const router=useRouter();
 const [open,setOpen]=useState(false);const [me,setMe]=useState(null);const [loading,setLoading]=useState(true);
 useEffect(()=>{fetch('/api/auth/me').then(r=>r.json()).then(d=>{setMe(d);setLoading(false);
  if(!d.user)router.replace('/login?next='+encodeURIComponent(pathname));
  else if(d.user.role!==role)router.replace(d.user.role==='admin'?'/admin':d.user.role==='welfare'?'/welfare':'/donor');
 }).catch(()=>setLoading(false));},[]); // eslint-disable-line
 async function logout(){await fetch('/api/auth/logout',{method:'POST'});router.push('/');router.refresh();}
 const roleLabel={donor:'Donor Portal',welfare:'Welfare Portal',admin:'Admin Command Center'}[role];
 const notifHref=`/${role}/notifications`;
 const sidebar=<div className="flex h-full flex-col">
   <div className="border-b border-line px-5 py-5"><Logo href={role==='admin'?'/admin':`/${role}`}/>
    <p className="mt-3 inline-flex rounded-full bg-brand-mint px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-dark">{roleLabel}</p></div>
   <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label={roleLabel}>
    {nav.map(item=>{const active=item.exact?pathname===item.href:pathname.startsWith(item.href);const Icon=item.icon;
     return <Link key={item.href} href={item.href} onClick={()=>setOpen(false)} className={cn('group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition',active?'bg-brand text-white shadow-card':'text-ink/75 hover:bg-brand-soft hover:text-brand-dark')}>
      <Icon size={19} className="shrink-0"/><span className="flex-1">{item.label}</span>{active&&<ChevronRight size={15}/>}</Link>;})}
   </nav>
   <div className="border-t border-line p-4">
    {me?.user&&<div className="mb-3 flex items-center gap-3 px-1">
     <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-dark font-display text-sm font-bold text-white">{me.user.name.split(' ').map(s=>s[0]).slice(0,2).join('')}</span>
     <span className="min-w-0"><span className="block truncate text-sm font-bold text-ink">{me.user.name}</span><span className="block truncate text-xs text-muted">{me.user.email}</span></span></div>}
    <button onClick={logout} className="btn-ghost w-full"><LogOut size={17}/>Sign out</button>
   </div></div>;
 return <div className="min-h-screen bg-paper lg:flex">
  <aside className="sticky top-0 hidden h-screen w-[272px] shrink-0 border-r border-line bg-white lg:block">{sidebar}</aside>
  {open&&<div className="fixed inset-0 z-[90] lg:hidden"><div className="absolute inset-0 bg-ink/50" onClick={()=>setOpen(false)}/>
   <aside className="absolute left-0 top-0 h-full w-[300px] max-w-[86vw] bg-white shadow-lift">{sidebar}</aside></div>}
  <div className="min-w-0 flex-1">
   <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-line bg-white/95 px-4 backdrop-blur sm:px-6">
    <button className="rounded-xl border border-line p-2 lg:hidden" onClick={()=>setOpen(true)} aria-label="Open navigation"><Menu size={20}/></button>
    <div className="lg:hidden"><Logo href={`/${role}`}/></div>
    <div className="relative ml-auto hidden max-w-sm flex-1 md:block">
     <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"/>
     <input aria-label="Search donations" placeholder="Search donations…" className="field !py-2 !pl-10"
      onKeyDown={e=>{if(e.key==='Enter'){const q=e.currentTarget.value.trim();router.push(role==='welfare'?`/welfare/browse?q=${encodeURIComponent(q)}`:role==='donor'?`/donor/donations?q=${encodeURIComponent(q)}`:`/admin/donations?q=${encodeURIComponent(q)}`);}}}/>
    </div>
    <Link href={notifHref} className="relative ml-auto rounded-xl border border-line bg-white p-2.5 text-ink hover:text-brand-dark md:ml-0" aria-label="Notifications">
     <Bell size={19}/>{me?.unreadNotifications>0&&<span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[11px] font-bold text-white">{me.unreadNotifications}</span>}
    </Link>
    <Link href="/" className="btn-ghost hidden !py-2 md:inline-flex">View site</Link>
   </header>
   <main className="mx-auto w-full max-w-[1240px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
    {role==='welfare'&&me?.organization&&me.organization.verificationStatus!=='approved'&&
     <div className="mb-6 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-900">
      <ShieldAlert size={19} className="mt-0.5 shrink-0"/>
      <p><strong>Verification {me.organization.verificationStatus}.</strong> You can browse available food now. Requesting food unlocks after an admin approves your organization. Keep your organization profile complete to speed up review.</p></div>}
    {loading?<div className="space-y-4"><div className="skeleton h-10 w-64"/><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[1,2,3,4].map(i=><div key={i} className="skeleton h-36"/>)}</div></div>:children}
   </main>
  </div></div>;
}
