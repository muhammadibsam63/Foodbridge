// Server-side only. Never import this from client components.
// Primary provider: Google Gemini (GEMINI_API_KEY).
// Secondary provider: OpenRouter (OPENROUTER_API_KEY) — used when no Gemini
// key is configured or Gemini fails. Responses are always labelled with the
// provider that actually answered; with neither key, callers use a clearly
// labelled grounded basic fallback.
const GEMINI_MODEL=process.env.GEMINI_MODEL||'gemini-2.0-flash';
const OPENROUTER_MODEL=process.env.OPENROUTER_MODEL||'openrouter/free';
export function geminiConfigured(){return !!process.env.GEMINI_API_KEY;}
export function openRouterConfigured(){return !!process.env.OPENROUTER_API_KEY;}
export function aiConfigured(){return geminiConfigured()||openRouterConfigured();}
export function providerLabel(provider){
 if(provider==='gemini')return 'Powered by Google Gemini';
 if(provider==='openrouter')return 'Powered by OpenRouter (Gemini key not configured)';
 return 'Basic mode · answers from platform information (no AI key configured)';
}
async function askGeminiRaw(prompt,{system='',timeoutMs=20000}={}){
 const ctrl=new AbortController();const timer=setTimeout(()=>ctrl.abort(),timeoutMs);
 try{
  const res=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,{
   method:'POST',signal:ctrl.signal,
   headers:{'Content-Type':'application/json','x-goog-api-key':process.env.GEMINI_API_KEY},
   body:JSON.stringify({systemInstruction:system?{parts:[{text:system}]}:undefined,contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:0.4,maxOutputTokens:800}})
  });
  if(!res.ok) throw new Error('Gemini request failed: '+res.status);
  const data=await res.json();
  return data?.candidates?.[0]?.content?.parts?.map(p=>p.text).join('')?.trim()||null;
 }finally{clearTimeout(timer);}
}
async function askOpenRouterRaw(prompt,{system='',timeoutMs=30000}={}){
 const ctrl=new AbortController();const timer=setTimeout(()=>ctrl.abort(),timeoutMs);
 try{
  const res=await fetch('https://openrouter.ai/api/v1/chat/completions',{
   method:'POST',signal:ctrl.signal,
   headers:{'Content-Type':'application/json','Authorization':`Bearer ${process.env.OPENROUTER_API_KEY}`,'X-Title':'FOODBRIDGE'},
   body:JSON.stringify({model:OPENROUTER_MODEL,messages:[
     ...(system?[{role:'system',content:system}]:[]),
     {role:'user',content:prompt}],temperature:0.4,max_tokens:800})
  });
  if(!res.ok) throw new Error('OpenRouter request failed: '+res.status);
  const data=await res.json();
  return data?.choices?.[0]?.message?.content?.trim()||null;
 }finally{clearTimeout(timer);}
}
// Returns {text, provider} or null when no provider is configured / all fail.
export async function askAI(prompt,options={}){
 if(geminiConfigured()){
  try{const text=await askGeminiRaw(prompt,options);if(text)return{text,provider:'gemini'};}
  catch(e){console.error('Gemini failed, trying secondary provider:',e.message);}
 }
 if(openRouterConfigured()){
  try{const text=await askOpenRouterRaw(prompt,options);if(text)return{text,provider:'openrouter'};}
  catch(e){console.error('OpenRouter failed:',e.message);}
 }
 return null;
}
// Backwards-compatible helper returning text only.
export async function askGemini(prompt,options={}){
 const r=await askAI(prompt,options);return r?r.text:null;
}
export const AI_SYSTEM=`You are the FoodBridge assistant for a Karachi food donation platform.
Rules: be concise and helpful; use basic English; never certify food as safe; never invent donations, organizations, statistics or availability; if information is missing, say so; encourage checking preparation time, storage and expiry, and discarding food that smells off, was left unrefrigerated too long, or looks spoiled.`;
