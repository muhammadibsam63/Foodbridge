import {requireUser,jsonError} from '@/lib/permissions.js';
import {connectDB} from '@/lib/mongodb.js';
import {Donation,DonationRequest,User,WelfareOrganization} from '@/models/index.js';
function csv(rows){return rows.map(r=>r.map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(',')).join('\n');}
export async function GET(req){
 const auth=await requireUser(['admin']);if(auth.error)return auth.error;
 await connectDB();
 const type=new URL(req.url).searchParams.get('type')||'donations';
 let rows,name;
 if(type==='donations'){
  const items=await Donation.find({}).populate('donor','name email').sort({createdAt:-1}).lean();
  rows=[['Title','Category','Quantity','Unit','Reserved','Status','Area','Donor','Donor Email','Prepared','Pickup Until','Sample','Created'],...items.map(d=>[d.title,d.category,d.quantity,d.unit,d.reservedQuantity,d.status,d.area,d.donor?.name,d.donor?.email,d.preparedAt?.toISOString(),d.pickupUntil?.toISOString(),d.isSample?'sample':'',d.createdAt?.toISOString()])];
  name='foodbridge-donations.csv';
 }else if(type==='requests'){
  const items=await DonationRequest.find({}).populate('donation','title').populate('organization','organizationName').sort({createdAt:-1}).lean();
  rows=[['Donation','Organization','Quantity','Unit','Status','Created','Completed'],...items.map(r=>[r.donation?.title,r.organization?.organizationName,r.quantity,r.unit,r.status,r.createdAt?.toISOString(),r.completedAt?.toISOString()||''])];
  name='foodbridge-requests.csv';
 }else if(type==='organizations'){
  const items=await WelfareOrganization.find({}).populate('user','email').lean();
  rows=[['Organization','Area','Capacity/Day','Verification','Email','Created'],...items.map(o=>[o.organizationName,o.area,o.capacityPerDay,o.verificationStatus,o.user?.email,o.createdAt?.toISOString()])];
  name='foodbridge-organizations.csv';
 }else{
  const items=await User.find({role:'donor'}).lean();
  rows=[['Name','Email','Area','Status','Email Verified','Created'],...items.map(u=>[u.name,u.email,u.area,u.status,u.emailVerified,u.createdAt?.toISOString()])];
  name='foodbridge-donors.csv';
 }
 return new Response(csv(rows),{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':`attachment; filename="${name}"`}});
}
