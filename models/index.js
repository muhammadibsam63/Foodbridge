import mongoose from 'mongoose';
const {Schema}=mongoose;
const opts={timestamps:true};
function model(name,schema){return mongoose.models[name]||mongoose.model(name,schema);}
const userSchema=new Schema({
 name:{type:String,required:true,trim:true,maxlength:120},
 email:{type:String,required:true,unique:true,lowercase:true,trim:true,index:true},
 passwordHash:{type:String,required:true,select:false},
 role:{type:String,enum:['donor','welfare','admin'],required:true,index:true},
 phone:{type:String,trim:true,default:''},
 area:{type:String,trim:true,default:''},
 status:{type:String,enum:['active','suspended'],default:'active',index:true},
 emailVerified:{type:Boolean,default:false},
 verificationTokenHash:{type:String,select:false},
 verificationExpires:{type:Date},
 lastLoginAt:{type:Date},
 isSample:{type:Boolean,default:false}
},opts);
export const User=model('User',userSchema);
const donorSchema=new Schema({user:{type:Schema.Types.ObjectId,ref:'User',required:true,unique:true,index:true},donorType:{type:String,enum:['Individual','Restaurant','Hotel','Bakery','Caterer','Grocery','Other'],default:'Individual'},businessName:{type:String,default:''},address:{type:String,default:''},area:{type:String,default:''},bio:{type:String,default:'',maxlength:600}},opts);
export const DonorProfile=model('DonorProfile',donorSchema);
const orgSchema=new Schema({
 user:{type:Schema.Types.ObjectId,ref:'User',required:true,unique:true,index:true},
 organizationName:{type:String,required:true,trim:true},
 registrationNumber:{type:String,default:''},contactPerson:{type:String,default:''},
 phone:{type:String,default:''},address:{type:String,default:''},area:{type:String,default:'',index:true},
 capacityPerDay:{type:Number,default:100,min:0},preferredCategories:{type:[String],default:[]},
 description:{type:String,default:'',maxlength:1000},documentNote:{type:String,default:''},
 verificationStatus:{type:String,enum:['pending','approved','rejected'],default:'pending',index:true},
 verificationNote:{type:String,default:''},verifiedAt:{type:Date},verifiedBy:{type:Schema.Types.ObjectId,ref:'User'}
},opts);
export const WelfareOrganization=model('WelfareOrganization',orgSchema);
const donationSchema=new Schema({
 donor:{type:Schema.Types.ObjectId,ref:'User',required:true,index:true},
 title:{type:String,required:true,trim:true,maxlength:140},
 category:{type:String,required:true,index:true},description:{type:String,required:true,maxlength:2000},
 quantity:{type:Number,required:true,min:0.1},unit:{type:String,required:true},
 reservedQuantity:{type:Number,default:0,min:0},
 preparedAt:{type:Date,required:true},pickupFrom:{type:Date,required:true},pickupUntil:{type:Date,required:true},
 expiryAt:{type:Date},storageConditions:{type:String,default:''},
 imageUrl:{type:String,default:''},area:{type:String,required:true,index:true},
 pickupAddress:{type:String,required:true},specialInstructions:{type:String,default:'',maxlength:600},
 status:{type:String,enum:['Draft','Available','Requested','Accepted','Ready for Pickup','Picked Up','Completed','Cancelled','Rejected','Expired'],default:'Available',index:true},
 isSample:{type:Boolean,default:false},
 history:{type:[{status:String,at:{type:Date,default:Date.now},by:{type:Schema.Types.ObjectId,ref:'User'},note:String}],default:[]}
},opts);
donationSchema.index({status:1,createdAt:-1});
export const Donation=model('Donation',donationSchema);
const requestSchema=new Schema({
 donation:{type:Schema.Types.ObjectId,ref:'Donation',required:true,index:true},
 organization:{type:Schema.Types.ObjectId,ref:'WelfareOrganization',required:true,index:true},
 requestedBy:{type:Schema.Types.ObjectId,ref:'User',required:true},
 donor:{type:Schema.Types.ObjectId,ref:'User',required:true,index:true},
 quantity:{type:Number,required:true,min:0.1},unit:{type:String,default:''},
 collectionDetails:{type:String,default:'',maxlength:600},plannedPickupAt:{type:Date},
 status:{type:String,enum:['Pending','Accepted','Rejected','Ready for Pickup','Picked Up','Completed','Cancelled'],default:'Pending',index:true},
 decisionNote:{type:String,default:''},decidedAt:{type:Date},pickedUpAt:{type:Date},completedAt:{type:Date},
 history:{type:[{status:String,at:{type:Date,default:Date.now},by:{type:Schema.Types.ObjectId,ref:'User'},note:String}],default:[]}
},opts);
requestSchema.index({donation:1,status:1});
export const DonationRequest=model('DonationRequest',requestSchema);
const pickupSchema=new Schema({
 request:{type:Schema.Types.ObjectId,ref:'DonationRequest',required:true,unique:true,index:true},
 donation:{type:Schema.Types.ObjectId,ref:'Donation',required:true},
 codeHash:{type:String,required:true,select:false},
 expiresAt:{type:Date,required:true},usedAt:{type:Date},verifiedBy:{type:Schema.Types.ObjectId,ref:'User'},
 attempts:{type:Number,default:0}
},opts);
export const PickupVerification=model('PickupVerification',pickupSchema);
const notifSchema=new Schema({user:{type:Schema.Types.ObjectId,ref:'User',required:true,index:true},type:{type:String,required:true},title:{type:String,required:true},message:{type:String,default:''},link:{type:String,default:''},read:{type:Boolean,default:false,index:true}},opts);
export const Notification=model('Notification',notifSchema);
const convSchema=new Schema({user:{type:Schema.Types.ObjectId,ref:'User'},title:{type:String,default:'AI Food Assistant'}},opts);
export const Conversation=model('Conversation',convSchema);
const msgSchema=new Schema({conversation:{type:Schema.Types.ObjectId,ref:'Conversation',index:true},role:{type:String,enum:['user','assistant']},content:{type:String,maxlength:4000}},opts);
export const Message=model('Message',msgSchema);
const logSchema=new Schema({actor:{type:Schema.Types.ObjectId,ref:'User'},actorName:{type:String,default:'System'},action:{type:String,required:true,index:true},entity:{type:String,default:''},entityId:{type:String,default:''},details:{type:String,default:''}},opts);
export const ActivityLog=model('ActivityLog',logSchema);
const resetSchema=new Schema({user:{type:Schema.Types.ObjectId,ref:'User',required:true,index:true},tokenHash:{type:String,required:true,unique:true},expiresAt:{type:Date,required:true},usedAt:{type:Date}},opts);
export const PasswordResetToken=model('PasswordResetToken',resetSchema);
const contactSchema=new Schema({name:{type:String,required:true},email:{type:String,required:true},subject:{type:String,default:''},message:{type:String,required:true,maxlength:3000},status:{type:String,enum:['new','read','resolved'],default:'new'}},opts);
export const ContactMessage=model('ContactMessage',contactSchema);
const settingSchema=new Schema({key:{type:String,required:true,unique:true},value:{type:Schema.Types.Mixed}},opts);
export const SystemSetting=model('SystemSetting',settingSchema);
