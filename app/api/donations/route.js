import {NextResponse} from 'next/server';
import {connectDB} from '@/lib/mongodb.js';
import {Donation} from '@/models/index.js';
import {donationSchema,zodError,safeSearchRegex} from '@/lib/validation.js';
import {requireUser,jsonError} from '@/lib/permissions.js';
import {serializeDonation} from '@/services/serializers.js';
import {logActivity} from '@/lib/notify.js';
import {CATEGORIES,AREAS,CATEGORY_IMAGES} from '@/lib/constants.js';
export async function GET(req){
 await connectDB();
 const sp=new URL(req.url).searchParams;
 const mine=sp.get('mine')==='1';
 let user=null;
 if(mine){const auth=await requireUser(['donor','admin']);if(auth.error)return auth.error;user=auth.user;}
 const filter={};
 if(mine&&user.role==='donor')filter.donor=user._id;
 else if(!mine)filter.status={$in:['Available','Requested','Accepted']};
 const status=sp.get('status');if(status&&mine)filter.status=status;
 const category=sp.get('category');if(category&&CATEGORIES.includes(category))filter.category=category;
 const area=sp.get('area');if(area&&AREAS.includes(area))filter.area=area;
 const q=sp.get('q');if(q)filter.$or=[{title:safeSearchRegex(q)},{description:safeSearchRegex(q)},{category:safeSearchRegex(q)}];
 const minQty=Number(sp.get('minQuantity'));if(minQty>0)filter.quantity={$gte:minQty};
 const page=Math.max(1,Number(sp.get('page'))||1),limit=Math.min(50,Math.max(1,Number(sp.get('limit'))||12));
 const [items,total]=await Promise.all([
  Donation.find(filter).populate('donor','name').sort({createdAt:-1}).skip((page-1)*limit).limit(limit).lean(),
  Donation.countDocuments(filter)]);
 return NextResponse.json({donations:items.map(d=>serializeDonation(d,{includeAddress:!!mine})),total,page,pages:Math.max(1,Math.ceil(total/limit))});
}
export async function POST(req){
 const auth=await requireUser(['donor']);if(auth.error)return auth.error;
 let body;try{body=await req.json();}catch{return jsonError('Invalid request.');}
 const parsed=donationSchema.safeParse(body);if(!parsed.success)return jsonError(zodError(parsed.error),422);
 const d=parsed.data;const now=new Date();
 if(d.status==='Available'){
  if(d.pickupUntil<=now)return jsonError('The pickup window has already ended. Please choose a future time.',422);
  if(d.expiryAt&&d.expiryAt<=now)return jsonError('This food is past its expiry time and cannot be listed.',422);
  if(d.preparedAt>now)return jsonError('Preparation time cannot be in the future.',422);
 }
 await connectDB();
 const donation=await Donation.create({...d,donor:auth.user._id,imageUrl:d.imageUrl||CATEGORY_IMAGES[d.category],history:[{status:d.status,at:now,by:auth.user._id,note:'Donation created'}]});
 await logActivity(auth.user,'donation.created','Donation',donation._id,donation.title);
 return NextResponse.json({donation:serializeDonation(donation,{includeAddress:true}),message:d.status==='Draft'?'Draft saved.':'Donation published. Verified welfare organizations can now request it.'},{status:201});
}
