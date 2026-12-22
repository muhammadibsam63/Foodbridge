import {NextResponse} from 'next/server';
import {connectDB} from '@/lib/mongodb.js';
import {Donation,User,WelfareOrganization,DonationRequest} from '@/models/index.js';
export async function GET(){
 await connectDB();
 const [completed,active,donors,orgs,sampleCount,total]=await Promise.all([
  Donation.find({status:'Completed'}).select('quantity unit category area createdAt').lean(),
  Donation.countDocuments({status:{$in:['Available','Requested','Accepted','Ready for Pickup']}}),
  User.countDocuments({role:'donor',status:'active'}),
  WelfareOrganization.countDocuments({verificationStatus:'approved'}),
  Donation.countDocuments({isSample:true}),
  Donation.countDocuments({}),
 ]);
 const servings=completed.reduce((s,d)=>s+(d.unit==='servings'?d.quantity:0),0);
 const totalQuantity=completed.reduce((s,d)=>s+d.quantity,0);
 const months={};
 for(const d of completed){const k=new Date(d.createdAt).toISOString().slice(0,7);months[k]=(months[k]||0)+1;}
 const monthly=Object.entries(months).sort().slice(-8).map(([month,count])=>({month:new Date(month+'-02').toLocaleDateString('en-GB',{month:'short',year:'2-digit'}),completed:count}));
 const cats={};for(const d of completed)cats[d.category]=(cats[d.category]||0)+1;
 const areas={};for(const d of completed)areas[d.area]=(areas[d.area]||0)+1;
 const requestsCompleted=await DonationRequest.countDocuments({status:'Completed'});
 return NextResponse.json({stats:{completedDonations:completed.length,activeDonations:active,activeDonors:donors,verifiedOrganizations:orgs,servingsDistributed:servings,totalQuantityDistributed:totalQuantity,completedPickups:requestsCompleted,totalDonations:total},monthly,categories:Object.entries(cats).map(([name,value])=>({name,value})),areas:Object.entries(areas).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([name,value])=>({name,value})),includesSampleData:sampleCount>0,sampleCount});
}
