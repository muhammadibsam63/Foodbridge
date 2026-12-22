'use client';
import {useEffect,useState} from 'react';
export function useUser(){
 const [me,setMe]=useState(null);const [loading,setLoading]=useState(true);
 useEffect(()=>{fetch('/api/auth/me').then(r=>r.json()).then(d=>{setMe(d);setLoading(false);}).catch(()=>setLoading(false));},[]);
 return{me,user:me?.user||null,loading};
}
