import Image from 'next/image';
import Link from 'next/link';
import {Target,Eye,Trash2,HeartHandshake,Workflow,ShieldCheck,ArrowRight} from 'lucide-react';
import PageHero from '@/components/public/PageHero.jsx';
import Reveal from '@/components/public/Reveal.jsx';
export const metadata={title:'About'};
const CARDS=[
 [Target,'Our Mission','To rescue surplus food across Karachi and deliver it — safely, quickly and with dignity — to the communities that need it most.'],
 [Eye,'Our Vision','A Karachi where no edible food is wasted while people go hungry, and where sharing surplus is a normal part of city life.'],
 [Trash2,'The Food Wastage Problem','Weddings, restaurants, bakeries and households discard large amounts of edible food every day, while food insecurity remains widespread. The food exists — the connection is missing.'],
 [HeartHandshake,'Social Impact','Every rescued meal reduces landfill waste, lowers emissions, saves welfare organizations money, and puts real food on real tables.'],
 [Workflow,'Platform Workflow','Donors list surplus with preparation and storage details. Verified organizations request. Donors approve. A one-time code verifies pickup. Admins keep the network trusted.'],
 [ShieldCheck,'Our Commitment to Food Safety','We show preparation time, storage conditions and expiry on every listing, flag concerning details, and never present unverified food as certified safe.'],
];
export default function AboutPage(){
 return <><PageHero eyebrow="About FoodBridge" title="Bridging surplus and need in Karachi" subtitle="FoodBridge is a social-impact platform connecting food donors with verified welfare organizations — with accountable workflows, smart matching and honest food-safety guidance."/>
 <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
  <Reveal><div className="relative aspect-[21/9] overflow-hidden rounded-[28px] shadow-lift">
   <Image src="https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?auto=format&fit=crop&w=1800&q=80" alt="Community members sharing a meal together" fill sizes="100vw" className="object-cover"/></div></Reveal>
  <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
   {CARDS.map(([Icon,t,s],i)=><Reveal key={t} delay={(i%3)*0.07}>
    <div className="card h-full p-6 transition hover:-translate-y-1 hover:shadow-lift">
     <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-mint text-brand-dark"><Icon size={22}/></span>
     <h2 className="mt-5 font-display text-lg font-bold text-ink">{t}</h2>
     <p className="mt-2 text-sm leading-relaxed text-muted">{s}</p></div></Reveal>)}
  </div>
  <Reveal><div className="mt-12 rounded-[28px] bg-brand-deep px-6 py-12 text-center text-white sm:px-12">
   <h2 className="font-display text-3xl font-extrabold">Rescue Food. Reduce Waste. Feed Hope.</h2>
   <p className="mx-auto mt-3 max-w-xl text-white/80">Whether you have surplus to share or a community to feed, there is a place for you on FoodBridge.</p>
   <div className="mt-7 flex flex-wrap justify-center gap-3">
    <Link href="/register/donor" className="btn bg-white !px-6 !py-3 text-brand-dark hover:bg-brand-mint">Donate Food <ArrowRight size={16}/></Link>
    <Link href="/available-food" className="btn border border-white/50 !px-6 !py-3 text-white hover:bg-white/10">Explore Donations</Link>
   </div></div></Reveal>
 </section></>;
}
