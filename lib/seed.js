import bcrypt from 'bcrypt';
import crypto from 'crypto';
import {User,DonorProfile,WelfareOrganization,Donation,DonationRequest,Notification,ActivityLog,SystemSetting} from '@/models/index.js';
import {CATEGORY_IMAGES} from './constants.js';
let seeded=false;
function demoPassword(envKey,label){
 const v=process.env[envKey];
 if(v) return v;
 const generated=crypto.randomBytes(9).toString('base64url');
 console.warn(`[FoodBridge demo] ${label} password (set ${envKey} to control): ${generated}`);
 return generated;
}
export async function seedIfEmpty(){
 if(seeded) return; seeded=true;
 const count=await User.countDocuments();
 if(count>0) return;
 const now=Date.now(), h=3600*1000, d=24*h;
 const hash=async(p)=>bcrypt.hash(p,10);
 const [admin,donor,donor2,welfareUser,pendingUser]=await User.create([
  {name:'FoodBridge Admin',email:process.env.DEMO_ADMIN_EMAIL||'admin@foodbridge.local',passwordHash:await hash(demoPassword('DEMO_ADMIN_PASSWORD','Admin')),role:'admin',area:'Saddar',emailVerified:true,isSample:true},
  {name:'Ayesha Khan',email:process.env.DEMO_DONOR_EMAIL||'donor@foodbridge.local',passwordHash:await hash(demoPassword('DEMO_DONOR_PASSWORD','Donor')),role:'donor',phone:'+92 300 0000001',area:'Clifton',emailVerified:true,isSample:true},
  {name:'Karachi Kitchen Co.',email:'kitchen@foodbridge.local',passwordHash:await hash(crypto.randomBytes(12).toString('hex')),role:'donor',area:'Gulshan-e-Iqbal',emailVerified:true,isSample:true},
  {name:'Hope Welfare Trust',email:process.env.DEMO_WELFARE_EMAIL||'welfare@foodbridge.local',passwordHash:await hash(demoPassword('DEMO_WELFARE_PASSWORD','Welfare')),role:'welfare',phone:'+92 300 0000002',area:'Korangi',emailVerified:true,isSample:true},
  {name:'New Light Foundation',email:'newlight@foodbridge.local',passwordHash:await hash(crypto.randomBytes(12).toString('hex')),role:'welfare',area:'Malir',emailVerified:true,isSample:true},
 ]);
 await DonorProfile.create([
  {user:donor._id,donorType:'Restaurant',businessName:'Ayesha Home Kitchen',area:'Clifton',address:'Clifton Block 5, Karachi',bio:'Community kitchen sharing surplus meals.'},
  {user:donor2._id,donorType:'Caterer',businessName:'Karachi Kitchen Co.',area:'Gulshan-e-Iqbal',address:'Gulshan Block 13, Karachi',bio:'Event catering surplus, packed hygienically.'},
 ]);
 const [org,pendingOrg]=await WelfareOrganization.create([
  {user:welfareUser._id,organizationName:'Hope Welfare Trust',registrationNumber:'KHI-WEL-1001',contactPerson:'Bilal Ahmed',phone:'+92 300 0000002',area:'Korangi',address:'Korangi Industrial Area, Karachi',capacityPerDay:400,preferredCategories:['Cooked Meals','Rice & Biryani','Bread & Bakery'],description:'Daily dastarkhwan serving families in Korangi and Landhi.',verificationStatus:'approved',verifiedAt:new Date(),verifiedBy:admin._id},
  {user:pendingUser._id,organizationName:'New Light Foundation',registrationNumber:'KHI-WEL-1042',contactPerson:'Sara Imran',area:'Malir',address:'Malir City, Karachi',capacityPerDay:150,preferredCategories:['Fresh Produce','Packaged Food'],description:'Neighbourhood food support in Malir.',verificationStatus:'pending',documentNote:'Registration certificate submitted for review (sample).'},
 ]);
 const mk=(o)=>({imageUrl:CATEGORY_IMAGES[o.category],isSample:true,history:[{status:o.status,at:new Date(),note:'Sample seed listing'}],...o});
 const donations=await Donation.create([
  mk({donor:donor._id,title:'Chicken Biryani — 80 servings',category:'Rice & Biryani',description:'Freshly cooked chicken biryani from a community lunch, packed in sealed food-grade boxes. Please collect within the pickup window and keep refrigerated if not served immediately.',quantity:80,unit:'servings',preparedAt:new Date(now-2*h),pickupFrom:new Date(now+1*h),pickupUntil:new Date(now+7*h),expiryAt:new Date(now+10*h),storageConditions:'Refrigerated at 4°C after packing',area:'Clifton',pickupAddress:'Clifton Block 5, near Boat Basin, Karachi',specialInstructions:'Ring the kitchen bell at the side gate.',status:'Available'}),
  mk({donor:donor2._id,title:'Assorted Bakery Items',category:'Bread & Bakery',description:'Bread loaves, buns and plain cakes baked this morning. Suitable for same-day distribution.',quantity:45,unit:'boxes',preparedAt:new Date(now-5*h),pickupFrom:new Date(now+2*h),pickupUntil:new Date(now+9*h),expiryAt:new Date(now+20*h),storageConditions:'Room temperature, sealed boxes',area:'Gulshan-e-Iqbal',pickupAddress:'Gulshan Block 13, Karachi',status:'Available'}),
  mk({donor:donor._id,title:'Fresh Vegetable Crates',category:'Fresh Produce',description:'Mixed seasonal vegetables — potatoes, onions, tomatoes and greens. Sorted and cleaned.',quantity:120,unit:'kg',preparedAt:new Date(now-8*h),pickupFrom:new Date(now+3*h),pickupUntil:new Date(now+26*h),expiryAt:new Date(now+48*h),storageConditions:'Cool, ventilated storage',area:'PECHS',pickupAddress:'PECHS Block 2, Karachi',status:'Available'}),
  mk({donor:donor2._id,title:'Daal and Rice Meal Boxes',category:'Cooked Meals',description:'Balanced meal boxes with daal, rice and salad, prepared for a cancelled corporate order.',quantity:150,unit:'servings',preparedAt:new Date(now-3*h),pickupFrom:new Date(now+1*h),pickupUntil:new Date(now+6*h),expiryAt:new Date(now+9*h),storageConditions:'Hot-held then refrigerated',area:'DHA',pickupAddress:'DHA Phase 6, Karachi',status:'Requested',reservedQuantity:0}),
  mk({donor:donor._id,title:'Milk and Yogurt Packs',category:'Dairy',description:'Sealed milk and yogurt packs within date, kept continuously refrigerated.',quantity:60,unit:'packets',preparedAt:new Date(now-26*h),pickupFrom:new Date(now+2*h),pickupUntil:new Date(now+12*h),expiryAt:new Date(now+72*h),storageConditions:'Refrigerated at 3–5°C',area:'Bahadurabad',pickupAddress:'Bahadurabad, Karachi',status:'Available'}),
  mk({donor:donor2._id,title:'Ramadan Ration Packs (Completed Sample)',category:'Packaged Food',description:'Dry ration packs distributed through a verified welfare partner.',quantity:200,unit:'packets',preparedAt:new Date(now-12*d),pickupFrom:new Date(now-11*d),pickupUntil:new Date(now-10*d),expiryAt:new Date(now+30*d),storageConditions:'Dry storage',area:'North Nazimabad',pickupAddress:'North Nazimabad, Karachi',status:'Completed',reservedQuantity:200}),
  mk({donor:donor._id,title:'Fruit Boxes for Distribution',category:'Fresh Produce',description:'Bananas, apples and oranges in good condition from a wholesale surplus.',quantity:90,unit:'kg',preparedAt:new Date(now-10*h),pickupFrom:new Date(now+4*h),pickupUntil:new Date(now+28*h),expiryAt:new Date(now+60*h),storageConditions:'Cool storage',area:'Saddar',pickupAddress:'Saddar, Karachi',status:'Available'}),
  mk({donor:donor2._id,title:'Wedding Dinner Surplus — Qorma & Naan',category:'Cooked Meals',description:'Unserved qorma and naan from a wedding dinner, packed immediately after the event in sealed containers.',quantity:220,unit:'servings',preparedAt:new Date(now-4*h),pickupFrom:new Date(now+1*h),pickupUntil:new Date(now+5*h),expiryAt:new Date(now+8*h),storageConditions:'Refrigerated after packing',area:'Gulistan-e-Johar',pickupAddress:'Gulistan-e-Johar Block 15, Karachi',status:'Available'}),
 ]);
 // historical completed donations for charts (sample)
 const hist=[];
 for(let i=0;i<24;i++){
   const when=new Date(now-(i*9+3)*d);
   hist.push(mk({donor:i%2?donor._id:donor2._id,title:`Sample completed donation ${i+1}`,category:['Cooked Meals','Rice & Biryani','Bread & Bakery','Fresh Produce','Packaged Food'][i%5],description:'Sample historical record for demonstration charts.',quantity:40+((i*37)%180),unit:'servings',preparedAt:when,pickupFrom:when,pickupUntil:new Date(when.getTime()+6*h),expiryAt:new Date(when.getTime()+12*h),storageConditions:'As labelled',area:['Clifton','Korangi','Gulshan-e-Iqbal','Malir','Saddar','Lyari'][i%6],pickupAddress:'Karachi (sample)',status:'Completed',reservedQuantity:40+((i*37)%180),createdAt:when,updatedAt:when}));
 }
 await Donation.create(hist);
 const req=await DonationRequest.create({donation:donations[3]._id,organization:org._id,requestedBy:welfareUser._id,donor:donor2._id,quantity:100,unit:'servings',collectionDetails:'Our van can collect within the pickup window. Two volunteers will load.',plannedPickupAt:new Date(now+3*h),status:'Pending',history:[{status:'Pending',at:new Date(),by:welfareUser._id}]});
 await Notification.create([
  {user:donor2._id,type:'request',title:'New donation request',message:'Hope Welfare Trust requested 100 servings of Daal and Rice Meal Boxes.',link:'/donor/requests'},
  {user:admin._id,type:'verification',title:'Organization awaiting verification',message:'New Light Foundation submitted a verification request.',link:'/admin/verification'},
  {user:welfareUser._id,type:'system',title:'Welcome to FoodBridge',message:'Your organization is verified. You can now request available food.',link:'/welfare/browse'},
 ]);
 await ActivityLog.create([
  {actor:admin._id,actorName:'FoodBridge Admin',action:'org.approved',entity:'WelfareOrganization',entityId:String(org._id),details:'Hope Welfare Trust approved (sample seed)'},
  {actor:donor._id,actorName:'Ayesha Khan',action:'donation.created',entity:'Donation',entityId:String(donations[0]._id),details:'Chicken Biryani — 80 servings (sample seed)'},
 ]);
 await SystemSetting.create([
  {key:'platformName',value:'FOODBRIDGE'},{key:'supportEmail',value:'support@foodbridge.local'},{key:'city',value:'Karachi'},
  {key:'allowRegistrations',value:true},{key:'pickupCodeExpiryHours',value:24},{key:'announcement',value:''},
 ]);
 console.log('[FoodBridge] Sample data seeded (clearly labelled sample listings + demo accounts).');
}
