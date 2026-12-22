import DonationDetail from '@/components/public/DonationDetail.jsx';
export const metadata={title:'Food Details'};
export default async function Page({params}){
 const {id}=await params;
 return <DonationDetail id={id} backHref="/welfare/browse" backLabel="Back to browse food" requestMode/>;
}
