import Link from 'next/link';
export default function Logo({href='/',light=false}){
 return <Link href={href} className="flex items-center gap-2.5" aria-label="FoodBridge home">
  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-white shadow-card">
   <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 17c3-5 6-7.5 9-7.5S18 12 21 17" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/><path d="M3 17h18M6.5 17v-3.2M12 17V9.5M17.5 17v-3.2" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/><path d="M12 9.5C12 7 13.6 5.4 16 5c.2 2.6-1.2 4.3-4 4.5Z" fill="currentColor"/></svg>
  </span>
  <span className="leading-none"><span className={`font-display text-[19px] font-extrabold tracking-tight ${light?'text-white':'text-ink'}`}>FOOD<span className="text-brand">BRIDGE</span></span>
  <span className={`mt-0.5 block whitespace-nowrap text-[9px] font-semibold uppercase tracking-[.12em] ${light?'text-white/70':'text-muted'}`}>Rescue · Reduce · Feed Hope</span></span>
 </Link>;
}
