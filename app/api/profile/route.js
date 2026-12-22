import {NextResponse} from 'next/server';
import bcrypt from 'bcrypt';
import {z} from 'zod';
import {connectDB} from '@/lib/mongodb.js';
import {User,DonorProfile,WelfareOrganization} from '@/models/index.js';
import {requireUser,jsonError} from '@/lib/permissions.js';
import {publicUser} from '@/lib/auth.js';
import {AREAS,CATEGORIES} from '@/lib/constants.js';
import {zodError,passwordSchema} from '@/lib/validation.js';
export async function GET(){
 const auth=await requireUser();if(auth.error)return auth.error;
 await connectDB();
 const user=await User.findById(auth.user._id).lean();
 let donorProfile=null,organization=null;
 if(user.role==='donor')donorProfile=await DonorProfile.findOne({user:user._id}).lean();
 if(user.role==='welfare')organization=await WelfareOrganization.findOne({user:user._id}).lean();
 const clean=(o)=>o?{...o,id:String(o._id),_id:undefined,user:undefined}:null;
 return NextResponse.json({user:publicUser(user),donorProfile:clean(donorProfile),organization:clean(organization)});
}
export async function PATCH(req){
 const auth=await requireUser();if(auth.error)return auth.error;
 let body;try{body=await req.json();}catch{return jsonError('Invalid request.');}
 await connectDB();
 const user=await User.findById(auth.user._id).select('+passwordHash');
 if(body.action==='changePassword'){
  const parsed=z.object({currentPassword:z.string().min(1),newPassword:passwordSchema}).safeParse(body);
  if(!parsed.success)return jsonError(zodError(parsed.error),422);
  if(!(await bcrypt.compare(parsed.data.currentPassword,user.passwordHash)))return jsonError('Current password is incorrect.',400);
  user.passwordHash=await bcrypt.hash(parsed.data.newPassword,12);await user.save();
  return NextResponse.json({message:'Password changed successfully.'});
 }
 const parsed=z.object({name:z.string().trim().min(2).max(120),phone:z.string().trim().max(30).optional().default(''),area:z.enum(AREAS),
  donorType:z.string().max(40).optional(),businessName:z.string().max(140).optional(),bio:z.string().max(600).optional(),address:z.string().max(300).optional(),
  organizationName:z.string().min(2).max(160).optional(),registrationNumber:z.string().max(80).optional(),contactPerson:z.string().max(120).optional(),
  capacityPerDay:z.coerce.number().int().min(1).max(100000).optional(),description:z.string().max(1000).optional(),documentNote:z.string().max(500).optional(),
  preferredCategories:z.array(z.enum(CATEGORIES)).max(10).optional()}).safeParse(body);
 if(!parsed.success)return jsonError(zodError(parsed.error),422);
 const d=parsed.data;
 user.name=d.name;user.phone=d.phone;user.area=d.area;await user.save();
 if(user.role==='donor')await DonorProfile.findOneAndUpdate({user:user._id},{$set:{donorType:d.donorType||'Individual',businessName:d.businessName||'',bio:d.bio||'',address:d.address||'',area:d.area}},{upsert:true});
 if(user.role==='welfare'){
  const org=await WelfareOrganization.findOne({user:user._id});
  if(org){Object.assign(org,{organizationName:d.organizationName||org.organizationName,registrationNumber:d.registrationNumber??org.registrationNumber,contactPerson:d.contactPerson??org.contactPerson,area:d.area,address:d.address??org.address,capacityPerDay:d.capacityPerDay??org.capacityPerDay,description:d.description??org.description,documentNote:d.documentNote??org.documentNote,preferredCategories:d.preferredCategories??org.preferredCategories,phone:d.phone});
   // re-apply after rejection
   if(org.verificationStatus==='rejected'&&body.reapply){org.verificationStatus='pending';}
   await org.save();}
 }
 return NextResponse.json({user:publicUser(user),message:'Profile saved.'});
}
