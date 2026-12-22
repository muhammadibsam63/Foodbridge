import {NextResponse} from 'next/server';
import {z} from 'zod';
import {askAI,aiConfigured,providerLabel,AI_SYSTEM} from '@/lib/gemini.js';
import {connectDB} from '@/lib/mongodb.js';
import {Donation,Conversation,Message} from '@/models/index.js';
import {getSessionUser} from '@/lib/auth.js';
import {jsonError} from '@/lib/permissions.js';
import {rateLimit,clientKey} from '@/lib/rateLimit.js';
function fallbackAnswer(q,activeCount){
 const s=q.toLowerCase();
 if(s.includes('donat')&&(s.includes('how')||s.includes('add')||s.includes('give')))return 'To donate: create a donor account, open “Add Food Donation”, enter the food details, quantity, preparation time and pickup window, then publish. Verified welfare organizations can request it, and you approve each request. You will get a notification for every request.';
 if(s.includes('register')||s.includes('organization')||s.includes('welfare'))return 'Welfare organizations register from “Get Started → Welfare Organization”. An admin verifies the organization before it can request food. Verification keeps the platform safe and trusted.';
 if(s.includes('pickup')||s.includes('code'))return 'After a donor accepts a request, the organization receives a one-time 6-digit pickup code. At pickup, the code is entered in Pickup Verification. Each code works only once and expires, so duplicate pickups are prevented.';
 if(s.includes('safe')||s.includes('expir')||s.includes('spoil'))return 'FoodBridge never certifies food as safe. Always check the preparation time, storage conditions and expiry shown on the listing. Do not use food that smells off, looks spoiled, or was left unrefrigerated for too long. When in doubt, throw it out.';
 if(s.includes('available')||s.includes('food near')||s.includes('find'))return `There are currently ${activeCount} active donation listing(s) on FoodBridge. Open “Available Food” to search by category and Karachi area. Exact pickup addresses are shared only after a donor accepts a request.`;
 if(s.includes('karachi')||s.includes('area'))return 'FoodBridge works across Karachi areas including Clifton, DHA, Gulshan-e-Iqbal, Korangi, Malir, Lyari, Saddar and more. Listings show the approximate area publicly.';
 return 'I can help with donating food, organization registration, requesting food, pickup codes and food safety guidance. Try asking: “How do I donate food?” or “How does pickup verification work?”';
}
export async function POST(req){
 if(!rateLimit(clientKey(req,'ai-chat'),30,60000))return jsonError('Too many messages. Please wait a minute.',429);
 let body;try{body=await req.json();}catch{return jsonError('Invalid request.');}
 const parsed=z.object({message:z.string().trim().min(1).max(1000)}).safeParse(body);
 if(!parsed.success)return jsonError('Please type a question first.',422);
 await connectDB();
 const activeCount=await Donation.countDocuments({status:{$in:['Available','Requested','Accepted']}});
 let answer=null,mode='basic';
 if(aiConfigured()){
  try{const r=await askAI(`Platform facts: FoodBridge connects Karachi food donors with verified welfare organizations. Active listings right now: ${activeCount}. Donors publish donations; verified organizations request; donors accept/reject; a one-time 6-digit pickup code verifies pickup; admins verify organizations.\n\nUser question: ${parsed.data.message}`,{system:AI_SYSTEM});if(r){answer=r.text;mode=r.provider;}}catch(e){console.error('AI chat failed',e.message);}
 }
 if(!answer)answer=fallbackAnswer(parsed.data.message,activeCount);
 try{const user=await getSessionUser();const conv=await Conversation.create({user:user?._id||undefined});await Message.create([{conversation:conv._id,role:'user',content:parsed.data.message},{conversation:conv._id,role:'assistant',content:answer}]);}catch{}
 return NextResponse.json({answer,mode,modeLabel:providerLabel(mode)});
}
