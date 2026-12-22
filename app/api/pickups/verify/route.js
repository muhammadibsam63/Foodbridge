import {NextResponse} from 'next/server';
import {connectDB} from '@/lib/mongodb.js';
import {Donation,DonationRequest,PickupVerification,WelfareOrganization} from '@/models/index.js';
import {requireUser,jsonError} from '@/lib/permissions.js';
import {hashToken} from '@/lib/auth.js';
import {notify,logActivity} from '@/lib/notify.js';
import {rateLimit,clientKey} from '@/lib/rateLimit.js';
export async function POST(req){
 const auth=await requireUser(['donor','welfare','admin']);if(auth.error)return auth.error;
 if(!rateLimit(clientKey(req,'pickup-verify'),20,60000))return jsonError('Too many attempts. Please wait a minute.',429);
 let body;try{body=await req.json();}catch{return jsonError('Invalid request.');}
 const code=String(body.code||'').trim();
 if(!/^\d{6}$/.test(code))return jsonError('Enter the 6-digit pickup code.',422);
 await connectDB();
 const record=await PickupVerification.findOne({codeHash:hashToken(code)}).select('+codeHash');
 if(!record)return jsonError('This pickup code is not valid.',400);
 if(record.usedAt)return jsonError('This pickup code has already been used. Duplicate verification is not allowed.',409);
 if(record.expiresAt<=new Date())return jsonError('This pickup code has expired. Ask the donor to accept again or contact support.',400);
 const request=await DonationRequest.findById(record.request);
 if(!request)return jsonError('Pickup request not found.',404);
 // authorization: donor who owns it, the requesting org, or admin
 let authorized=auth.user.role==='admin'||String(request.donor)===String(auth.user._id)||String(request.requestedBy)===String(auth.user._id);
 if(!authorized&&auth.user.role==='welfare'){const org=await WelfareOrganization.findOne({user:auth.user._id}).lean();authorized=org&&String(org._id)===String(request.organization);}
 if(!authorized)return jsonError('You are not authorized to verify this pickup.',403);
 if(!['Accepted','Ready for Pickup'].includes(request.status))return jsonError(`This pickup cannot be verified from status “${request.status}”.`,409);
 record.usedAt=new Date();record.verifiedBy=auth.user._id;record.attempts=(record.attempts||0)+1;await record.save();
 request.status='Completed';request.pickedUpAt=new Date();request.completedAt=new Date();
 request.history.push({status:'Picked Up',at:new Date(),by:auth.user._id},{status:'Completed',at:new Date(),by:auth.user._id});
 await request.save();
 const donation=await Donation.findById(request.donation);
 if(donation){
  const open=await DonationRequest.countDocuments({donation:donation._id,status:{$in:['Accepted','Ready for Pickup']}});
  donation.status=open>0?'Accepted':'Completed';
  donation.history.push({status:'Picked Up',at:new Date(),by:auth.user._id},{status:donation.status,at:new Date(),by:auth.user._id});
  await donation.save();
  await notify(request.donor,'pickup','Pickup verified',`Pickup for “${donation.title}” was verified and completed.`,'/donor/pickups');
  await notify(request.requestedBy,'pickup','Pickup completed',`“${donation.title}” pickup is complete. Thank you for rescuing food.`,'/welfare/history');
  await logActivity(auth.user,'pickup.verified','DonationRequest',request._id,donation.title);
 }
 return NextResponse.json({message:'Pickup verified successfully. This donation is now completed.',verifiedAt:record.usedAt,requestId:String(request._id)});
}
