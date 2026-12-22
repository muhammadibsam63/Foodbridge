import {NextResponse} from 'next/server';
import bcrypt from 'bcrypt';
import {connectDB} from '@/lib/mongodb.js';
import {User,DonorProfile,WelfareOrganization,Notification} from '@/models/index.js';
import {registerDonorSchema,registerWelfareSchema,zodError} from '@/lib/validation.js';
import {createSession,publicUser,hashToken,randomToken} from '@/lib/auth.js';
import {jsonError} from '@/lib/permissions.js';
import {rateLimit,clientKey} from '@/lib/rateLimit.js';
import {logActivity,notify} from '@/lib/notify.js';
export async function POST(req){
 if(!rateLimit(clientKey(req,'register'),10,60000))return jsonError('Too many attempts. Please wait a minute.',429);
 let body;try{body=await req.json();}catch{return jsonError('Invalid request.');}
 const role=body.role;
 if(role!=='donor'&&role!=='welfare')return jsonError('Please choose Donor or Welfare Organization.');
 const parsed=(role==='donor'?registerDonorSchema:registerWelfareSchema).safeParse(body);
 if(!parsed.success)return jsonError(zodError(parsed.error),422);
 const d=parsed.data;
 await connectDB();
 if(await User.findOne({email:d.email}))return jsonError('An account with this email already exists. Please sign in.',409);
 const verifyToken=randomToken();
 const user=await User.create({name:d.name,email:d.email,passwordHash:await bcrypt.hash(d.password,12),role,phone:d.phone||'',area:d.area,verificationTokenHash:hashToken(verifyToken),verificationExpires:new Date(Date.now()+24*3600*1000)});
 if(role==='donor')await DonorProfile.create({user:user._id,donorType:d.donorType,businessName:d.businessName||'',area:d.area});
 else{
  const org=await WelfareOrganization.create({user:user._id,organizationName:d.organizationName,registrationNumber:d.registrationNumber||'',contactPerson:d.contactPerson||d.name,phone:d.phone||'',area:d.area,address:d.address||'',capacityPerDay:d.capacityPerDay,description:d.description||'',documentNote:d.documentNote||'',verificationStatus:'pending'});
  const admins=await User.find({role:'admin',status:'active'}).select('_id').lean();
  for(const a of admins)await notify(a._id,'verification','New organization awaiting verification',`${d.organizationName} registered and needs review.`,'/admin/verification');
  await logActivity(user,'org.registered','WelfareOrganization',org._id,d.organizationName);
 }
 await Notification.create({user:user._id,type:'account',title:'Welcome to FoodBridge',message:role==='welfare'?'Your organization is pending admin verification. You can browse food, but requesting unlocks after approval.':'You can now add your first food donation.',link:role==='welfare'?'/welfare':'/donor/add'});
 await createSession(user);
 const devLink=process.env.NODE_ENV!=='production'?`/verify-email?token=${verifyToken}&email=${encodeURIComponent(d.email)}`:null;
 return NextResponse.json({user:publicUser(user),message:'Account created. Please verify your email.',emailDelivery:devLink?'No email provider is configured in this environment, so use the development verification link below.':'A verification email has been queued.',devVerificationLink:devLink},{status:201});
}
