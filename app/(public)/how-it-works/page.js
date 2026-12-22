import Link from 'next/link';
import {ClipboardList,Search,HeartHandshake,KeyRound,ShieldCheck,Sparkles,ArrowRight,Building2,HandHeart} from 'lucide-react';
import PageHero from '@/components/public/PageHero.jsx';
import Reveal from '@/components/public/Reveal.jsx';
export const metadata={title:'How It Works'};
const STEPS=[
 [ClipboardList,'1 · List the food','A donor creates a listing with quantity, category, preparation time, storage conditions, pickup window and approximate Karachi area. AI can help write a clear description — the donor always reviews it first.'],
 [Building2,'2 · Organizations are verified','Welfare organizations register and an admin reviews them. Only verified organizations can request food, which keeps the network trusted.'],
 [Search,'3 · Browse and request','Verified organizations search by category, area and quantity. Smart matching ranks suitable donations by distance, category fit and capacity — with reasons shown.'],
 [HeartHandshake,'4 · Donor decides','The donor accepts or declines each request. Accepted quantities are reserved atomically, so the same food can never be promised twice.'],
 [KeyRound,'5 · Verified pickup','The organization receives a one-time 6-digit pickup code and the exact address. The code is verified at pickup, expires, and cannot be reused.'],
 [ShieldCheck,'6 · Recorded impact','Every step is logged. Donors, organizations and admins see real statistics from the database — never invented numbers.'],
];
export default function HowItWorksPage(){
 return <><PageHero eyebrow="How It Works" title="A clear path from surplus to served" subtitle="Six accountable steps connect Karachi's surplus food with verified welfare organizations."/>
 <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
  <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
   {STEPS.map(([Icon,t,s],i)=><Reveal key={t} delay={(i%3)*0.07}>
    <div className="card h-full p-6 transition hover:-translate-y-1 hover:shadow-lift">
     <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-white"><Icon size={22}/></span>
     <h2 className="mt-5 font-display text-lg font-bold text-ink">{t}</h2>
     <p className="mt-2 text-sm leading-relaxed text-muted">{s}</p></div></Reveal>)}
  </div>
  <Reveal><div className="card mt-10 flex flex-col items-start gap-4 p-7 sm:flex-row sm:items-center">
   <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-mint text-brand-dark"><Sparkles size={22}/></span>
   <div className="flex-1"><h2 className="font-display text-lg font-bold text-ink">Where AI helps — and where it does not</h2>
   <p className="mt-1 text-sm leading-relaxed text-muted">AI (Gemini primary, OpenRouter secondary) assists with descriptions, platform questions and educational safety guidance. Matching rankings and all statistics come from real database records. AI never invents availability and never certifies food as safe.</p></div>
   <Link href="/register" className="btn-primary shrink-0">Get Started <ArrowRight size={16}/></Link></div></Reveal>
 </section></>;
}
