import {NextResponse} from 'next/server';
import {z} from 'zod';
import {askAI,aiConfigured,providerLabel,AI_SYSTEM} from '@/lib/gemini.js';
import {requireUser,jsonError} from '@/lib/permissions.js';
export async function POST(req){
 const auth=await requireUser();if(auth.error)return auth.error;
 let body;try{body=await req.json();}catch{return jsonError('Invalid request.');}
 const parsed=z.object({category:z.string().max(60),preparedAt:z.string().optional().default(''),storageConditions:z.string().max(300).optional().default(''),expiryAt:z.string().optional().default('')}).safeParse(body);
 if(!parsed.success)return jsonError('Please complete the food details first.',422);
 const d=parsed.data;const flags=[];const now=Date.now();
 const prepared=d.preparedAt?new Date(d.preparedAt).getTime():null;
 const cooked=['Cooked Meals','Rice & Biryani','Dairy'].includes(d.category);
 if(!d.preparedAt)flags.push('Preparation time is missing — add it so organizations can judge freshness.');
 if(!d.storageConditions)flags.push('Storage conditions are missing — say whether the food was refrigerated, hot-held or kept at room temperature.');
 if(prepared&&cooked&&(now-prepared)>6*3600*1000&&!/refriger|fridge|cold|chill/i.test(d.storageConditions))flags.push('This cooked food was prepared more than 6 hours ago without clear refrigeration. This is a concern — do not list it unless it was kept safely refrigerated.');
 if(prepared&&(now-prepared)>24*3600*1000&&cooked)flags.push('Cooked food prepared over 24 hours ago needs extra care. Many organizations will not accept it.');
 if(d.expiryAt&&new Date(d.expiryAt).getTime()<=now)flags.push('The expiry time has passed. This food must not be listed.');
 if(!d.expiryAt)flags.push('No expiry / safe-use deadline given — adding one helps organizations plan distribution.');
 let guidance=null,mode='basic';
 if(aiConfigured()){
  try{const r=await askAI(`Give short educational food-safety guidance (bullet points, basic English) for a ${d.category} donation prepared at ${d.preparedAt||'unknown time'}, storage: ${d.storageConditions||'not specified'}, expiry: ${d.expiryAt||'not specified'}. Flags already detected: ${flags.join(' ')||'none'}. Never certify the food as safe.`,{system:AI_SYSTEM});if(r){guidance=r.text;mode=r.provider;}}catch(e){console.error('AI safety failed',e.message);}
 }
 if(!guidance)guidance='General guidance: keep cooked food hot (above 60°C) or refrigerated (below 5°C); avoid leaving cooked food at room temperature for more than 2 hours; use clean, sealed, food-grade containers; label the preparation time; and discard anything that smells off, looks spoiled, or has damaged packaging. This guidance is educational only and does not certify any food as safe.';
 return NextResponse.json({flags,guidance,mode,modeLabel:mode==='basic'?'Basic mode guidance (no AI key configured)':providerLabel(mode),disclaimer:'AI guidance never certifies food as safe. Final judgement rests with the donor and collecting organization.'});
}
