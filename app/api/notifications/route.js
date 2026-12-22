import {NextResponse} from 'next/server';
import {connectDB} from '@/lib/mongodb.js';
import {Notification} from '@/models/index.js';
import {requireUser,jsonError} from '@/lib/permissions.js';
export async function GET(){
 const auth=await requireUser();if(auth.error)return auth.error;
 await connectDB();
 const items=await Notification.find({user:auth.user._id}).sort({createdAt:-1}).limit(60).lean();
 const unread=items.filter(n=>!n.read).length;
 return NextResponse.json({notifications:items.map(n=>({id:String(n._id),type:n.type,title:n.title,message:n.message,link:n.link,read:n.read,createdAt:n.createdAt})),unread});
}
export async function PATCH(req){
 const auth=await requireUser();if(auth.error)return auth.error;
 let body={};try{body=await req.json();}catch{}
 await connectDB();
 if(body.all){await Notification.updateMany({user:auth.user._id,read:false},{$set:{read:true}});}
 else if(body.id){await Notification.updateOne({_id:body.id,user:auth.user._id},{$set:{read:true}});}
 else return jsonError('Nothing to update.',422);
 return NextResponse.json({ok:true});
}
