import {AREA_COORDS,haversineKm} from '@/lib/constants.js';
// Deterministic ranking — source of truth. AI may only explain these results.
export function rankOrganizations(donation,orgs){
 return orgs.map(org=>{
  const dist=haversineKm(AREA_COORDS[donation.area],AREA_COORDS[org.area]);
  let score=0;const reasons=[];
  if(dist!==null){score+=Math.max(0,40-dist*2);reasons.push(dist<=5?`Very close — about ${dist} km away`:`About ${dist} km away`);}
  if(org.preferredCategories?.includes(donation.category)){score+=30;reasons.push(`Regularly collects ${donation.category}`);}
  const remaining=donation.quantity-(donation.reservedQuantity||0);
  if(org.capacityPerDay>=remaining){score+=20;reasons.push(`Daily capacity (${org.capacityPerDay}) can cover this quantity`);}
  else{score+=5;reasons.push(`Daily capacity is ${org.capacityPerDay} — may need a partial pickup`);}
  if(org.area===donation.area){score+=10;reasons.push('Same area as pickup');}
  return{organization:org,distanceKm:dist,score:Math.round(score),reasons};
 }).sort((a,b)=>b.score-a.score);
}
export function rankDonationsForOrg(org,donations){
 return donations.map(d=>{
  const dist=haversineKm(AREA_COORDS[org.area],AREA_COORDS[d.area]);
  let score=0;const reasons=[];
  if(dist!==null){score+=Math.max(0,40-dist*2);reasons.push(`About ${dist} km from your organization`);}
  if(org.preferredCategories?.includes(d.category)){score+=30;reasons.push('Matches your preferred categories');}
  const remaining=d.quantity-(d.reservedQuantity||0);
  if(remaining<=org.capacityPerDay){score+=20;reasons.push('Quantity fits your daily capacity');}
  const hoursLeft=(new Date(d.pickupUntil)-Date.now())/3600000;
  if(hoursLeft>0&&hoursLeft<6){score+=10;reasons.push('Pickup window closes soon — act quickly');}
  return{donation:d,distanceKm:dist,score:Math.round(score),reasons,remaining};
 }).sort((a,b)=>b.score-a.score);
}
