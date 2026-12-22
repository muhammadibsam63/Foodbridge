import {NextResponse} from 'next/server';
import {connectDB} from '@/lib/mongodb.js';
import {User} from '@/models/index.js';
import {hashToken} from '@/lib/auth.js';
import {jsonError} from '@/lib/permissions.js';
export async function POST(req){
 let body;try{body=await req.json();}catch{return jsonError('Invalid request.');}
 if(!body.token||typeof body.token!=='string')return jsonError('Verification token is required.',422);
 await connectDB();
 const user=await User.findOne({verificationTokenHash:hashToken(body.token),verificationExpires:{$gt:new Date()}}).select('+verificationTokenHash');
 if(!user)return jsonError('This verification link is invalid or has expired.',400);
 user.emailVerified=true;user.verificationTokenHash=undefined;user.verificationExpires=undefined;await user.save();
 return NextResponse.json({message:'Email verified successfully. Thank you.'});
}
