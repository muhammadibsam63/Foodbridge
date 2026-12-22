// FoodBridge end-to-end smoke tests against a running dev server.
// Usage: npm run dev (in one terminal) then: npm run test:smoke
// Reads demo credentials from .env.local (demo only).
import fs from 'fs';
const BASE=process.env.BASE_URL||'http://localhost:3000';
const env={};
try{for(const line of fs.readFileSync('.env.local','utf8').split('\n')){const m=line.match(/^([A-Z_]+)=(.*)$/);if(m)env[m[1]]=m[2];}}catch{}
let passed=0,failed=0;const failures=[];
function check(name,cond,extra=''){
 if(cond){passed++;console.log('  PASS',name);}
 else{failed++;failures.push(name+' '+extra);console.log('  FAIL',name,extra);}
}
class Client{
 constructor(){this.cookie='';}
 async req(path,{method='GET',body}={}){
  const res=await fetch(BASE+path,{method,redirect:'manual',
   headers:{'Content-Type':'application/json',...(this.cookie?{Cookie:this.cookie}:{})},
   body:body?JSON.stringify(body):undefined});
  const set=res.headers.get('set-cookie');
  if(set){const m=set.match(/fb_session=[^;]*/);if(m)this.cookie=m[0];if(/fb_session=;|fb_session=deleted/.test(set))this.cookie='';}
  let data=null;const text=await res.text();
  try{data=JSON.parse(text);}catch{data=text;}
  return{status:res.status,data,headers:res.headers};
 }
}
const uniq=Date.now().toString(36);
async function main(){
 console.log('FoodBridge smoke tests against',BASE);
 const anon=new Client();
 for(const path of ['/','/about','/how-it-works','/available-food','/impact','/contact','/login','/register','/register/donor','/register/welfare','/forgot-password']){
  const r=await anon.req(path);check(`GET ${path} = 200`,r.status===200,`got ${r.status}`);
 }
 let r=await anon.req('/api/stats');
 check('stats reflect DB',r.status===200&&r.data.stats.totalDonations>0,JSON.stringify(r.data?.stats));
 check('stats label sample data',r.data.includesSampleData===true);
 r=await anon.req('/api/donations?limit=5');
 check('public donations list',r.status===200&&r.data.donations.length>0);
 check('public list hides exact address',r.data.donations.every(d=>!d.pickupAddress));
 const sampleId=r.data.donations[0].id;
 r=await anon.req('/available-food/'+sampleId);check('donation detail page 200',r.status===200);
 r=await anon.req('/api/admin?type=donors');check('unauthenticated admin API = 401',r.status===401,`got ${r.status}`);
 r=await anon.req('/api/dashboard');check('unauthenticated dashboard = 401',r.status===401);
 r=await anon.req('/donor');check('unauthenticated /donor redirects to login',[307,308,302].includes(r.status),`got ${r.status}`);
 // contact
 r=await anon.req('/api/contact',{method:'POST',body:{name:'Smoke Tester',email:'smoke@example.com',subject:'Hello',message:'Testing the contact form.'}});
 check('contact form saves',r.status===201,`got ${r.status}`);
 // register donor
 const donor=new Client();
 const donorEmail=`donor-${uniq}@example.com`;
 r=await donor.req('/api/auth/register',{method:'POST',body:{role:'donor',name:'Smoke Donor',email:donorEmail,password:'SmokePass123',phone:'+92 300 1111111',area:'Clifton',donorType:'Restaurant',businessName:'Smoke Kitchen'}});
 check('register donor',r.status===201&&r.data.user.role==='donor',JSON.stringify(r.data));
 check('dev verification link provided honestly',!!r.data.devVerificationLink);
 const verifyToken=new URLSearchParams(r.data.devVerificationLink.split('?')[1]).get('token');
 r=await donor.req('/api/auth/verify-email',{method:'POST',body:{token:verifyToken}});
 check('email verification works',r.status===200);
 r=await donor.req('/api/auth/me');check('session persists + email verified',r.data.user?.emailVerified===true);
 // admin role cannot self-register
 const evil=new Client();
 r=await evil.req('/api/auth/register',{method:'POST',body:{role:'admin',name:'Evil',email:`evil-${uniq}@example.com`,password:'SmokePass123',area:'Clifton'}});
 check('admin self-registration rejected',r.status===400,`got ${r.status}`);
 // AI description (fallback labelled)
 r=await donor.req('/api/ai/describe',{method:'POST',body:{title:'Veg Pulao',category:'Rice & Biryani',quantity:50,unit:'servings',storageConditions:'Refrigerated'}});
 check('AI description endpoint responds',r.status===200&&r.data.description.length>30);
 check('AI mode labelled',/Basic mode|Gemini|OpenRouter/.test(r.data.modeLabel),r.data.modeLabel);
 r=await donor.req('/api/ai/safety',{method:'POST',body:{category:'Cooked Meals',preparedAt:new Date(Date.now()-10*3600*1000).toISOString(),storageConditions:'',expiryAt:''}});
 check('AI safety flags concerns',r.status===200&&r.data.flags.length>=2,JSON.stringify(r.data.flags));
 r=await anon.req('/api/ai/chat',{method:'POST',body:{message:'How do I donate food?'}});
 check('AI assistant answers',r.status===200&&r.data.answer.length>30);
 check('AI chat mode labelled',/Basic mode|Gemini|OpenRouter/.test(r.data.modeLabel),r.data.modeLabel);
 // donor creates donation
 const now=Date.now(),h=3600*1000;
 r=await donor.req('/api/donations',{method:'POST',body:{title:'Smoke Test Biryani',category:'Rice & Biryani',description:'Fresh biryani packed in sealed boxes for smoke testing the full workflow.',quantity:60,unit:'servings',preparedAt:new Date(now-h).toISOString(),pickupFrom:new Date(now+h).toISOString(),pickupUntil:new Date(now+7*h).toISOString(),expiryAt:new Date(now+10*h).toISOString(),storageConditions:'Refrigerated at 4C',area:'Clifton',pickupAddress:'Smoke Street 1, Clifton, Karachi',status:'Available'}});
 check('donor creates donation',r.status===201,JSON.stringify(r.data));
 const donationId=r.data.donation.id;
 // invalid donation rejected
 r=await donor.req('/api/donations',{method:'POST',body:{title:'Bad',category:'Cooked Meals',description:'expired food here ok',quantity:10,unit:'servings',preparedAt:new Date(now-30*h).toISOString(),pickupFrom:new Date(now-5*h).toISOString(),pickupUntil:new Date(now-h).toISOString(),area:'Clifton',pickupAddress:'Somewhere Karachi',status:'Available'}});
 check('expired pickup window rejected',r.status===422,`got ${r.status}`);
 // register welfare (unverified)
 const welfare=new Client();
 const welfareEmail=`welfare-${uniq}@example.com`;
 r=await welfare.req('/api/auth/register',{method:'POST',body:{role:'welfare',name:'Smoke Welfare',email:welfareEmail,password:'SmokePass123',organizationName:'Smoke Welfare Trust',area:'Korangi',capacityPerDay:200,description:'Smoke test organization.'}});
 check('register welfare',r.status===201&&r.data.user.role==='welfare');
 r=await welfare.req(`/api/donations/${donationId}/requests`,{method:'POST',body:{quantity:40,collectionDetails:'Van ready'}});
 check('unverified org blocked from requesting',r.status===403,`got ${r.status} ${JSON.stringify(r.data)}`);
 // donor cannot hit admin API
 r=await donor.req('/api/admin?type=donors');check('donor blocked from admin API',r.status===403,`got ${r.status}`);
 // admin login + verify org
 const admin=new Client();
 r=await admin.req('/api/auth/login',{method:'POST',body:{email:env.DEMO_ADMIN_EMAIL||'admin@foodbridge.local',password:env.DEMO_ADMIN_PASSWORD}});
 check('admin login',r.status===200&&r.data.user.role==='admin',JSON.stringify(r.data));
 r=await admin.req('/api/admin?type=verification&q=Smoke');
 check('verification queue lists new org',r.status===200&&r.data.items.length>=1);
 const orgId=r.data.items[0].id;
 r=await admin.req('/api/admin',{method:'PATCH',body:{action:'approveOrg',id:orgId}});
 check('admin approves organization',r.status===200);
 // welfare requests now
 r=await welfare.req(`/api/donations/${donationId}/requests`,{method:'POST',body:{quantity:40,collectionDetails:'Our van will collect within the window.',plannedPickupAt:new Date(now+2*h).toISOString()}});
 check('verified org requests donation',r.status===201,JSON.stringify(r.data));
 const requestId=r.data.request.id;
 r=await welfare.req(`/api/donations/${donationId}/requests`,{method:'POST',body:{quantity:10}});
 check('duplicate active request rejected',r.status===409,`got ${r.status}`);
 // over-quantity request from second org would fail; test donor accept + conflict
 r=await donor.req('/api/notifications');
 check('donor notified of request',r.data.notifications.some(n=>/request/i.test(n.title)));
 r=await donor.req(`/api/requests/${requestId}`,{method:'PATCH',body:{action:'accept'}});
 check('donor accepts request',r.status===200&&r.data.request.status==='Accepted',JSON.stringify(r.data));
 r=await donor.req(`/api/requests/${requestId}`,{method:'PATCH',body:{action:'accept'}});
 check('double accept rejected',r.status===409,`got ${r.status}`);
 // pickup code from welfare notification
 r=await welfare.req('/api/notifications');
 const codeMsg=r.data.notifications.find(n=>/pickup code/i.test(n.message));
 check('welfare received pickup code',!!codeMsg);
 const code=codeMsg?.message.match(/Pickup code: (\d{6})/)?.[1];
 check('pickup code is 6 digits',!!code);
 check('exact address disclosed after acceptance',/Smoke Street/.test(codeMsg?.message||''));
 // matching
 r=await donor.req(`/api/ai/matching?donationId=${donationId}`);
 check('smart matching ranks verified orgs',r.status===200&&r.data.matches.length>=1&&typeof r.data.matches[0].score==='number');
 // wrong code rejected
 r=await welfare.req('/api/pickups/verify',{method:'POST',body:{code:'000000'}});
 check('wrong pickup code rejected',[400,409].includes(r.status),`got ${r.status}`);
 // verify pickup
 r=await welfare.req('/api/pickups/verify',{method:'POST',body:{code}});
 check('pickup verification succeeds',r.status===200,JSON.stringify(r.data));
 r=await welfare.req('/api/pickups/verify',{method:'POST',body:{code}});
 check('duplicate pickup verification rejected',r.status===409,`got ${r.status}`);
 r=await donor.req(`/api/donations/${donationId}`);
 check('donation completed after pickup',r.data.donation.status==='Completed',r.data.donation.status);
 // CSV export
 r=await admin.req('/api/admin/reports?type=donations');
 check('CSV export works',r.status===200&&typeof r.data==='string'&&r.data.includes('Smoke Test Biryani'));
 r=await donor.req('/api/admin/reports?type=donations');
 check('CSV export admin-only',r.status===403);
 // AI insights
 r=await admin.req('/api/ai/insights');
 check('AI insights from aggregates',r.status===200&&r.data.facts.totalDonations>0&&!!r.data.modeLabel);
 // forgot/reset
 const resetter=new Client();
 r=await resetter.req('/api/auth/forgot-password',{method:'POST',body:{email:donorEmail}});
 check('forgot password prepares token',r.status===200&&!!r.data.devResetLink);
 const resetToken=new URLSearchParams(r.data.devResetLink.split('?')[1]).get('token');
 r=await resetter.req('/api/auth/reset-password',{method:'POST',body:{token:resetToken,password:'NewSmokePass456'}});
 check('reset password works',r.status===200);
 r=await resetter.req('/api/auth/reset-password',{method:'POST',body:{token:resetToken,password:'AnotherPass789'}});
 check('reset token single-use',r.status===400,`got ${r.status}`);
 const relogin=new Client();
 r=await relogin.req('/api/auth/login',{method:'POST',body:{email:donorEmail,password:'NewSmokePass456'}});
 check('login with new password',r.status===200);
 // logout
 r=await relogin.req('/api/auth/logout',{method:'POST'});
 check('logout works',r.status===200);
 r=await relogin.req('/api/auth/me');
 check('session cleared after logout',!r.data.user);
 // demo accounts
 for(const [label,email,pw,role] of [['donor',env.DEMO_DONOR_EMAIL,env.DEMO_DONOR_PASSWORD,'donor'],['welfare',env.DEMO_WELFARE_EMAIL,env.DEMO_WELFARE_PASSWORD,'welfare']]){
  const c=new Client();
  r=await c.req('/api/auth/login',{method:'POST',body:{email,password:pw}});
  check(`demo ${label} login`,r.status===200&&r.data.user.role===role);
  r=await c.req('/api/dashboard');
  check(`demo ${label} dashboard data`,r.status===200&&!!r.data.stats);
 }
 console.log(`\n${passed} passed, ${failed} failed`);
 if(failures.length){console.log('Failures:\n- '+failures.join('\n- '));process.exit(1);}
}
main().catch(e=>{console.error(e);process.exit(1);});
