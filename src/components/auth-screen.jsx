import { useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card,CardContent,CardDescription,CardHeader,CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function AuthScreen({signIn,signUp}){
  const [mode,setMode]=useState('sign-in'),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
  const submit=async event=>{
    event.preventDefault();setBusy(true);setError('');setMessage('');
    try{
      if(mode==='sign-in')await signIn(email.trim(),password);
      else{const result=await signUp(email.trim(),password);setMessage(result.confirmationRequired?'Akun dibuat. Buka email untuk mengonfirmasi alamat, lalu masuk kembali.':'Akun dibuat dan siap digunakan.');}
    }catch(e){setError(e.message||'Tidak dapat menghubungkan akun.');}
    finally{setBusy(false);}
  };
  return <main className="min-h-dvh grid place-items-center bg-background p-5"><Card className="w-full max-w-md shadow-none"><CardHeader><p className="text-sm font-semibold text-primary">TENISLASA</p><CardTitle>{mode==='sign-in'?'Masuk ke Tennislasa':'Buat akun Tennislasa'}</CardTitle><CardDescription>Masuk untuk membuka data pemain, jadwal, dan pembayaran yang tersimpan di Supabase.</CardDescription></CardHeader><CardContent><form className="space-y-5" onSubmit={submit}><div className="space-y-2"><Label htmlFor="auth-email">Email</Label><Input id="auth-email" type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required/></div><div className="space-y-2"><Label htmlFor="auth-password">Kata sandi</Label><Input id="auth-password" type="password" autoComplete={mode==='sign-in'?'current-password':'new-password'} minLength={8} value={password} onChange={e=>setPassword(e.target.value)} required/></div>{error&&<p role="alert" className="text-sm text-destructive">{error}</p>}{message&&<p role="status" className="text-sm text-primary">{message}</p>}<Button className="w-full" disabled={busy}>{busy&&<LoaderCircle className="animate-spin"/>}{mode==='sign-in'?'Masuk':'Buat akun'}</Button><p className="text-center text-sm text-muted-foreground">{mode==='sign-in'?'Belum punya akun?':'Sudah punya akun?'} <button className="font-medium text-primary underline-offset-4 hover:underline" type="button" onClick={()=>{setMode(mode==='sign-in'?'sign-up':'sign-in');setError('');setMessage('');}}>{mode==='sign-in'?'Buat akun':'Masuk'}</button></p></form></CardContent></Card></main>;
}
