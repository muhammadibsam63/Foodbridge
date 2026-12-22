import {NextResponse} from 'next/server';
import {jwtVerify} from 'jose';
const AREAS={donor:'/donor',welfare:'/welfare',admin:'/admin'};
export async function middleware(req){
 const {pathname}=req.nextUrl;
 const area=Object.keys(AREAS).find(r=>pathname===AREAS[r]||pathname.startsWith(AREAS[r]+'/'));
 if(!area)return NextResponse.next();
 const token=req.cookies.get('fb_session')?.value;
 const loginUrl=new URL('/login',req.url);loginUrl.searchParams.set('next',pathname);
 if(!token)return NextResponse.redirect(loginUrl);
 try{
  const secret=new TextEncoder().encode(process.env.AUTH_SECRET||'foodbridge-dev-only-secret-change-me');
  const {payload}=await jwtVerify(token,secret);
  if(payload.role!==area){
   const dest=AREAS[payload.role]||'/login';
   return NextResponse.redirect(new URL(dest,req.url));
  }
  return NextResponse.next();
 }catch{return NextResponse.redirect(loginUrl);}
}
export const config={matcher:['/donor/:path*','/welfare/:path*','/admin/:path*']};
