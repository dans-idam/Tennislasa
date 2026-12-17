import { useCallback, useEffect, useRef, useState } from 'react';
import { STORAGE_KEY, emptyState } from '../model.js';
import { supabase } from '../lib/supabase.js';

export async function request(path, method = 'GET', body) {
  const response = await fetch(path, {method, cache:'no-store', headers:body?{'Content-Type':'application/json'}:{}, body:body?JSON.stringify(body):undefined, signal:AbortSignal.timeout(10000)});
  const data = await response.json();
  if (!response.ok) throw Object.assign(new Error(data.error || 'Database tidak dapat diakses.'), {status:response.status});
  return data;
}

export function useClub(editing, notify) {
  const cloud=Boolean(supabase);
  const [snapshot,setSnapshot]=useState({state:emptyState(),revision:0});
  const [ready,setReady]=useState(false),[authReady,setAuthReady]=useState(!cloud),[user,setUser]=useState(null);
  const [offline,setOffline]=useState(false),[saving,setSaving]=useState(false);
  const current=useRef(snapshot),busy=useRef(false),editingRef=useRef(editing),loaded=useRef(false),generation=useRef(0),userRef=useRef(null);
  editingRef.current=editing;
  const accept=useCallback(data=>{current.current=data;setSnapshot(data);setOffline(false);},[]);

  useEffect(()=>{
    let disposed=false,reading=false;
    const clearUser=()=>{userRef.current=null;setUser(null);loaded.current=false;current.current={state:emptyState(),revision:0};setSnapshot(current.current);setReady(true);};
    async function loadCloud(activeUser){
      if(reading||busy.current||editingRef.current||!activeUser)return;
      reading=true;if(!loaded.current)setReady(false);setOffline(false);
      try{
        let {data,error}=await supabase.from('tennislasa_state').select('data,revision').eq('user_id',activeUser.id).maybeSingle();
        if(error)throw error;
        if(!data){
          const inserted=await supabase.from('tennislasa_state').insert({user_id:activeUser.id,data:emptyState(),revision:0}).select('data,revision').maybeSingle();
          if(inserted.error&&inserted.error.code!=='23505')throw inserted.error;
          data=inserted.data;
          if(!data){const result=await supabase.from('tennislasa_state').select('data,revision').eq('user_id',activeUser.id).single();if(result.error)throw result.error;data=result.data;}
        }
        if(!disposed&&!busy.current&&!editingRef.current){accept({state:data.data||emptyState(),revision:Number(data.revision)||0});loaded.current=true;setReady(true);}
      }catch(error){if(!disposed){setOffline(true);setReady(false);}}
      finally{reading=false;}
    }
    if(cloud){
      const syncSession=session=>{
        const activeUser=session?.user||null;
        userRef.current=activeUser;setUser(activeUser);setAuthReady(true);
        if(activeUser)loadCloud(activeUser);else clearUser();
      };
      const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{window.setTimeout(()=>syncSession(session),0);});
      supabase.auth.getSession().then(({data,error})=>{if(disposed)return;if(error){setAuthReady(true);setOffline(true);return;}syncSession(data.session);}).catch(()=>{if(!disposed){setAuthReady(true);setOffline(true);}});
      const onFocus=()=>{if(userRef.current)loadCloud(userRef.current);};
      const timer=setInterval(onFocus,10000);window.addEventListener('focus',onFocus);
      return()=>{disposed=true;clearInterval(timer);window.removeEventListener('focus',onFocus);subscription.unsubscribe();};
    }
    let localDisposed=false,localReading=false;
    async function refreshLocal(){
      if(localReading||busy.current||editingRef.current)return;
      localReading=true;const version=generation.current;
      try{
        let data=await request('/api/state');
        if(!loaded.current){
          const key='tennislasa.sqlite-migrated.v1';let legacy;
          try{if(localStorage.getItem(key)!=='true')legacy=JSON.parse(localStorage.getItem(STORAGE_KEY));}catch{}
          if(legacy&&(legacy.players?.length||legacy.sessions?.length)){data=await request('/api/migrate','POST',{state:legacy});try{localStorage.setItem(key,'true');}catch{}}
        }
        if(!localDisposed&&!busy.current&&!editingRef.current&&version===generation.current){accept(data);loaded.current=true;setReady(true);}
      }catch{if(!localDisposed)setOffline(true);}finally{localReading=false;}
    }
    refreshLocal();const timer=setInterval(refreshLocal,3000);window.addEventListener('focus',refreshLocal);
    return()=>{localDisposed=true;clearInterval(timer);window.removeEventListener('focus',refreshLocal);};
  },[accept,cloud]);

  const signIn=useCallback(async(email,password)=>{const {error}=await supabase.auth.signInWithPassword({email,password});if(error)throw error;},[]);
  const signUp=useCallback(async(email,password)=>{const {data,error}=await supabase.auth.signUp({email,password,options:{emailRedirectTo:window.location.origin}});if(error)throw error;return {confirmationRequired:!data.session};},[]);
  const changePassword=useCallback(async(password)=>{const {error}=await supabase.auth.updateUser({password});if(error)throw error;},[]);
  const signOut=useCallback(async()=>{const {error}=await supabase.auth.signOut();if(error)throw error;},[]);
  const mutate=useCallback(async(fn,message)=>{
    if(busy.current||!loaded.current)return false;
    busy.current=true;generation.current++;setSaving(true);
    try{
      const next=structuredClone(current.current.state);fn(next);
      if(cloud){
        const activeUser=userRef.current;if(!activeUser)throw new Error('Masuk kembali untuk menyimpan perubahan.');
        const revision=current.current.revision;
        const {data,error}=await supabase.from('tennislasa_state').update({data:next,revision:revision+1,updated_at:new Date().toISOString()}).eq('user_id',activeUser.id).eq('revision',revision).select('data,revision').maybeSingle();
        if(error)throw error;if(!data)throw Object.assign(new Error('Data berubah di sesi lain. Muat ulang lalu ulangi perubahan.'),{status:409});
        accept({state:data.data,revision:Number(data.revision)});
      }else{
        const result=await request('/api/state','PUT',{state:next,revision:current.current.revision});accept(result);
      }
      notify(message);return true;
    }catch(error){
      if(error.status===409&&!cloud){const latest=await request('/api/state').catch(()=>null);if(latest)accept(latest);}
      if(!error.status)setOffline(true);throw error;
    }finally{busy.current=false;setSaving(false);}
  },[accept,cloud,notify]);
  return {state:snapshot.state,ready,authReady,user,cloud,offline,saving,mutate,signIn,signUp,changePassword,signOut};
}
