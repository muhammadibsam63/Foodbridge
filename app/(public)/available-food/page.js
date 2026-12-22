import {Suspense} from 'react';
import PageHero from '@/components/public/PageHero.jsx';
import BrowseFood from '@/components/public/BrowseFood.jsx';
import {SkeletonCards} from '@/components/ui/index.jsx';
export const metadata={title:'Available Food'};
export default function AvailableFoodPage(){
 return <><PageHero eyebrow="Available Food" title="Surplus food ready for rescue" subtitle="Live listings across Karachi. Public pages show the approximate area only — exact pickup details are shared with the accepted organization. FoodBridge never certifies food as safe; always check preparation time, storage and expiry."/>
 <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
  <Suspense fallback={<SkeletonCards count={6}/>}><BrowseFood/></Suspense>
 </section></>;
}
