'use client';
import {useEffect,useState,use} from 'react';
import DonationForm from '@/components/forms/DonationForm.jsx';
import {api,EmptyState} from '@/components/ui/index.jsx';
import Link from 'next/link';
export default function Page({params}){
 const {id}=use(params);
 const [donation,setDonation]=useState(null);const [error,setError]=useState('');
 useEffect(()=>{api(`/api/donations/${id}`).then(d=>setDonation(d.donation)).catch(e=>setError(e.message));},[id]);
 if(error)return <EmptyState title="Cannot edit this donation" message={error} action={<Link href="/donor/donations" className="btn-primary">Back to my donations</Link>}/>;
 if(!donation)return <div className="space-y-4"><div className="skeleton h-10 w-64"/><div className="skeleton h-96"/></div>;
 return <DonationForm existing={donation}/>;
}
