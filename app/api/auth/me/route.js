import {NextResponse} from 'next/server';
import {getSessionUser,publicUser} from '@/lib/auth.js';
import {connectDB} from '@/lib/mongodb.js';
import {WelfareOrganization,DonorProfile,Notification} from '@/models/index.js';
export async function GET(){
 const user=await getSessionUser();
 if(!user)return NextResponse.json({user:null});
 await connectDB();
 let organization=null,donorProfile=null;
 if(user.role==='welfare'){const o=await WelfareOrganization.findOne({user:user._id}).lean();if(o)organization={id:String(o._id),organizationName:o.organizationName,area:o.area,verificationStatus:o.verificationStatus,capacityPerDay:o.capacityPerDay,preferredCategories:o.preferredCategories};}
 if(user.role==='donor'){const p=await DonorProfile.findOne({user:user._id}).lean();if(p)donorProfile={donorType:p.donorType,businessName:p.businessName,area:p.area};}
 const unread=await Notification.countDocuments({user:user._id,read:false});
 return NextResponse.json({user:publicUser(user),organization,donorProfile,unreadNotifications:unread});
}
