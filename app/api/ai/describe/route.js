import {NextResponse} from 'next/server';
import {z} from 'zod';
import {askAI,aiConfigured,providerLabel,AI_SYSTEM} from '@/lib/gemini.js';
import {requireUser,jsonError} from '@/lib/permissions.js';
export async function POST(req){
 const auth=await requireUser(['donor','admin']);if(auth.error)return auth.error;
 let body;try{body=await req.json();}catch{return jsonError('Invalid request.');}
 const parsed=z.object({title:z.string().trim().min(2).max(140),category:z.string().max(60),quantity:z.coerce.number().positive().max(100000),unit:z.string().max(30),storageConditions:z.string().max(300).optional().default(''),notes:z.string().max(500).optional().default('')}).safeParse(body);
 if(!parsed.success)return jsonError('Please add a title, category and quantity first.',422);
 const d=parsed.data;
 let description=null,mode='basic';
 if(aiConfigured()){
  try{const r=await askAI(`Write a clear, honest food donation description (90-130 words, basic English) for: title “${d.title}”, category ${d.category}, quantity ${d.quantity} ${d.unit}, storage: ${d.storageConditions||'not specified'}, donor notes: ${d.notes||'none'}. Mention quantity, packing/storage if given, and that the collecting organization should check preparation time and condition on arrival. Do NOT claim the food is certified safe. Do not invent ingredients or times.`,{system:AI_SYSTEM});if(r){description=r.text;mode=r.provider;}}catch(e){console.error('AI describe failed',e.message);}
 }
 if(!description){
  description=`${d.quantity} ${d.unit} of ${d.title.toLowerCase()} (${d.category}) available for collection by a verified welfare organization in Karachi.${d.storageConditions?` Storage: ${d.storageConditions}.`:''}${d.notes?` ${d.notes}`:''} Please collect within the pickup window shown on this listing. The collecting organization should check the preparation time, packaging and condition of the food on arrival, and keep it at a safe temperature until distribution.`;
 }
 return NextResponse.json({description,mode,modeLabel:(mode==='basic'?'Basic mode template (no AI key configured)':providerLabel(mode).replace('Powered by','Generated with'))+' — please review and edit before publishing'});
}
