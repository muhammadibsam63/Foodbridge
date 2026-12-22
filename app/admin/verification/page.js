import {Suspense} from 'react';
import AdminList from '@/components/dashboard/AdminList.jsx';
import {SkeletonList} from '@/components/ui/index.jsx';
export const metadata={title:'Verification'};
export default function Page(){return <Suspense fallback={<SkeletonList/>}><AdminList type="verification"/></Suspense>;}
