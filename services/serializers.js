const iso=(v)=>v?new Date(v).toISOString():null;
const cleanHistory=(h)=>(h||[]).map(x=>({status:x.status,at:iso(x.at),note:x.note||''}));
export function serializeDonation(d,{includeAddress=false}={}){
 if(!d)return null;const o=typeof d.toObject==='function'?d.toObject():{...d};
 const remaining=Math.max(0,(o.quantity||0)-(o.reservedQuantity||0));
 return{id:String(o._id),title:o.title,category:o.category,description:o.description,quantity:o.quantity,unit:o.unit,reservedQuantity:o.reservedQuantity||0,remainingQuantity:remaining,preparedAt:iso(o.preparedAt),pickupFrom:iso(o.pickupFrom),pickupUntil:iso(o.pickupUntil),expiryAt:iso(o.expiryAt),storageConditions:o.storageConditions||'',imageUrl:o.imageUrl||'',area:o.area,pickupAddress:includeAddress?o.pickupAddress:undefined,specialInstructions:includeAddress?(o.specialInstructions||''):undefined,status:o.status,isSample:!!o.isSample,donor:o.donor&&typeof o.donor==='object'?{id:String(o.donor._id),name:o.donor.name}:String(o.donor||''),createdAt:iso(o.createdAt),updatedAt:iso(o.updatedAt),history:cleanHistory(o.history)};
}
export function serializeRequest(r,{includeAddress=false}={}){
 if(!r)return null;const o=typeof r.toObject==='function'?r.toObject():{...r};
 return{id:String(o._id),quantity:o.quantity,unit:o.unit,status:o.status,collectionDetails:o.collectionDetails||'',plannedPickupAt:iso(o.plannedPickupAt),decisionNote:o.decisionNote||'',decidedAt:iso(o.decidedAt),pickedUpAt:iso(o.pickedUpAt),completedAt:iso(o.completedAt),createdAt:iso(o.createdAt),
  donation:o.donation&&typeof o.donation==='object'&&o.donation.title?serializeDonation(o.donation,{includeAddress}):String(o.donation||''),
  organization:o.organization&&typeof o.organization==='object'?{id:String(o.organization._id),organizationName:o.organization.organizationName,area:o.organization.area,phone:o.organization.phone||'',verificationStatus:o.organization.verificationStatus}:String(o.organization||''),
  donor:o.donor&&typeof o.donor==='object'?{id:String(o.donor._id),name:o.donor.name,phone:o.donor.phone||''}:String(o.donor||''),
  history:cleanHistory(o.history)};
}
