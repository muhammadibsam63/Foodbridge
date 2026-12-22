import Reveal from './Reveal.jsx';
export default function PageHero({eyebrow,title,subtitle}){
 return <section className="relative overflow-hidden bg-paper">
  <div className="pointer-events-none absolute -right-32 -top-32 h-80 w-80 rounded-full bg-brand-mint/70"/>
  <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-14 sm:px-6 lg:px-8">
   <Reveal><p className="text-sm font-bold uppercase tracking-widest text-brand">{eyebrow}</p>
   <h1 className="mt-3 max-w-3xl font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">{title}</h1>
   {subtitle&&<p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">{subtitle}</p>}</Reveal>
  </div></section>;
}
