import {Suspense} from 'react';
import MyDonations from '@/components/dashboard/MyDonations.jsx';
import {SkeletonCards} from '@/components/ui/index.jsx';
export const metadata={title:'My Donations'};
export default function Page(){return <Suspense fallback={<SkeletonCards count={6}/>}><MyDonations/></Suspense>;}
