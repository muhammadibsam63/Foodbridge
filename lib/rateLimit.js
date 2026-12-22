const hits=new Map();
export function rateLimit(key,limit=20,windowMs=60000){
 const now=Date.now();const arr=(hits.get(key)||[]).filter(t=>now-t<windowMs);
 if(arr.length>=limit)return false;
 arr.push(now);hits.set(key,arr);return true;
}
export function clientKey(req,scope){const ip=req.headers.get('x-forwarded-for')?.split(',')[0]||'local';return scope+':'+ip;}
