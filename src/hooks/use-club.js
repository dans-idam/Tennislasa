import { useCallback, useEffect, useRef, useState } from 'react';
import { STORAGE_KEY, emptyState } from '../model.js';
export async function request(path, method = 'GET', body) {
  const response = await fetch(path, {method, cache:'no-store', headers:body?{'Content-Type':'application/json'}:{}, body:body?JSON.stringify(body):undefined, signal:AbortSignal.timeout(10000)});
  const data = await response.json();
  if (!response.ok) throw Object.assign(new Error(data.error || 'Database tidak dapat diakses.'), {status:response.status});
  return data;
}
export function useClub(editing, notify) {
  const [snapshot, setSnapshot] = useState({state:emptyState(), revision:0});
  const [ready,setReady] = useState(false);
  const [offline,setOffline] = useState(false);
  const [saving,setSaving] = useState(false);
  const current=useRef(snapshot),busy=useRef(false),editingRef=useRef(editing),loaded=useRef(false),generation=useRef(0);
  editingRef.current=editing;
  const accept=useCallback(data=>{current.current=data;setSnapshot(data);setOffline(false);},[]);
  useEffect(()=>{
    let disposed=false,reading=false;
    async function refresh(){
      if(reading||busy.current||editingRef.current)return;
      reading=true;const version=generation.current;
      try{
        let data=await request('/api/state');
        if(!loaded.current){
          const key='tennislasa.sqlite-migrated.v1';
          let legacy;
          try{if(localStorage.getItem(key)!=='true')legacy=JSON.parse(localStorage.getItem(STORAGE_KEY));}catch{}
          if(legacy&&(legacy.players?.length||legacy.sessions?.length)){
            data=await request('/api/migrate','POST',{state:legacy});
            try{localStorage.setItem(key,'true');}catch{}
          }
        }
        if(!disposed&&!busy.current&&!editingRef.current&&version===generation.current){
          accept(data);loaded.current=true;setReady(true);
        }
      }catch{if(!disposed)setOffline(true);}finally{reading=false;}
    }
    refresh();const timer=setInterval(refresh,3000);window.addEventListener('focus',refresh);
    return()=>{disposed=true;clearInterval(timer);window.removeEventListener('focus',refresh);};
  },[accept]);
  const mutate=useCallback(async(fn,message)=>{
    if(busy.current||!loaded.current) return false;
    busy.current=true;generation.current++;setSaving(true);
    try{
      const next=structuredClone(current.current.state);fn(next);
      const result=await request('/api/state','PUT',{state:next,revision:current.current.revision});
      accept(result);notify(message);return true;
    }catch(error){
      if(error.status===409){const latest=await request('/api/state').catch(()=>null);if(latest)accept(latest);}
      if(!error.status)setOffline(true);
      throw error;
    }finally{busy.current=false;setSaving(false);}
  },[accept,notify]);
  return {state:snapshot.state,ready,offline,saving,mutate};
}
