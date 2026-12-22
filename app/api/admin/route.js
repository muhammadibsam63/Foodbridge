import {NextResponse} from 'next/server';
import {connectDB} from '@/lib/mongodb.js';
import {User,WelfareOrganization,Donation,DonationRequest,ActivityLog,ContactMessage,SystemSetting} from '@/models/index.js';
import {requireUser,jsonError} from '@/lib/permissions.js';
import {serializeDonation,serializeRequest} from '@/services/serializers.js';
import {notify,logActivity} from '@/lib/notify.js';
import {safeSearchRegex} from '@/lib/validation.js';
export async function GET(req){
 const auth=await requireUser(['admin']);if(auth.error)return auth.error;
 await connectDB();
 const sp=new URL(req.url).searchParams;const type=sp.get('type')||'donors';const q=sp.get('q')||'';
 const page=Math.max(1,Number(sp.get('page'))||1),limit=Math.min(50,Number(sp.get('limit'))||20);
 const rx=q?safeSearchRegex(q):null;
 if(type==='donors'||type==='users'){
  const filter={role:'donor'};if(rx)filter.$or=[{name:rx},{email:rx},{area:rx}];
  const [items,total]=await Promise.all([User.find(filter).sort({createdAt:-1}).skip((page-1)*limit).limit(limit).lean(),User.countDocuments(filter)]);
  const counts=await Donation.aggregate([{$group:{_id:'$donor',n:{$sum:1}}}]);
  const map=Object.fromEntries(counts.map(c=>[String(c._id),c.n]));
  return NextResponse.json({items:items.map(u=>({id:String(u._id),name:u.name,email:u.email,phone:u.phone,area:u.area,status:u.status,emailVerified:u.emailVerified,donations:map[String(u._id)]||0,createdAt:u.createdAt})),total,page,pages:Math.ceil(total/limit)||1});
 }
 if(type==='organizations'||type==='verification'){
  const filter={};if(type==='verification')filter.verificationStatus='pending';
  if(rx)filter.$or=[{organizationName:rx},{area:rx},{registrationNumber:rx}];
  const status=sp.get('status');if(status&&type!=='verification')filter.verificationStatus=status;
  const [items,total]=await Promise.all([WelfareOrganization.find(filter).populate('user','name email phone status').sort({createdAt:-1}).skip((page-1)*limit).limit(limit).lean(),WelfareOrganization.countDocuments(filter)]);
  return NextResponse.json({items:items.map(o=>({id:String(o._id),organizationName:o.organizationName,registrationNumber:o.registrationNumber,contactPerson:o.contactPerson,area:o.area,address:o.address,capacityPerDay:o.capacityPerDay,description:o.description,documentNote:o.documentNote,verificationStatus:o.verificationStatus,verificationNote:o.verificationNote,user:o.user?{id:String(o.user._id),name:o.user.name,email:o.user.email,phone:o.user.phone,status:o.user.status}:null,createdAt:o.createdAt})),total,page,pages:Math.ceil(total/limit)||1});
 }
 if(type==='donations'){
  const filter={};if(rx)filter.$or=[{title:rx},{category:rx},{area:rx}];
  const status=sp.get('status');if(status)filter.status=status;
  const [items,total]=await Promise.all([Donation.find(filter).populate('donor','name email').sort({createdAt:-1}).skip((page-1)*limit).limit(limit).lean(),Donation.countDocuments(filter)]);
  return NextResponse.json({items:items.map(d=>({...serializeDonation(d,{includeAddress:true}),donorEmail:d.donor?.email||''})),total,page,pages:Math.ceil(total/limit)||1});
 }
 if(type==='requests'||type==='pickups'){
  const filter={};if(type==='pickups')filter.status={$in:['Accepted','Ready for Pickup','Picked Up','Completed']};
  const status=sp.get('status');if(status)filter.status=status;
  const [items,total]=await Promise.all([DonationRequest.find(filter).populate('donation').populate('organization','organizationName area').populate('donor','name').sort({createdAt:-1}).skip((page-1)*limit).limit(limit).lean(),DonationRequest.countDocuments(filter)]);
  return NextResponse.json({items:items.map(r=>serializeRequest(r,{includeAddress:true})),total,page,pages:Math.ceil(total/limit)||1});
 }
 if(type==='logs'){
  const filter={};if(rx)filter.$or=[{action:rx},{actorName:rx},{details:rx}];
  const [items,total]=await Promise.all([ActivityLog.find(filter).sort({createdAt:-1}).skip((page-1)*limit).limit(limit).lean(),ActivityLog.countDocuments(filter)]);
  return NextResponse.json({items:items.map(l=>({id:String(l._id),actorName:l.actorName,action:l.action,entity:l.entity,details:l.details,createdAt:l.createdAt})),total,page,pages:Math.ceil(total/limit)||1});
 }
 if(type==='messages'){
  const items=await ContactMessage.find({}).sort({createdAt:-1}).limit(50).lean();
  return NextResponse.json({items:items.map(m=>({id:String(m._id),name:m.name,email:m.email,subject:m.subject,message:m.message,status:m.status,createdAt:m.createdAt})),total:items.length,page:1,pages:1});
 }
 if(type==='settings'){
  const items=await SystemSetting.find({}).lean();
  return NextResponse.json({settings:Object.fromEntries(items.map(s=>[s.key,s.value]))});
 }
 return jsonError('Unknown admin list.',422);
}
export async function PATCH(req){
 const auth=await requireUser(['admin']);if(auth.error)return auth.error;
 let body;try{body=await req.json();}catch{return jsonError('Invalid request.');}
 await connectDB();
 const {action,id}=body;
 if(action==='suspendUser'||action==='activateUser'){
  const user=await User.findById(id);if(!user)return jsonError('User not found.',404);
  if(user.role==='admin')return jsonError('Admin accounts cannot be suspended here.',403);
  user.status=action==='suspendUser'?'suspended':'active';await user.save();
  await logActivity(auth.user,action==='suspendUser'?'user.suspended':'user.activated','User',id,user.email);
  return NextResponse.json({message:action==='suspendUser'?'Account suspended. They can no longer sign in.':'Account reactivated.'});
 }
 if(action==='approveOrg'||action==='rejectOrg'){
  const org=await WelfareOrganization.findById(id);if(!org)return jsonError('Organization not found.',404);
  org.verificationStatus=action==='approveOrg'?'approved':'rejected';
  org.verificationNote=String(body.note||'').slice(0,500);
  org.verifiedAt=new Date();org.verifiedBy=auth.user._id;await org.save();
  await notify(org.user,'verification',action==='approveOrg'?'Organization verified':'Verification not approved',
   action==='approveOrg'?'Your organization is verified. You can now request available food.':`Your verification was not approved.${org.verificationNote?' Reason: '+org.verificationNote:''} Please update your profile and contact support.`,
   action==='approveOrg'?'/welfare/browse':'/welfare/profile');
  await logActivity(auth.user,action==='approveOrg'?'org.approved':'org.rejected','WelfareOrganization',id,org.organizationName);
  return NextResponse.json({message:action==='approveOrg'?`${org.organizationName} approved and notified.`:`${org.organizationName} rejected and notified.`});
 }
 if(action==='saveSettings'){
  const allowed=['platformName','supportEmail','city','allowRegistrations','pickupCodeExpiryHours','announcement'];
  for(const key of allowed){if(key in (body.settings||{}))await SystemSetting.findOneAndUpdate({key},{$set:{value:body.settings[key]}},{upsert:true});}
  await logActivity(auth.user,'settings.updated','SystemSetting','','System settings updated');
  return NextResponse.json({message:'Settings saved.'});
 }
 return jsonError('Unknown action.',422);
}
