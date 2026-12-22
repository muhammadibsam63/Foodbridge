import {Notification,ActivityLog} from '@/models/index.js';
export async function notify(userId,type,title,message,link=''){try{await Notification.create({user:userId,type,title,message,link});}catch(e){console.error('notify failed',e.message);}}
export async function logActivity(actor,action,entity,entityId,details=''){try{await ActivityLog.create({actor:actor?._id||actor||undefined,actorName:actor?.name||'System',action,entity,entityId:String(entityId||''),details});}catch(e){console.error('log failed',e.message);}}
