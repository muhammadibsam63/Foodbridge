import mongoose from 'mongoose';
let cached=global._fbMongoose;
if(!cached) cached=global._fbMongoose={conn:null,promise:null,memory:null};
export async function connectDB(){
 if(cached.conn) return cached.conn;
 if(!cached.promise){
  cached.promise=(async()=>{
   let uri=process.env.MONGODB_URI;
   if(!uri){
     if(process.env.NODE_ENV==='production') throw new Error('MONGODB_URI is required in production.');
     const {MongoMemoryServer}=await import('mongodb-memory-server');
     if(!cached.memory) cached.memory=await MongoMemoryServer.create();
     uri=cached.memory.getUri('foodbridge');
     console.warn('[FoodBridge] MONGODB_URI not set — using in-memory MongoDB for local development only. Data resets on restart.');
   }
   await mongoose.connect(uri,{bufferCommands:false});
   const {seedIfEmpty}=await import('./seed.js');
   await seedIfEmpty();
   return mongoose;
  })();
 }
 cached.conn=await cached.promise;
 return cached.conn;
}
