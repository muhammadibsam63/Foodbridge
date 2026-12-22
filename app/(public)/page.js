import Link from 'next/link';
import Image from 'next/image';
import {ArrowRight,HeartHandshake,Search,ShieldCheck,Sparkles,PackageCheck,ClipboardList,KeyRound,MapPin,Users,Leaf,Building2,HandHeart,CircleCheck} from 'lucide-react';
import {connectDB} from '@/lib/mongodb.js';
import {Donation,User,WelfareOrganization} from '@/models/index.js';
import {serializeDonation} from '@/services/serializers.js';
import DonationCard from '@/components/public/DonationCard.jsx';
import Reveal,{CountUp} from '@/components/public/Reveal.jsx';
export const dynamic='force-dynamic';
async function getData(){
 try{
  await connectDB();
  const [featured,completed,active,donors,orgs,sample]=await Promise.all([
   Donation.find({status:{$in:['Available','Requested','Accepted']}}).populate('donor','name').sort({createdAt:-1}).limit(6).lean(),
   Donation.find({status:'Completed'}).select('quantity unit').lean(),
   Donation.countDocuments({status:{$in:['Available','Requested','Accepted','Ready for Pickup']}}),
   User.countDocuments({role:'donor',status:'active'}),
   WelfareOrganization.countDocuments({verificationStatus:'approved'}),
   Donation.countDocuments({isSample:true}),
  ]);
  return{featured:featured.map(d=>serializeDonation(d)),completed:completed.length,servings:completed.filter(d=>d.unit==='servings').reduce((s,d)=>s+d.quantity,0),active,donors,orgs,includesSample:sample>0};
 }catch{return{featured:[],completed:0,servings:0,active:0,donors:0,orgs:0,includesSample:false};}
}
const STEPS=[
 {icon:ClipboardList,title:'Donor lists surplus food',text:'Restaurants, caterers, bakeries and households publish quantity, preparation time, storage and a pickup window.'},
 {icon:Search,title:'Verified organizations request',text:'Admin-verified welfare organizations browse by Karachi area and category, then request what they can distribute.'},
 {icon:HeartHandshake,title:'Donor approves the request',text:'The donor reviews each request and accepts or declines. Accepted quantities are reserved atomically — no double-booking.'},
 {icon:KeyRound,title:'Pickup verified by code',text:'A one-time 6-digit code confirms collection. It expires, works once, and every step is recorded.'},
];
const FAQS=[
 ['Who can donate food?','Anyone in Karachi — individuals, restaurants, hotels, bakeries, caterers and grocers. Create a donor account and list surplus food with honest preparation and storage details.'],
 ['How are welfare organizations verified?','Every organization is reviewed by a FoodBridge admin before it can request food. Unverified organizations can browse, but requesting stays locked until approval.'],
 ['Does FoodBridge certify food as safe?','No. FoodBridge never certifies food as safe. Listings show preparation time, storage conditions and expiry where supplied, and our AI gives educational guidance only. Final judgement rests with the donor and the collecting organization.'],
 ['Is my exact address public?','No. Public listings show only the approximate Karachi area. The precise pickup address is shared only with the accepted organization.'],
 ['What does the AI do?','The AI assistant answers platform questions, helps donors write clear descriptions, gives food-safety guidance, and explains smart matching. Rankings themselves are calculated from real database records — the AI never invents availability.'],
];
export default async function HomePage(){
 const data=await getData();
 return <>
 {/* HERO */}
 <section className="relative overflow-hidden bg-paper">
  <div className="pointer-events-none absolute -right-40 -top-40 h-[480px] w-[480px] rounded-full bg-brand-mint/70"/>
  <div className="pointer-events-none absolute -left-52 top-72 h-80 w-80 rounded-full bg-brand-mint/50"/>
  <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-2 lg:px-8 lg:pb-24 lg:pt-20">
   <div>
    <Reveal><span className="chip bg-white text-brand-dark ring-line shadow-card"><MapPin size={14}/> Karachi, Pakistan · Food Rescue Platform</span></Reveal>
    <Reveal delay={0.08}><h1 className="mt-6 font-display text-[42px] font-extrabold leading-[1.05] tracking-tight text-ink sm:text-6xl">Good Food Deserves a <span className="text-brand">Better Destination.</span></h1></Reveal>
    <Reveal delay={0.16}><p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">Connecting surplus food with communities that need it most. Together, we can reduce waste and create meaningful impact across Karachi.</p></Reveal>
    <Reveal delay={0.24}><div className="mt-8 flex flex-wrap gap-3">
     <Link href="/register/donor" className="btn-primary !px-6 !py-3.5 !text-base">Donate Food <ArrowRight size={19}/></Link>
     <Link href="/available-food" className="btn-ghost !px-6 !py-3.5 !text-base">Explore Donations</Link>
    </div>
    <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-muted">
     <span className="flex items-center gap-1.5"><ShieldCheck size={16} className="text-brand"/>Verified organizations</span>
     <span className="flex items-center gap-1.5"><KeyRound size={16} className="text-brand"/>Secure pickup codes</span>
     <span className="flex items-center gap-1.5"><Sparkles size={16} className="text-brand"/>AI-assisted matching</span>
    </div></Reveal>
   </div>
   <Reveal delay={0.15} y={36}>
    <div className="relative">
     <div className="relative aspect-[4/3.4] overflow-hidden rounded-[28px] shadow-lift sm:aspect-[4/3]">
      <Image src="https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=1600&q=80" alt="Volunteers packing food donations for distribution" fill priority sizes="(max-width:1024px) 100vw, 640px" className="object-cover"/>
     </div>
     <div className="card absolute -left-3 bottom-8 flex items-center gap-3 px-4 py-3 sm:-left-6">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-mint text-brand-dark"><PackageCheck size={20}/></span>
      <span><span className="block font-display text-lg font-extrabold leading-none text-ink"><CountUp value={data.completed}/></span><span className="text-xs font-medium text-muted">donations completed</span></span>
     </div>
     <div className="card absolute -right-2 top-6 flex items-center gap-3 px-4 py-3 sm:-right-4">
      <span className="relative flex h-3 w-3"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-60"/><span className="relative inline-flex h-3 w-3 rounded-full bg-brand"/></span>
      <span><span className="block font-display text-lg font-extrabold leading-none text-ink"><CountUp value={data.active}/></span><span className="text-xs font-medium text-muted">active listings now</span></span>
     </div>
    </div>
   </Reveal>
  </div>
 </section>
 {/* STATS */}
 <section className="border-y border-line bg-white">
  <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-4 py-12 sm:px-6 lg:grid-cols-4 lg:px-8">
   {[[data.completed,'Donations completed','Recorded in the database'],[data.servings,'Servings distributed','From completed donations'],[data.orgs,'Verified organizations','Approved by admin review'],[data.donors,'Active donors','Sharing surplus across Karachi']].map(([v,label,sub],i)=>(
    <Reveal key={label} delay={i*0.07}><div className="text-center lg:text-left">
     <p className="font-display text-4xl font-extrabold tabular-nums text-brand-dark"><CountUp value={v}/></p>
     <p className="mt-1.5 font-semibold text-ink">{label}</p><p className="text-sm text-muted">{sub}</p></div></Reveal>))}
  </div>
  {data.includesSample&&<p className="pb-6 text-center text-xs text-muted">Demo environment: figures include clearly labelled sample records seeded for demonstration.</p>}
 </section>
 {/* HOW IT WORKS */}
 <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
  <Reveal><div className="mx-auto max-w-2xl text-center">
   <p className="text-sm font-bold uppercase tracking-widest text-brand">How FoodBridge Works</p>
   <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">From surplus to served, in four steps</h2>
   <p className="mt-3 text-muted">A clear, accountable workflow — every request, approval and pickup is recorded.</p></div></Reveal>
  <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
   {STEPS.map((s,i)=><Reveal key={s.title} delay={i*0.08}>
    <div className="card group relative h-full p-6 transition hover:-translate-y-1 hover:shadow-lift">
     <span className="absolute right-5 top-4 font-display text-4xl font-extrabold text-brand-mint">0{i+1}</span>
     <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-white"><s.icon size={22}/></span>
     <h3 className="mt-5 font-display text-lg font-bold text-ink">{s.title}</h3>
     <p className="mt-2 text-sm leading-relaxed text-muted">{s.text}</p></div></Reveal>)}
  </div>
  <div className="mt-10 text-center"><Link href="/how-it-works" className="btn-ghost">See the full workflow <ArrowRight size={16}/></Link></div>
 </section>
 {/* FEATURED */}
 <section className="bg-brand-soft/70 py-20">
  <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
   <Reveal><div className="flex flex-wrap items-end justify-between gap-4">
    <div><p className="text-sm font-bold uppercase tracking-widest text-brand">Available Now</p>
    <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Featured food donations</h2>
    <p className="mt-2 max-w-xl text-muted">Live listings from the FoodBridge database. Exact pickup addresses are shared only after a donor accepts a request.</p></div>
    <Link href="/available-food" className="btn-primary">Browse all food <ArrowRight size={17}/></Link></div></Reveal>
   {data.featured.length?<div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
    {data.featured.map((d,i)=><Reveal key={d.id} delay={(i%3)*0.07}><DonationCard donation={d}/></Reveal>)}
   </div>:<div className="card mt-10 px-6 py-14 text-center"><p className="font-display text-lg font-bold text-ink">No active listings right now</p><p className="mt-1 text-sm text-muted">Be the first to share surplus food in Karachi today.</p><Link href="/register/donor" className="btn-primary mt-5">Donate Food</Link></div>}
  </div>
 </section>
 {/* MISSION + AI */}
 <section className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8">
  <Reveal><div className="relative aspect-[4/3] overflow-hidden rounded-[28px] shadow-lift">
   <Image src="https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=1400&q=80" alt="Hands sharing food with the community" fill sizes="(max-width:1024px) 100vw, 620px" className="object-cover"/></div></Reveal>
  <div>
   <Reveal><p className="text-sm font-bold uppercase tracking-widest text-brand">Our Mission</p>
   <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Karachi wastes food. Karachi also goes hungry. We bridge that gap.</h2>
   <p className="mt-4 leading-relaxed text-muted">Every day, weddings, restaurants and households in Karachi throw away edible food while families in Lyari, Korangi, Malir and Orangi struggle for their next meal. FoodBridge gives surplus a safe, dignified route to verified welfare organizations — quickly, transparently, and with dignity for everyone involved.</p></Reveal>
   <div className="mt-8 space-y-4">
    {[[Leaf,'Less waste, lower emissions','Rescued food stays out of landfill and feeds people instead.'],[Users,'Dignity through verified partners','Food reaches communities through trusted, admin-verified organizations.'],[ShieldCheck,'Safety first, honestly','Preparation time, storage and expiry are shown on every listing. We never label unverified food as certified safe.']].map(([Icon,t,s],i)=>(
     <Reveal key={t} delay={i*0.07}><div className="flex gap-4"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-mint text-brand-dark"><Icon size={20}/></span>
      <span><span className="block font-bold text-ink">{t}</span><span className="text-sm text-muted">{s}</span></span></div></Reveal>))}
   </div>
  </div>
 </section>
 <section className="bg-brand-deep py-20 text-white">
  <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
   <Reveal><div className="mx-auto max-w-2xl text-center">
    <span className="chip bg-white/10 text-brand-mint ring-white/20"><Sparkles size={14}/> AI-Powered Platform</span>
    <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Smart help, grounded in real data</h2>
    <p className="mt-3 text-white/75">AI (Google Gemini, with OpenRouter as a secondary provider) powers assistance — while rankings and statistics always come from the live database. The AI never invents availability and never certifies food as safe.</p></div></Reveal>
   <div className="mt-12 grid gap-5 md:grid-cols-3">
    {[['AI Food Assistant','Answers questions about donating, registration and pickups — in basic, clear English. Try the “Ask AI” button.'],
      ['Smart Donation Matching','Verified organizations are ranked by distance, category fit and capacity, with clear reasons for every recommendation.'],
      ['Description & Safety Guidance','Donors get help writing clear listings, plus educational safety flags when preparation or storage details look concerning.']].map(([t,s],i)=>(
     <Reveal key={t} delay={i*0.08}><div className="h-full rounded-3xl border border-white/10 bg-white/5 p-6 transition hover:bg-white/10">
      <Sparkles className="text-brand-mint" size={24}/><h3 className="mt-4 font-display text-lg font-bold">{t}</h3><p className="mt-2 text-sm leading-relaxed text-white/75">{s}</p></div></Reveal>))}
   </div>
  </div>
 </section>
 {/* BENEFITS */}
 <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
  <div className="grid gap-5 lg:grid-cols-2">
   <Reveal><div className="card h-full p-8">
    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-white"><HandHeart size={22}/></span>
    <h3 className="mt-5 font-display text-2xl font-extrabold text-ink">For Donors</h3>
    <ul className="mt-4 space-y-3 text-[15px] text-muted">
     {['List surplus in minutes with AI-assisted descriptions','Approve every request yourself — full control','One-time pickup codes prevent misuse','See your real impact: servings rescued, pickups completed'].map(x=><li key={x} className="flex gap-2.5"><CircleCheck size={19} className="mt-0.5 shrink-0 text-brand"/>{x}</li>)}
    </ul><Link href="/register/donor" className="btn-primary mt-7">Start Donating <ArrowRight size={16}/></Link></div></Reveal>
   <Reveal delay={0.08}><div className="card h-full p-8">
    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-dark text-white"><Building2 size={22}/></span>
    <h3 className="mt-5 font-display text-2xl font-extrabold text-ink">For Welfare Organizations</h3>
    <ul className="mt-4 space-y-3 text-[15px] text-muted">
     {['Browse live food by area, category and quantity','Smart recommendations matched to your capacity','Verified status builds donor trust','Track requests, pickups and distribution history'].map(x=><li key={x} className="flex gap-2.5"><CircleCheck size={19} className="mt-0.5 shrink-0 text-brand"/>{x}</li>)}
    </ul><Link href="/register/welfare" className="btn-dark mt-7">Register Your Organization <ArrowRight size={16}/></Link></div></Reveal>
  </div>
 </section>
 {/* FAQ */}
 <section className="bg-white py-20">
  <div className="mx-auto max-w-3xl px-4 sm:px-6">
   <Reveal><div className="text-center"><p className="text-sm font-bold uppercase tracking-widest text-brand">Questions</p>
   <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink">Frequently asked questions</h2></div></Reveal>
   <div className="mt-10 space-y-3">
    {FAQS.map(([q,a],i)=><Reveal key={q} delay={i*0.04}>
     <details className="group rounded-2xl border border-line bg-paper px-5 py-4 open:bg-brand-soft/60">
      <summary className="cursor-pointer list-none font-display font-bold text-ink marker:hidden">{q}</summary>
      <p className="mt-2.5 text-sm leading-relaxed text-muted">{a}</p></details></Reveal>)}
   </div>
  </div>
 </section>
 {/* CTA */}
 <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
  <Reveal><div className="relative overflow-hidden rounded-[32px] bg-brand px-6 py-14 text-center text-white sm:px-12">
   <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10"/>
   <div className="pointer-events-none absolute -bottom-32 -left-16 h-72 w-72 rounded-full bg-brand-dark/40"/>
   <h2 className="relative font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Rescue Food. Reduce Waste. Feed Hope.</h2>
   <p className="relative mx-auto mt-3 max-w-xl text-white/85">Join Karachi&apos;s food rescue movement today — as a donor with surplus to share, or a welfare organization ready to distribute it.</p>
   <div className="relative mt-8 flex flex-wrap justify-center gap-3">
    <Link href="/register/donor" className="btn bg-white !px-6 !py-3.5 !text-base text-brand-dark hover:bg-brand-mint">Donate Food</Link>
    <Link href="/register/welfare" className="btn border border-white/50 !px-6 !py-3.5 !text-base text-white hover:bg-white/10">Register Organization</Link>
   </div></div></Reveal>
 </section>
 </>;
}
