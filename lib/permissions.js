import {NextResponse} from 'next/server';
import {getSessionUser} from './auth.js';
export function jsonError(message,status=400,extra={}){return NextResponse.json({error:message,...extra},{status});}
export async function requireUser(roles){
 const user=await getSessionUser();
 if(!user)return{error:jsonError('Please sign in to continue.',401)};
 if(roles&&!roles.includes(user.role))return{error:jsonError('You do not have permission to do this.',403)};
 return{user};
}
