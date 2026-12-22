import Link from 'next/link';
import {HandHeart,Building2,ArrowRight,ShieldCheck} from 'lucide-react';
export const metadata={title:'Get Started'};
export default function RegisterPage(){
 return <div>
  <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink">Join FoodBridge</h1>
  <p className="mt-2 text-sm text-muted">Choose how you want to take part in Karachi&apos;s food rescue network.</p>
  <div className="mt-7 space-y-4">
   <Link href="/register/donor" className="card group flex items-start gap-4 p-6 transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-lift">
    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand text-white"><HandHeart size={22}/></span>
    <span className="flex-1"><span className="font-display text-lg font-bold text-ink">I want to donate food</span>
    <span className="mt-1 block text-sm leading-relaxed text-muted">Individuals, restaurants, hotels, bakeries, caterers and grocers with surplus food to share.</span></span>
    <ArrowRight className="mt-1 shrink-0 text-brand transition group-hover:translate-x-1"/></Link>
   <Link href="/register/welfare" className="card group flex items-start gap-4 p-6 transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-lift">
    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-dark text-white"><Building2 size={22}/></span>
    <span className="flex-1"><span className="font-display text-lg font-bold text-ink">We are a welfare organization</span>
    <span className="mt-1 block text-sm leading-relaxed text-muted">Trusts, foundations and community kitchens that collect and distribute food. Admin verification is required before requesting.</span></span>
    <ArrowRight className="mt-1 shrink-0 text-brand transition group-hover:translate-x-1"/></Link>
  </div>
  <p className="mt-6 flex gap-2 text-sm text-muted"><ShieldCheck size={17} className="mt-0.5 shrink-0 text-brand"/>Admin accounts are created by the platform team only — they cannot be self-registered.</p>
  <p className="mt-4 text-center text-sm text-muted">Already have an account? <Link href="/login" className="font-bold text-brand-dark hover:underline">Sign in</Link></p>
 </div>;
}
