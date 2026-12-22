import DonorDonationDetail from '@/components/dashboard/DonorDonationDetail.jsx';
export const metadata={title:'Donation Details'};
export default async function Page({params}){
 const {id}=await params;
 return <DonorDonationDetail id={id}/>;
}
