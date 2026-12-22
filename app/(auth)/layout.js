import Link from 'next/link';
import Image from 'next/image';
import Logo from '@/components/layout/Logo.jsx';
export default function AuthLayout({children}){
 return <div className="grid min-h-screen lg:grid-cols-2">
  <div className="relative hidden overflow-hidden bg-brand-deep lg:block">
   <Image src="https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=1600&q=80" alt="Volunteers packing food donations" fill sizes="50vw" className="object-cover opacity-50"/>
   <div className="relative flex h-full flex-col justify-between p-12 text-white">
    <Logo light/>
    <div><h2 className="max-w-md font-display text-4xl font-extrabold leading-tight">Good Food Deserves a Better Destination.</h2>
     <p className="mt-4 max-w-md text-white/85">Join Karachi&apos;s food rescue network — donors, verified welfare organizations and the communities they serve.</p>
     <p className="mt-6 text-sm font-bold uppercase tracking-widest text-brand-mint">Rescue Food · Reduce Waste · Feed Hope</p></div>
    <p className="text-sm text-white/70">Exact pickup addresses stay private until a request is accepted.</p>
   </div></div>
  <div className="flex flex-col bg-paper">
   <div className="flex items-center justify-between px-5 py-5 sm:px-8"><div className="lg:hidden"><Logo/></div><span className="hidden lg:block"/>
    <Link href="/" className="text-sm font-semibold text-brand-dark hover:text-brand">← Back to website</Link></div>
   <main className="flex flex-1 items-start justify-center px-4 pb-14 pt-4 sm:px-8 lg:items-center lg:pt-0">
    <div className="w-full max-w-[520px]">{children}</div></main>
  </div></div>;
}
