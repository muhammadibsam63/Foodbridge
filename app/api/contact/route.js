import {NextResponse} from 'next/server';
import {connectDB} from '@/lib/mongodb.js';
import {ContactMessage} from '@/models/index.js';
import {contactSchema,zodError} from '@/lib/validation.js';
import {jsonError} from '@/lib/permissions.js';
import {rateLimit,clientKey} from '@/lib/rateLimit.js';
export async function POST(req){
 if(!rateLimit(clientKey(req,'contact'),5,60000))return jsonError('Too many messages. Please wait a minute.',429);
 let body;try{body=await req.json();}catch{return jsonError('Invalid request.');}
 const parsed=contactSchema.safeParse(body);if(!parsed.success)return jsonError(zodError(parsed.error),422);
 await connectDB();await ContactMessage.create(parsed.data);
 return NextResponse.json({message:'Thank you. Your message has been received and saved.'},{status:201});
}
