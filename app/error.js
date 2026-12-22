'use client';
import Link from 'next/link';
export default function ErrorPage({reset}){
 return <main className="flex min-h-screen flex-col items-center justify-center bg-paper px-4 text-center">
  <h1 className="font-display text-3xl font-extrabold text-ink">Something went wrong</h1>
  <p className="mt-3 max-w-md text-muted">Please try again. If the problem continues, contact support.</p>
  <div className="mt-7 flex gap-2"><button onClick={reset} className="btn-primary">Try again</button>
  <Link href="/" className="btn-ghost">Go home</Link></div>
 </main>;
}
