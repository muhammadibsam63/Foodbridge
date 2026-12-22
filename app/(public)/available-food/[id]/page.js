import DonationDetail from '@/components/public/DonationDetail.jsx';
export const metadata={title:'Donation Details'};
export default async function Page({params}){
 const {id}=await params;
 return <section className="mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6 lg:px-8"><DonationDetail id={id}/></section>;
}
