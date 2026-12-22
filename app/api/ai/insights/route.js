import {NextResponse} from 'next/server';
import {connectDB} from '@/lib/mongodb.js';
import {Donation,DonationRequest,WelfareOrganization,User} from '@/models/index.js';
import {requireUser} from '@/lib/permissions.js';
import {askAI,aiConfigured,providerLabel,AI_SYSTEM} from '@/lib/gemini.js';
export async function GET(){
 const auth=await requireUser(['admin']);if(auth.error)return auth.error;
 await connectDB();
 const donations=await Donation.find({}).select('category status area quantity unit createdAt isSample').lean();
 const [reqTotal,reqCompleted,reqPending,orgs,pendingOrgs,donors]=await Promise.all([
  DonationRequest.countDocuments({}),DonationRequest.countDocuments({status:'Completed'}),DonationRequest.countDocuments({status:'Pending'}),
  WelfareOrganization.countDocuments({verificationStatus:'approved'}),WelfareOrganization.countDocuments({verificationStatus:'pending'}),User.countDocuments({role:'donor'})]);
 const cats={},areas={},statuses={};
 for(const d of donations){cats[d.category]=(cats[d.category]||0)+1;areas[d.area]=(areas[d.area]||0)+1;statuses[d.status]=(statuses[d.status]||0)+1;}
 const topCat=Object.entries(cats).sort((a,b)=>b[1]-a[1])[0];
 const topArea=Object.entries(areas).sort((a,b)=>b[1]-a[1])[0];
 const facts={totalDonations:donations.length,completed:statuses['Completed']||0,active:(statuses['Available']||0)+(statuses['Requested']||0)+(statuses['Accepted']||0),expiredOrCancelled:(statuses['Expired']||0)+(statuses['Cancelled']||0),topCategory:topCat?{name:topCat[0],count:topCat[1]}:null,topArea:topArea?{name:topArea[0],count:topArea[1]}:null,requests:reqTotal,completedPickups:reqCompleted,pendingRequests:reqPending,verifiedOrganizations:orgs,pendingVerifications:pendingOrgs,donors,includesSampleData:donations.some(d=>d.isSample)};
 const bottlenecks=[];
 if(reqPending>0)bottlenecks.push(`${reqPending} request(s) are waiting for donor decisions — nudging donors could speed up pickups.`);
 if(pendingOrgs>0)bottlenecks.push(`${pendingOrgs} organization(s) await verification — reviewing them unlocks more collection capacity.`);
 if(facts.expiredOrCancelled>0)bottlenecks.push(`${facts.expiredOrCancelled} listing(s) expired or were cancelled — shorter pickup windows or faster matching may help.`);
 if(!bottlenecks.length)bottlenecks.push('No major bottlenecks detected in current records.');
 let narrative=null,mode='basic';
 if(aiConfigured()){
  try{const r=await askAI(`Write concise operational insights (short paragraphs + suggestions) using ONLY these real aggregates: ${JSON.stringify(facts)}. Do not invent numbers.`,{system:AI_SYSTEM});if(r){narrative=r.text;mode=r.provider;}}catch(e){console.error('AI insights failed',e.message);}
 }
 if(!narrative)narrative=`FoodBridge currently holds ${facts.totalDonations} donation records${facts.includesSampleData?' (including clearly labelled sample data)':''}, with ${facts.completed} completed and ${facts.active} active. ${facts.topCategory?`The most common category is ${facts.topCategory.name} (${facts.topCategory.count}).`:''} ${facts.topArea?`The most active area is ${facts.topArea.name} (${facts.topArea.count}).`:''} Pickup completion stands at ${reqTotal?Math.round(reqCompleted/reqTotal*100):0}% of ${reqTotal} requests.`;
 return NextResponse.json({facts,bottlenecks,narrative,mode,modeLabel:mode==='basic'?'Basic mode · computed from database aggregates (no AI key configured)':providerLabel(mode)+', grounded in database aggregates'});
}
