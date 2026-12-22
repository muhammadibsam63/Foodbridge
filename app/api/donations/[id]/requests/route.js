import {NextResponse} from 'next/server';
import mongoose from 'mongoose';
import {connectDB} from '@/lib/mongodb.js';
import {Donation,DonationRequest,WelfareOrganization} from '@/models/index.js';
import {requestSchema,zodError} from '@/lib/validation.js';
import {requireUser,jsonError} from '@/lib/permissions.js';
import {serializeRequest} from '@/services/serializers.js';
import {notify,logActivity} from '@/lib/notify.js';
export async function POST(req,{params}){
 const auth=await requireUser(['welfare']);if(auth.error)return auth.error;
 const {id}=await params;if(!mongoose.isValidObjectId(id))return jsonError('Donation not found.',404);
 let body;try{body=await req.json();}catch{return jsonError('Invalid request.');}
 const parsed=requestSchema.safeParse(body);if(!parsed.success)return jsonError(zodError(parsed.error),422);
 await connectDB();
 const org=await WelfareOrganization.findOne({user:auth.user._id});
 if(!org)return jsonError('Organization profile not found.',404);
 if(org.verificationStatus!=='approved')return jsonError('Your organization must be verified by an admin before requesting food. Current status: '+org.verificationStatus+'.',403);
 const donation=await Donation.findById(id);
 if(!donation)return jsonError('Donation not found.',404);
 if(!['Available','Requested','Accepted'].includes(donation.status))return jsonError('This donation is no longer available for requests.',409);
 if(donation.pickupUntil<=new Date()){donation.status='Expired';await donation.save();return jsonError('The pickup window for this donation has ended.',409);}
 const remaining=donation.quantity-donation.reservedQuantity;
 if(parsed.data.quantity>remaining)return jsonError(`Only ${remaining} ${donation.unit} remain available. Please request that amount or less.`,422);
 const existing=await DonationRequest.findOne({donation:id,organization:org._id,status:{$in:['Pending','Accepted','Ready for Pickup']}});
 if(existing)return jsonError('Your organization already has an active request for this donation.',409);
 const request=await DonationRequest.create({donation:id,organization:org._id,requestedBy:auth.user._id,donor:donation.donor,quantity:parsed.data.quantity,unit:donation.unit,collectionDetails:parsed.data.collectionDetails||'',plannedPickupAt:parsed.data.plannedPickupAt||null,history:[{status:'Pending',at:new Date(),by:auth.user._id}]});
 if(donation.status==='Available'){donation.status='Requested';donation.history.push({status:'Requested',at:new Date(),by:auth.user._id});await donation.save();}
 await notify(donation.donor,'request','New donation request',`${org.organizationName} requested ${parsed.data.quantity} ${donation.unit} of “${donation.title}”.`,'/donor/requests');
 await logActivity(auth.user,'request.created','DonationRequest',request._id,`${org.organizationName} → ${donation.title}`);
 const populated=await DonationRequest.findById(request._id).populate('donation').populate('organization','organizationName area').lean();
 return NextResponse.json({request:serializeRequest(populated),message:'Request sent. The donor will review and respond.'},{status:201});
}
