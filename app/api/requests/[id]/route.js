import {NextResponse} from 'next/server';
import mongoose from 'mongoose';
import crypto from 'crypto';
import {connectDB} from '@/lib/mongodb.js';
import {Donation,DonationRequest,PickupVerification,SystemSetting} from '@/models/index.js';
import {requireUser,jsonError} from '@/lib/permissions.js';
import {serializeRequest} from '@/services/serializers.js';
import {notify,logActivity} from '@/lib/notify.js';
import {hashToken} from '@/lib/auth.js';
async function populated(id){return DonationRequest.findById(id).populate('donation').populate('organization','organizationName area phone verificationStatus').populate('donor','name phone').lean();}
export async function PATCH(req,{params}){
 const auth=await requireUser(['donor','welfare','admin']);if(auth.error)return auth.error;
 const {id}=await params;if(!mongoose.isValidObjectId(id))return jsonError('Request not found.',404);
 let body;try{body=await req.json();}catch{return jsonError('Invalid request.');}
 await connectDB();
 const request=await DonationRequest.findById(id);
 if(!request)return jsonError('Request not found.',404);
 const donation=await Donation.findById(request.donation);
 if(!donation)return jsonError('Donation not found.',404);
 const action=body.action;
 if(action==='accept'||action==='reject'){
  if(auth.user.role!=='donor'&&auth.user.role!=='admin')return jsonError('Only the donor can decide on this request.',403);
  if(auth.user.role==='donor'&&String(request.donor)!==String(auth.user._id))return jsonError('This request is not for your donation.',403);
  if(request.status!=='Pending')return jsonError('This request has already been decided.',409);
  if(action==='reject'){
   request.status='Rejected';request.decisionNote=String(body.note||'').slice(0,500);request.decidedAt=new Date();
   request.history.push({status:'Rejected',at:new Date(),by:auth.user._id});await request.save();
   const stillPending=await DonationRequest.countDocuments({donation:donation._id,status:'Pending'});
   if(donation.status==='Requested'&&stillPending===0&&donation.reservedQuantity===0){donation.status='Available';await donation.save();}
   await notify(request.requestedBy,'request','Request not accepted',`Your request for “${donation.title}” was not accepted.${request.decisionNote?' Note: '+request.decisionNote:''}`,'/welfare/requests');
   await logActivity(auth.user,'request.rejected','DonationRequest',id,donation.title);
   return NextResponse.json({request:serializeRequest(await populated(id),{includeAddress:true}),message:'Request rejected. The organization has been notified.'});
  }
  // accept with atomic quantity guard
  const updated=await Donation.findOneAndUpdate(
   {_id:donation._id,$expr:{$lte:[{$add:['$reservedQuantity',request.quantity]},'$quantity']},status:{$in:['Available','Requested','Accepted']}},
   {$inc:{reservedQuantity:request.quantity},$set:{status:'Accepted'}},{new:true});
  if(!updated)return jsonError('Not enough quantity remains to accept this request. Another request may have been accepted first.',409);
  updated.history.push({status:'Accepted',at:new Date(),by:auth.user._id});await updated.save();
  request.status='Accepted';request.decidedAt=new Date();request.history.push({status:'Accepted',at:new Date(),by:auth.user._id});await request.save();
  const code=String(crypto.randomInt(100000,1000000));
  const setting=await SystemSetting.findOne({key:'pickupCodeExpiryHours'}).lean();
  const hours=Number(setting?.value)||24;
  await PickupVerification.findOneAndUpdate({request:request._id},{$set:{donation:donation._id,codeHash:hashToken(code),expiresAt:new Date(Date.now()+hours*3600*1000),usedAt:null,attempts:0}},{upsert:true});
  // store plain code only in a notification to the welfare org (their own code)
  await notify(request.requestedBy,'pickup','Request accepted — pickup code ready',`Your request for “${donation.title}” was accepted. Pickup code: ${code}. Pickup address: ${donation.pickupAddress}. Keep the code private until pickup.`,'/welfare/pickups');
  await logActivity(auth.user,'request.accepted','DonationRequest',id,`${request.quantity} ${request.unit} of ${donation.title}`);
  return NextResponse.json({request:serializeRequest(await populated(id),{includeAddress:true}),message:'Request accepted. A one-time pickup code was sent to the organization.'});
 }
 if(action==='cancel'){
  if(auth.user.role!=='welfare'&&auth.user.role!=='admin')return jsonError('Only the requesting organization can cancel.',403);
  if(!['Pending','Accepted'].includes(request.status))return jsonError('This request can no longer be cancelled.',409);
  if(request.status==='Accepted'){await Donation.findByIdAndUpdate(donation._id,{$inc:{reservedQuantity:-request.quantity}});}
  request.status='Cancelled';request.history.push({status:'Cancelled',at:new Date(),by:auth.user._id});await request.save();
  await notify(request.donor,'request','Request cancelled',`A request for “${donation.title}” was cancelled.`,'/donor/requests');
  return NextResponse.json({request:serializeRequest(await populated(id)),message:'Request cancelled.'});
 }
 if(action==='ready'){
  if(auth.user.role!=='donor'&&auth.user.role!=='admin')return jsonError('Only the donor can mark this ready.',403);
  if(request.status!=='Accepted')return jsonError('Only an accepted request can be marked ready.',409);
  request.status='Ready for Pickup';request.history.push({status:'Ready for Pickup',at:new Date(),by:auth.user._id});await request.save();
  if(donation.status==='Accepted'){donation.status='Ready for Pickup';donation.history.push({status:'Ready for Pickup',at:new Date(),by:auth.user._id});await donation.save();}
  await notify(request.requestedBy,'pickup','Ready for pickup',`“${donation.title}” is ready. Bring your pickup code.`,'/welfare/pickups');
  return NextResponse.json({request:serializeRequest(await populated(id),{includeAddress:true}),message:'Marked ready for pickup.'});
 }
 return jsonError('Unknown action.',422);
}
