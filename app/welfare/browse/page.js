import {Suspense} from 'react';
import BrowseFood from '@/components/public/BrowseFood.jsx';
import {PageHeader,SkeletonCards} from '@/components/ui/index.jsx';
export const metadata={title:'Browse Available Food'};
export default function Page(){
 return <div><PageHeader breadcrumb="Welfare Portal" title="Browse available food"
  subtitle="Search live donations by category, Karachi area and quantity. Exact pickup addresses are shared after donor acceptance."/>
 <Suspense fallback={<SkeletonCards count={6}/>}><BrowseFood detailBase="/welfare/food" showQuantityFilter/></Suspense></div>;
}
