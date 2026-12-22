import Link from 'next/link';
import {Mail,MapPin,Heart} from 'lucide-react';
import Logo from './Logo.jsx';
export default function Footer(){
 return <footer className="bg-brand-deep text-white">
  <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
   <div><Logo light/><p className="mt-4 max-w-xs text-sm leading-relaxed text-white/75">Rescue Food. Reduce Waste. Feed Hope. Connecting surplus food with communities that need it most, across Karachi.</p></div>
   <div><h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white/90">Platform</h3>
    <ul className="space-y-2.5 text-sm text-white/75">
     <li><Link className="hover:text-white" href="/available-food">Available Food</Link></li>
     <li><Link className="hover:text-white" href="/how-it-works">How It Works</Link></li>
     <li><Link className="hover:text-white" href="/impact">Our Impact</Link></li>
     <li><Link className="hover:text-white" href="/about">About Us</Link></li></ul></div>
   <div><h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white/90">Get Involved</h3>
    <ul className="space-y-2.5 text-sm text-white/75">
     <li><Link className="hover:text-white" href="/register/donor">Donate Food</Link></li>
     <li><Link className="hover:text-white" href="/register/welfare">Register Your Organization</Link></li>
     <li><Link className="hover:text-white" href="/login">Sign In</Link></li>
     <li><Link className="hover:text-white" href="/contact">Contact Support</Link></li></ul></div>
   <div><h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white/90">Contact</h3>
    <ul className="space-y-3 text-sm text-white/75">
     <li className="flex gap-2.5"><MapPin size={17} className="shrink-0 text-brand-mint"/>Karachi, Sindh, Pakistan</li>
     <li className="flex gap-2.5"><Mail size={17} className="shrink-0 text-brand-mint"/><a className="hover:text-white" href="mailto:support@foodbridge.local">support@foodbridge.local</a></li>
     <li className="flex gap-2.5"><Heart size={17} className="shrink-0 text-brand-mint"/>Built for the people of Karachi.</li></ul></div>
  </div>
  <div className="border-t border-white/10"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-[13px] text-white/60 sm:px-6 lg:px-8">
   <p>© {new Date().getFullYear()} FOODBRIDGE. All rights reserved.</p>
   <p>FoodBridge never certifies food as safe — always check preparation time, storage and expiry.</p></div></div>
 </footer>;
}
