'use client';
import Link from 'next/link';
import Image from 'next/image';
import {MapPin,Clock,Package,ArrowRight} from 'lucide-react';
import {Badge} from '@/components/ui/index.jsx';
import {fmtDate} from '@/lib/utils.js';
import {CATEGORY_IMAGES} from '@/lib/constants.js';
export default function DonationCard({donation,href}){
 const d=donation;
 const link=href||`/available-food/${d.id}`;
 return <article className="card group flex flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-lift">
  <div className="relative aspect-[16/10] overflow-hidden bg-brand-mint">
   <Image src={d.imageUrl||CATEGORY_IMAGES[d.category]} alt={d.title} fill sizes="(max-width:768px) 100vw, 400px" className="object-cover transition duration-500 group-hover:scale-105"/>
   <div className="absolute left-3 top-3 flex gap-1.5"><Badge status={d.status}>{d.status}</Badge>
   {d.isSample&&<span className="chip bg-white/95 text-ink ring-line">Sample listing</span>}</div>
   <span className="absolute bottom-3 right-3 rounded-full bg-ink/80 px-2.5 py-1 text-xs font-bold text-white">{d.remainingQuantity} {d.unit} left</span>
  </div>
  <div className="flex flex-1 flex-col p-5">
   <p className="text-xs font-bold uppercase tracking-wider text-brand">{d.category}</p>
   <h3 className="mt-1.5 line-clamp-2 font-display text-[17px] font-bold leading-snug text-ink">{d.title}</h3>
   <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">{d.description}</p>
   <div className="mt-4 space-y-1.5 text-[13px] text-muted">
    <p className="flex items-center gap-2"><MapPin size={15} className="text-brand"/>{d.area}, Karachi <span className="text-muted/70">(approx. area)</span></p>
    <p className="flex items-center gap-2"><Package size={15} className="text-brand"/>{d.quantity} {d.unit} total{d.reservedQuantity>0?` · ${d.reservedQuantity} reserved`:''}</p>
    <p className="flex items-center gap-2"><Clock size={15} className="text-brand"/>Collect by {fmtDate(d.pickupUntil)}</p>
   </div>
   <Link href={link} className="btn-soft mt-5 w-full">View details <ArrowRight size={16}/></Link>
  </div></article>;
}
