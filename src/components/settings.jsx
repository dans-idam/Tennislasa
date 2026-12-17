import { useRef,useState } from 'react';
import { KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card,CardContent,CardDescription,CardHeader,CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';

export function SettingsPanel({cloud,user,changePassword,importData,notify}){
  const [password,setPassword]=useState(''),[confirmation,setConfirmation]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[importing,setImporting]=useState(false),[importError,setImportError]=useState('');
  const fileInput=useRef(null);
  const submit=async event=>{
    event.preventDefault();setError('');
    if(password.length<8){setError('Kata sandi harus terdiri dari minimal 8 karakter.');return;}
    if(password!==confirmation){setError('Konfirmasi kata sandi belum cocok.');return;}
    setBusy(true);
    try{await changePassword(password);setPassword('');setConfirmation('');notify('Kata sandi berhasil diperbarui.');}
    catch(e){setError(e.message||'Kata sandi tidak dapat diperbarui.');}
    finally{setBusy(false);}
  };
  const handleImport=async event=>{
    const file=event.target.files?.[0];if(!file)return;
    setImporting(true);setImportError('');
    try{const parsed=JSON.parse(await file.text());await importData(parsed.state||parsed);}
    catch(e){setImportError(e.message||'File tidak dapat diimpor.');}
    finally{setImporting(false);event.target.value='';}
  };
  return <><div className="mb-7"><h1 className="text-3xl font-semibold tracking-tight">Pengaturan</h1><p className="mt-2 text-sm text-muted-foreground">Kelola keamanan akun dan data Tennislasa.</p></div><div className="grid max-w-4xl gap-5"><Card className="shadow-none"><CardHeader><div className="flex items-center gap-3"><div className="rounded-lg bg-secondary p-2 text-primary"><KeyRound className="size-5"/></div><div><CardTitle className="text-lg">Ubah kata sandi</CardTitle><CardDescription className="mt-1">{user?.email?`Akun ${user.email}`:'Perbarui kata sandi akun Supabase.'}</CardDescription></div></div></CardHeader><CardContent>{!cloud||!user?<p className="text-sm text-muted-foreground">Masuk dengan akun Supabase untuk mengubah kata sandi.</p>:busy?<div className="space-y-5" role="status" aria-label="Memperbarui kata sandi"><Skeleton className="h-4 w-32"/><Skeleton className="h-10 w-full"/><Skeleton className="h-4 w-40"/><Skeleton className="h-10 w-full"/><Skeleton className="h-10 w-36"/></div>:<form className="space-y-5" onSubmit={submit}><div className="space-y-2"><Label htmlFor="new-password">Kata sandi baru</Label><Input id="new-password" type="password" autoComplete="new-password" minLength={8} value={password} onChange={e=>setPassword(e.target.value)} required/><p className="text-xs text-muted-foreground">Gunakan minimal 8 karakter.</p></div><div className="space-y-2"><Label htmlFor="confirm-password">Konfirmasi kata sandi baru</Label><Input id="confirm-password" type="password" autoComplete="new-password" minLength={8} value={confirmation} onChange={e=>setConfirmation(e.target.value)} required/></div>{error&&<p role="alert" className="text-sm text-destructive">{error}</p>}<Button type="submit">Simpan kata sandi</Button></form>}</CardContent></Card>{cloud&&user&&<Card className="shadow-none"><CardHeader><CardTitle className="text-lg">Impor data pemain dan jadwal</CardTitle><CardDescription>Unggah file cadangan Tennislasa dari komputer ini. Data yang sudah ada akan dipertahankan dan digabung tanpa menggandakan ID.</CardDescription></CardHeader><CardContent className="space-y-4"><input ref={fileInput} className="sr-only" type="file" accept="application/json,.json" onChange={handleImport}/><Button type="button" variant="outline" disabled={importing} onClick={()=>fileInput.current?.click()}>{importing?'Mengimpor data…':'Pilih file cadangan JSON'}</Button>{importError&&<p role="alert" className="text-sm text-destructive">{importError}</p>}<p className="text-xs text-muted-foreground">Impor menggunakan akun Supabase yang sedang masuk.</p></CardContent></Card>}</div></>;
}
