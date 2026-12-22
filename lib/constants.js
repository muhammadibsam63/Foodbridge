export const AREAS=['Clifton','DHA','Gulshan-e-Iqbal','North Nazimabad','Korangi','Landhi','Malir','Saddar','Lyari','Orangi Town','Gulistan-e-Johar','PECHS','Bahadurabad','Nazimabad','Shah Faisal Colony','New Karachi','Scheme 33','Defence View','Cantt','Keamari'];
export const AREA_COORDS={'Clifton':[24.8138,67.0300],'DHA':[24.8000,67.0600],'Gulshan-e-Iqbal':[24.9200,67.0900],'North Nazimabad':[24.9400,67.0500],'Korangi':[24.8300,67.1300],'Landhi':[24.8500,67.2000],'Malir':[24.8900,67.2000],'Saddar':[24.8600,67.0100],'Lyari':[24.8700,66.9900],'Orangi Town':[24.9500,66.9900],'Gulistan-e-Johar':[24.9200,67.1300],'PECHS':[24.8700,67.0600],'Bahadurabad':[24.8800,67.0700],'Nazimabad':[24.9200,67.0300],'Shah Faisal Colony':[24.8800,67.1500],'New Karachi':[24.9800,67.0700],'Scheme 33':[24.9600,67.1600],'Defence View':[24.8400,67.0700],'Cantt':[24.8500,67.0400],'Keamari':[24.8200,66.9800]};
export const CATEGORIES=['Cooked Meals','Rice & Biryani','Bread & Bakery','Fresh Produce','Dairy','Packaged Food','Beverages','Sweets & Desserts','Raw Ingredients','Other'];
export const UNITS=['servings','kg','litres','boxes','packets','pieces','trays'];
export const DONATION_STATUSES=['Draft','Available','Requested','Accepted','Ready for Pickup','Picked Up','Completed','Cancelled','Rejected','Expired'];
export const ROLES={DONOR:'donor',WELFARE:'welfare',ADMIN:'admin'};
export const CATEGORY_IMAGES={
 'Cooked Meals':'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1200&q=80',
 'Rice & Biryani':'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=1200&q=80',
 'Bread & Bakery':'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1200&q=80',
 'Fresh Produce':'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80',
 'Dairy':'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=1200&q=80',
 'Packaged Food':'https://images.unsplash.com/photo-1588964895597-cfccd6e2dbf9?auto=format&fit=crop&w=1200&q=80',
 'Beverages':'https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=1200&q=80',
 'Sweets & Desserts':'https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=1200&q=80',
 'Raw Ingredients':'https://images.unsplash.com/photo-1466637574441-749b8f19452f?auto=format&fit=crop&w=1200&q=80',
 'Other':'https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&w=1200&q=80'};
export function haversineKm(a,b){if(!a||!b)return null;const R=6371,dLat=(b[0]-a[0])*Math.PI/180,dLon=(b[1]-a[1])*Math.PI/180;const s=Math.sin(dLat/2)**2+Math.cos(a[0]*Math.PI/180)*Math.cos(b[0]*Math.PI/180)*Math.sin(dLon/2)**2;return Math.round(R*2*Math.atan2(Math.sqrt(s),Math.sqrt(1-s))*10)/10;}
