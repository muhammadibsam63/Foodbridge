import {NextResponse} from 'next/server';
import mongoose from 'mongoose';
import {connectDB} from '@/lib/mongodb.js';
import {Donation,WelfareOrganization} from '@/models/index.js';
import {requireUser,jsonError} from '@/lib/permissions.js';
import {rankOrganizations,rankDonationsForOrg} from '@/services/matching.js';
import {serializeDonation} from '@/services/serializers.js';
import {askAI,aiConfigured,AI_SYSTEM} from '@/lib/gemini.js';
export async function GET(req){
 const auth=await requireUser(['donor','welfare','admin']);if(auth.error)return auth.error;
 await connectDB();
 const donationId=new URL(req.url).searchParams.get('donationId');
 if(auth.user.role==='welfare'&&!donationId){
  const org=await WelfareOrganization.findOne({user:auth.user._id}).lean();
  if(!org)return jsonError('Organization profile not found.',404);
  const available=await Donation.find({status:{$in:['Available','Requested','Accepted']},pickupUntil:{$gt:new Date()}}).populate('donor','name').lean();
  const ranked=rankDonationsForOrg(org,available).slice(0,8);
  return NextResponse.json({mode:'deterministic',matches:ranked.map(r=>({donation:serializeDonation(r.donation),score:r.score,distanceKm:r.distanceKm,reasons:r.reasons}))});
 }
 if(!donationId||!mongoose.isValidObjectId(donationId))return jsonError('A valid donationId is required.',422);
 const donation=await Donation.findById(donationId).lean();
 if(!donation)return jsonError('Donation not found.',404);
 if(auth.user.role==='donor'&&String(donation.donor)!==String(auth.user._id))return jsonError('This is not your donation.',403);
 const orgs=await WelfareOrganization.find({verificationStatus:'approved'}).lean();
 const ranked=rankOrganizations(donation,orgs).slice(0,6);
 let explanation=null,mode='deterministic';
 if(aiConfigured()&&ranked.length){
  try{const r=await askAI(`Explain in 2-3 short sentences why these verified organizations are ranked for the donation “${donation.title}” in ${donation.area}. Use only these facts: ${ranked.map(r=>`${r.organization.organizationName} (${r.organization.area}, score ${r.score}, ${r.reasons.join('; ')})`).join(' | ')}. Do not invent availability.`,{system:AI_SYSTEM});if(r){explanation=r.text;mode=r.provider+'-explained';}}catch{}
 }
 return NextResponse.json({mode,explanation,note:'Ranking is calculated from real database records (area distance, category preference, capacity). '+(mode!=='deterministic'?'AI only explains the ranking.':'AI explanation is unavailable in basic mode (no AI key configured).'),
  matches:ranked.map(r=>({organization:{id:String(r.organization._id),organizationName:r.organization.organizationName,area:r.organization.area,capacityPerDay:r.organization.capacityPerDay,preferredCategories:r.organization.preferredCategories},score:r.score,distanceKm:r.distanceKm,reasons:r.reasons}))});
}
