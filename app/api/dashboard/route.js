import {NextResponse} from 'next/server';
import {connectDB} from '@/lib/mongodb.js';
import {Donation,DonationRequest,User,WelfareOrganization,ActivityLog} from '@/models/index.js';
import {requireUser} from '@/lib/permissions.js';
import {serializeDonation,serializeRequest} from '@/services/serializers.js';
import {rankDonationsForOrg} from '@/services/matching.js';
function monthlySeries(donations){
 const map={};
 for(let i=5;i>=0;i--){const d=new Date();d.setMonth(d.getMonth()-i);map[d.toISOString().slice(0,7)]=0;}
 for(const d of donations){const k=new Date(d.createdAt).toISOString().slice(0,7);if(k in map)map[k]++;}
 return Object.entries(map).map(([k,v])=>({month:new Date(k+'-02').toLocaleDateString('en-GB',{month:'short'}),donations:v}));
}
export async function GET(){
 const auth=await requireUser();if(auth.error)return auth.error;
 await connectDB();const user=auth.user;
 if(user.role==='donor'){
  const mine=await Donation.find({donor:user._id}).sort({createdAt:-1}).lean();
  const pending=await DonationRequest.countDocuments({donor:user._id,status:'Pending'});
  const recentRequests=await DonationRequest.find({donor:user._id}).populate('donation').populate('organization','organizationName area').sort({createdAt:-1}).limit(5).lean();
  return NextResponse.json({role:'donor',stats:{total:mine.length,active:mine.filter(d=>['Available','Requested','Accepted','Ready for Pickup'].includes(d.status)).length,completed:mine.filter(d=>d.status==='Completed').length,pendingRequests:pending},chart:monthlySeries(mine),recentDonations:mine.slice(0,5).map(d=>serializeDonation(d,{includeAddress:true})),recentRequests:recentRequests.map(r=>serializeRequest(r,{includeAddress:true}))});
 }
 if(user.role==='welfare'){
  const org=await WelfareOrganization.findOne({user:user._id}).lean();
  const reqs=org?await DonationRequest.find({organization:org._id}).populate('donation').populate('organization','organizationName area').sort({createdAt:-1}).lean():[];
  const available=await Donation.find({status:{$in:['Available','Requested','Accepted']},pickupUntil:{$gt:new Date()}}).populate('donor','name').sort({createdAt:-1}).limit(30).lean();
  const recommendations=org?rankDonationsForOrg(org,available).slice(0,4).map(r=>({donation:serializeDonation(r.donation),score:r.score,distanceKm:r.distanceKm,reasons:r.reasons})):[];
  return NextResponse.json({role:'welfare',organization:org?{id:String(org._id),organizationName:org.organizationName,area:org.area,verificationStatus:org.verificationStatus,capacityPerDay:org.capacityPerDay}:null,
   stats:{total:reqs.length,approved:reqs.filter(r=>['Accepted','Ready for Pickup'].includes(r.status)).length,completed:reqs.filter(r=>r.status==='Completed').length,pending:reqs.filter(r=>r.status==='Pending').length},
   chart:monthlySeries(reqs),recentRequests:reqs.slice(0,5).map(r=>serializeRequest(r)),recommendations});
 }
 // admin
 const [donors,orgs,pendingOrgs,active,completed,pendingReqs,allDonations,recentLogs,queue]=await Promise.all([
  User.countDocuments({role:'donor'}),WelfareOrganization.countDocuments({}),WelfareOrganization.countDocuments({verificationStatus:'pending'}),
  Donation.countDocuments({status:{$in:['Available','Requested','Accepted','Ready for Pickup']}}),Donation.countDocuments({status:'Completed'}),
  DonationRequest.countDocuments({status:'Pending'}),Donation.find({}).select('category status area createdAt quantity unit').lean(),
  ActivityLog.find({}).sort({createdAt:-1}).limit(8).lean(),
  WelfareOrganization.find({verificationStatus:'pending'}).sort({createdAt:-1}).limit(5).lean()]);
 const cats={},statuses={},areas={};
 for(const d of allDonations){cats[d.category]=(cats[d.category]||0)+1;statuses[d.status]=(statuses[d.status]||0)+1;areas[d.area]=(areas[d.area]||0)+1;}
 const [reqTotal,reqCompleted]=await Promise.all([DonationRequest.countDocuments({}),DonationRequest.countDocuments({status:'Completed'})]);
 return NextResponse.json({role:'admin',stats:{donors,organizations:orgs,pendingVerifications:pendingOrgs,activeDonations:active,completedDonations:completed,pendingRequests:pendingReqs},
  chart:monthlySeries(allDonations),categories:Object.entries(cats).map(([name,value])=>({name,value})),statuses:Object.entries(statuses).map(([name,value])=>({name,value})),
  areas:Object.entries(areas).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([name,value])=>({name,value})),
  pickupCompletionRate:reqTotal?Math.round(reqCompleted/reqTotal*100):0,
  recentLogs:recentLogs.map(l=>({id:String(l._id),actorName:l.actorName,action:l.action,details:l.details,createdAt:l.createdAt})),
  verificationQueue:queue.map(o=>({id:String(o._id),organizationName:o.organizationName,area:o.area,createdAt:o.createdAt}))});
}
