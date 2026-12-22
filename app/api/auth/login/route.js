import {NextResponse} from 'next/server';
import bcrypt from 'bcrypt';
import {connectDB} from '@/lib/mongodb.js';
import {User} from '@/models/index.js';
import {loginSchema,zodError} from '@/lib/validation.js';
import {createSession,publicUser} from '@/lib/auth.js';
import {jsonError} from '@/lib/permissions.js';
import {rateLimit,clientKey} from '@/lib/rateLimit.js';
export async function POST(req){
 if(!rateLimit(clientKey(req,'login'),15,60000))return jsonError('Too many sign-in attempts. Please wait a minute.',429);
 let body;try{body=await req.json();}catch{return jsonError('Invalid request.');}
 const parsed=loginSchema.safeParse(body);if(!parsed.success)return jsonError(zodError(parsed.error),422);
 await connectDB();
 const user=await User.findOne({email:parsed.data.email}).select('+passwordHash');
 if(!user||!(await bcrypt.compare(parsed.data.password,user.passwordHash)))return jsonError('Email or password is incorrect.',401);
 if(user.status==='suspended')return jsonError('This account has been suspended. Please contact support.',403);
 user.lastLoginAt=new Date();await user.save();
 await createSession(user);
 return NextResponse.json({user:publicUser(user),redirect:user.role==='admin'?'/admin':user.role==='welfare'?'/welfare':'/donor'});
}
