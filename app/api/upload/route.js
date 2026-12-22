import {NextResponse} from 'next/server';
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import {requireUser,jsonError} from '@/lib/permissions.js';
export async function POST(req){
 const auth=await requireUser(['donor','welfare','admin']);if(auth.error)return auth.error;
 let form;try{form=await req.formData();}catch{return jsonError('Invalid upload.');}
 const file=form.get('file');
 if(!file||typeof file==='string')return jsonError('Please choose an image file.',422);
 const allowed=['image/jpeg','image/png','image/webp','image/gif'];
 if(!allowed.includes(file.type))return jsonError('Only JPG, PNG, WebP or GIF images are allowed.',422);
 if(file.size>5*1024*1024)return jsonError('Image must be 5 MB or smaller.',422);
 const buffer=Buffer.from(await file.arrayBuffer());
 if(process.env.CLOUDINARY_CLOUD_NAME&&process.env.CLOUDINARY_API_KEY&&process.env.CLOUDINARY_API_SECRET){
  try{
   const {v2:cloudinary}=await import('cloudinary');
   cloudinary.config({cloud_name:process.env.CLOUDINARY_CLOUD_NAME,api_key:process.env.CLOUDINARY_API_KEY,api_secret:process.env.CLOUDINARY_API_SECRET});
   const result=await new Promise((resolve,reject)=>{const s=cloudinary.uploader.upload_stream({folder:'foodbridge'},(e,r)=>e?reject(e):resolve(r));s.end(buffer);});
   return NextResponse.json({url:result.secure_url,storage:'cloudinary'});
  }catch(e){return jsonError('Cloudinary upload failed: '+e.message,502);}
 }
 const ext=file.type.split('/')[1].replace('jpeg','jpg');
 const name=`${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
 const dir=path.join(process.cwd(),'public','uploads');
 await fs.mkdir(dir,{recursive:true});
 await fs.writeFile(path.join(dir,name),buffer);
 return NextResponse.json({url:`/uploads/${name}`,storage:'local',note:'Cloudinary is not configured, so the image was stored on this server.'});
}
