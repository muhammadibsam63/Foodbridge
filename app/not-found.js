import Link from 'next/link';
import Logo from '@/components/layout/Logo.jsx';
export default function NotFound(){
 return <main className="flex min-h-screen flex-col items-center justify-center bg-paper px-4 text-center">
  <Logo/>
  <h1 className="mt-10 font-display text-6xl font-extrabold text-brand-dark">404</h1>
  <p className="mt-3 max-w-md text-muted">This page could not be found. The food, however, is still out there waiting to be rescued.</p>
  <div className="mt-7 flex gap-2"><Link href="/" className="btn-primary">Go home</Link>
  <Link href="/available-food" className="btn-ghost">Available food</Link></div>
 </main>;
}
