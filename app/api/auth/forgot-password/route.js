import {NextResponse} from 'next/server';
import {connectDB} from '@/lib/mongodb.js';
import {User,PasswordResetToken} from '@/models/index.js';
import {emailSchema,zodError} from '@/lib/validation.js';
import {hashToken,randomToken} from '@/lib/auth.js';
import {jsonError} from '@/lib/permissions.js';
import {rateLimit,clientKey} from '@/lib/rateLimit.js';
export async function POST(req){
 if(!rateLimit(clientKey(req,'forgot'),5,60000))return jsonError('Too many attempts. Please wait a minute.',429);
 let body;try{body=await req.json();}catch{return jsonError('Invalid request.');}
 const parsed=emailSchema.safeParse(body.email);if(!parsed.success)return jsonError(zodError(parsed.error),422);
 await connectDB();
 const user=await User.findOne({email:parsed.data});
 let devLink=null;
 if(user){
  const token=randomToken();
  await PasswordResetToken.create({user:user._id,tokenHash:hashToken(token),expiresAt:new Date(Date.now()+3600*1000)});
  if(process.env.NODE_ENV!=='production')devLink=`/reset-password?token=${token}`;
 }
 return NextResponse.json({message:'If an account exists for this email, a password reset link has been prepared.',emailDelivery:devLink?'No email provider is configured in this environment, so use the development reset link below.':undefined,devResetLink:devLink});
}
