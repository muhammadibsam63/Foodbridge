import {NextResponse} from 'next/server';
import mongoose from 'mongoose';
import {connectDB} from '@/lib/mongodb.js';
import {Donation,DonationRequest,WelfareOrganization} from '@/models/index.js';
import {donationSchema,zodError} from '@/lib/validation.js';
import {requireUser,jsonError} from '@/lib/permissions.js';
import {getSessionUser} from '@/lib/auth.js';
import {serializeDonation,serializeRequest} from '@/services/serializers.js';
import {logActivity,notify} from '@/lib/notify.js';
export async function GET(req,{params}){
 const {id}=await params;if(!mongoose.isValidObjectId(id))return jsonError('Donation not found.',404);
 await connectDB();
 const donation=await Donation.findById(id).populate('donor','name phone').lean();
 if(!donation)return jsonError('Donation not found.',404);
 const user=await getSessionUser();
 const isOwner=user&&String(donation.donor._id)===String(user._id);
 const isAdmin=user?.role==='admin';
 let hasAccepted=false,requests=[];
 if(user?.role==='welfare'){
  const org=await WelfareOrganization.findOne({user:user._id}).lean();
  if(org){const r=await DonationRequest.findOne({donation:id,organization:org._id,status:{$in:['Accepted','Ready for Pickup','Picked Up','Completed']}}).lean();hasAccepted=!!r;}
 }
 if(isOwner||isAdmin){const rs=await DonationRequest.find({donation:id}).populate('organization','organizationName area phone verificationStatus').populate('donor','name').sort({createdAt:-1}).lean();requests=rs.map(r=>serializeRequest(r));}
 if(!isOwner&&!isAdmin&&['Draft','Cancelled','Rejected'].includes(donation.status))return jsonError('Donation not found.',404);
 return NextResponse.json({donation:serializeDonation(donation,{includeAddress:isOwner||isAdmin||hasAccepted}),requests,canSeeAddress:isOwner||isAdmin||hasAccepted});
}
export async function PATCH(req,{params}){
 const auth=await requireUser(['donor','admin']);if(auth.error)return auth.error;
 const {id}=await params;if(!mongoose.isValidObjectId(id))return jsonError('Donation not found.',404);
 let body;try{body=await req.json();}catch{return jsonError('Invalid request.');}
 await connectDB();
 const donation=await Donation.findById(id);
 if(!donation)return jsonError('Donation not found.',404);
 if(auth.user.role==='donor'&&String(donation.donor)!==String(auth.user._id))return jsonError('You do not have permission to edit this donation.',403);
 if(body.action==='cancel'){
  if(!['Draft','Available','Requested'].includes(donation.status))return jsonError(`A donation with status “${donation.status}” cannot be cancelled.`,409);
  donation.status='Cancelled';donation.history.push({status:'Cancelled',at:new Date(),by:auth.user._id});
  await donation.save();
  await DonationRequest.updateMany({donation:id,status:'Pending'},{$set:{status:'Cancelled'}});
  await logActivity(auth.user,'donation.cancelled','Donation',id,donation.title);
  return NextResponse.json({donation:serializeDonation(donation,{includeAddress:true}),message:'Donation cancelled.'});
 }
 if(body.action==='ready'){
  if(donation.status!=='Accepted')return jsonError('Only an accepted donation can be marked ready for pickup.',409);
  donation.status='Ready for Pickup';donation.history.push({status:'Ready for Pickup',at:new Date(),by:auth.user._id});
  await donation.save();
  await DonationRequest.updateMany({donation:id,status:'Accepted'},{$set:{status:'Ready for Pickup'}});
  const reqs=await DonationRequest.find({donation:id,status:'Ready for Pickup'}).lean();
  for(const r of reqs)await notify(r.requestedBy,'pickup','Ready for pickup',`“${donation.title}” is ready. Bring your pickup code.`,'/welfare/pickups');
  return NextResponse.json({donation:serializeDonation(donation,{includeAddress:true}),message:'Marked ready for pickup. The organization has been notified.'});
 }
 if(body.action==='publish'){
  if(donation.status!=='Draft')return jsonError('Only a draft can be published.',409);
  if(donation.pickupUntil<=new Date())return jsonError('The pickup window has ended. Edit the times before publishing.',422);
  donation.status='Available';donation.history.push({status:'Available',at:new Date(),by:auth.user._id});
  await donation.save();
  return NextResponse.json({donation:serializeDonation(donation,{includeAddress:true}),message:'Donation published.'});
 }
 if(!['Draft','Available','Requested'].includes(donation.status))return jsonError('This donation can no longer be edited.',409);
 const parsed=donationSchema.safeParse(body);if(!parsed.success)return jsonError(zodError(parsed.error),422);
 Object.assign(donation,parsed.data);
 if(donation.status==='Draft'&&parsed.data.status==='Available')donation.history.push({status:'Available',at:new Date(),by:auth.user._id});
 await donation.save();
 await logActivity(auth.user,'donation.updated','Donation',id,donation.title);
 return NextResponse.json({donation:serializeDonation(donation,{includeAddress:true}),message:'Donation updated.'});
}
export async function DELETE(req,{params}){
 const auth=await requireUser(['admin']);if(auth.error)return auth.error;
 const {id}=await params;await connectDB();
 const donation=await Donation.findById(id);if(!donation)return jsonError('Donation not found.',404);
 donation.status='Rejected';donation.history.push({status:'Rejected',at:new Date(),by:auth.user._id,note:'Removed by admin'});
 await donation.save();
 await logActivity(auth.user,'donation.removed','Donation',id,donation.title);
 await notify(donation.donor,'donation','Listing removed by admin',`“${donation.title}” was removed after review.`,'/donor/donations');
 return NextResponse.json({message:'Listing removed.'});
}
