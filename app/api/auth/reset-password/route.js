import {NextResponse} from 'next/server';
import bcrypt from 'bcrypt';
import {z} from 'zod';
import {connectDB} from '@/lib/mongodb.js';
import {User,PasswordResetToken} from '@/models/index.js';
import {passwordSchema,zodError} from '@/lib/validation.js';
import {hashToken} from '@/lib/auth.js';
import {jsonError} from '@/lib/permissions.js';
import {rateLimit,clientKey} from '@/lib/rateLimit.js';
export async function POST(req){
 if(!rateLimit(clientKey(req,'reset'),10,60000))return jsonError('Too many attempts. Please wait a minute.',429);
 let body;try{body=await req.json();}catch{return jsonError('Invalid request.');}
 const parsed=z.object({token:z.string().min(20),password:passwordSchema}).safeParse(body);
 if(!parsed.success)return jsonError(zodError(parsed.error),422);
 await connectDB();
 const record=await PasswordResetToken.findOne({tokenHash:hashToken(parsed.data.token),usedAt:{$exists:false},expiresAt:{$gt:new Date()}});
 if(!record)return jsonError('This reset link is invalid or has expired. Please request a new one.',400);
 const user=await User.findById(record.user).select('+passwordHash');
 if(!user)return jsonError('Account not found.',404);
 user.passwordHash=await bcrypt.hash(parsed.data.password,12);await user.save();
 record.usedAt=new Date();await record.save();
 return NextResponse.json({message:'Password updated. Please sign in with your new password.'});
}
