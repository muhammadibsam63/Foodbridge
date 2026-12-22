import {NextResponse} from 'next/server';
import {connectDB} from '@/lib/mongodb.js';
import {DonationRequest,WelfareOrganization} from '@/models/index.js';
import {requireUser} from '@/lib/permissions.js';
import {serializeRequest} from '@/services/serializers.js';
export async function GET(req){
 const auth=await requireUser(['donor','welfare','admin']);if(auth.error)return auth.error;
 await connectDB();
 const sp=new URL(req.url).searchParams;const filter={};
 if(auth.user.role==='donor')filter.donor=auth.user._id;
 if(auth.user.role==='welfare'){const org=await WelfareOrganization.findOne({user:auth.user._id}).lean();filter.organization=org?._id;}
 const status=sp.get('status');if(status)filter.status=status;
 const page=Math.max(1,Number(sp.get('page'))||1),limit=Math.min(50,Number(sp.get('limit'))||20);
 const [items,total]=await Promise.all([
  DonationRequest.find(filter).populate('donation').populate('organization','organizationName area phone verificationStatus').populate('donor','name phone').sort({createdAt:-1}).skip((page-1)*limit).limit(limit).lean(),
  DonationRequest.countDocuments(filter)]);
 const includeAddress=auth.user.role!=='welfare';
 return NextResponse.json({requests:items.map(r=>serializeRequest(r,{includeAddress:includeAddress||['Accepted','Ready for Pickup','Picked Up','Completed'].includes(r.status)})),total,page,pages:Math.max(1,Math.ceil(total/limit))});
}
