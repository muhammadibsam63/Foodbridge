import {SignJWT,jwtVerify} from 'jose';
import {cookies} from 'next/headers';
import crypto from 'crypto';
import {connectDB} from './mongodb.js';
import {User} from '@/models/index.js';
const COOKIE='fb_session';
function secret(){const s=process.env.AUTH_SECRET;if(!s){if(process.env.NODE_ENV==='production')throw new Error('AUTH_SECRET is required in production.');return new TextEncoder().encode('foodbridge-dev-only-secret-change-me');}return new TextEncoder().encode(s);}
export async function createSession(user){
 const token=await new SignJWT({sub:String(user._id),role:user.role,name:user.name,email:user.email}).setProtectedHeader({alg:'HS256'}).setIssuedAt().setExpirationTime('7d').sign(secret());
 const jar=await cookies();
 jar.set(COOKIE,token,{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',path:'/',maxAge:7*24*3600});
 return token;
}
export async function destroySession(){const jar=await cookies();jar.delete(COOKIE);}
export async function getSessionUser(){
 try{
  const jar=await cookies();const token=jar.get(COOKIE)?.value;if(!token)return null;
  const {payload}=await jwtVerify(token,secret());
  await connectDB();
  const user=await User.findById(payload.sub).lean();
  if(!user||user.status==='suspended')return null;
  return {...user,_id:String(user._id)};
 }catch{return null;}
}
export function hashToken(t){return crypto.createHash('sha256').update(t).digest('hex');}
export function randomToken(){return crypto.randomBytes(32).toString('hex');}
export function publicUser(u){if(!u)return null;return{id:String(u._id||u.id),name:u.name,email:u.email,role:u.role,phone:u.phone||'',area:u.area||'',status:u.status,emailVerified:!!u.emailVerified,createdAt:u.createdAt};}
export {COOKIE};
