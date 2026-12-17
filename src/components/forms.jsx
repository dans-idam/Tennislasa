import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select,SelectContent,SelectItem,SelectTrigger,SelectValue } from '@/components/ui/select';
import { DialogFooter } from '@/components/ui/dialog';
import { createSessions,recurrenceDates,frequencyLabels } from '@/recurrence.js';
import { today,addParticipant } from '@/model.js';
import { idr,fmt } from '@/lib/format.js';

export function Picker({label,name,value,defaultValue,onValueChange,options,required=false,className=''}){
  return <div className={`space-y-2 ${className}`}><Label htmlFor={name}>{label}</Label><Select name={name} value={value} defaultValue={defaultValue} onValueChange={onValueChange} required={required}><SelectTrigger id={name} className="w-full"><SelectValue placeholder="Pilih…"/></SelectTrigger><SelectContent>{options.map(([key,title])=><SelectItem key={key} value={String(key)}>{title}</SelectItem>)}</SelectContent></Select></div>;
}
export function Field({label,name,...props}){return <div className="space-y-2"><Label htmlFor={name}>{label}</Label><Input id={name} name={name} {...props}/></div>;}
function Form({children,onSubmit,saving,onCancel,submit='Simpan',danger=false}){
  const [error,setError]=useState('');
  return <form className="space-y-5" onSubmit={async e=>{e.preventDefault();const data=new FormData(e.currentTarget);setError('');try{await onSubmit(data);}catch(err){setError(err.message||'Perubahan gagal disimpan.');}}}><fieldset disabled={saving} className="space-y-5">{children}</fieldset>{error&&<p role="alert" className="text-sm text-destructive">{error}</p>}<DialogFooter className="gap-2"><Button type="button" variant="outline" disabled={saving} onClick={onCancel}>Batal</Button><Button type="submit" variant={danger?'destructive':'default'} disabled={saving}>{saving?'Menyimpan…':submit}</Button></DialogFooter></form>;
}
export function PlayerForm({player,save,...props}){
  return <Form {...props} onSubmit={f=>{const name=f.get('name').trim();if(!name)throw Error('Nama wajib diisi.');return save(d=>{if(player){Object.assign(d.players.find(p=>p.id===player.id),{name,phone:f.get('phone').trim()});}else d.players.push({id:crypto.randomUUID(),name,phone:f.get('phone').trim(),created:today(),deleted:false});},'Data pemain disimpan');}}><Field label="Nama pemain" name="name" defaultValue={player?.name||''} required maxLength={80} autoComplete="name"/><Field label="Nomor telepon (opsional)" name="phone" type="tel" defaultValue={player?.phone||''} maxLength={25} autoComplete="tel"/></Form>;
}
const weekdays=['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
export function SessionForm({session,start,save,onDate,...props}){
  const [date,setDate]=useState(session?.date||start);
  const [rule,setRule]=useState({frequency:'none',interval:1,until:start.slice(0,4)+'-12-31',weekdays:[new Date(start+'T12:00:00').getDay()]});
  const set=(key,value)=>setRule(r=>({...r,[key]:value}));
  let preview;try{const dates=recurrenceDates(date,rule);preview=`${dates.length} sesi: ${fmt(dates[0])}${dates.length>1?' sampai '+fmt(dates.at(-1)):''}.`;}catch(error){preview=error.message;}
  return <Form {...props} submit={session?'Simpan perubahan':'Buat jadwal'} onSubmit={f=>{
    if(f.get('end')<=f.get('time'))throw Error('Jam selesai harus setelah jam mulai.');
    if(!f.get('title').trim()||!f.get('location').trim())throw Error('Isi nama sesi dan lokasi.');
    if(session?.participants.some(p=>p.attended)&&date>today())throw Error('Sesi dengan kehadiran tidak dapat dipindahkan ke masa depan.');
    const values={title:f.get('title').trim(),date,time:f.get('time'),end:f.get('end'),location:f.get('location').trim(),capacity:Number(f.get('capacity')),fee:Number(f.get('fee'))};
    const created=session?[]:createSessions(values,rule);
    return save(d=>{if(session)Object.assign(d.sessions.find(s=>s.id===session.id),values);else d.sessions.push(...created);},session?'Sesi diperbarui':`${created.length} sesi berhasil dibuat`,()=>onDate(created[0]?.date||date));
  }}>
    <Field label="Nama sesi" name="title" defaultValue={session?.title||'Tenis bareng'} required maxLength={80}/>
    <Field label="Tanggal mulai" name="date" type="date" value={date} onChange={e=>setDate(e.target.value)} required/>
    <div className="grid grid-cols-2 gap-4"><Field label="Mulai (WIB)" name="time" type="time" defaultValue={session?.time||'19:00'} required/><Field label="Selesai (WIB)" name="end" type="time" defaultValue={session?.end||'21:00'} required/></div>
    <Field label="Lapangan / lokasi" name="location" defaultValue={session?.location||''} required maxLength={120} placeholder="Contoh: Lapangan Tenis Senayan"/>
    <div className="grid grid-cols-2 gap-4"><Field label="Slot pemain" name="capacity" type="number" defaultValue={session?.capacity||8} min={Math.max(1,session?.participants.length||1)} max={100} required/><Field label="Iuran / pemain (Rp)" name="fee" type="number" defaultValue={session?.fee??50000} min={0} max={100000000} step={1000} required/></div>
    {session?<p className="text-sm text-muted-foreground">Perubahan hanya untuk sesi ini. Iuran baru berlaku untuk peserta yang ditambahkan setelah perubahan.</p>:<div className="space-y-4 rounded-xl border bg-secondary/40 p-4">
      <Picker label="Pengulangan" name="frequency" value={rule.frequency} onValueChange={v=>set('frequency',v)} options={Object.entries(frequencyLabels)}/>
      {rule.frequency!=='none'&&<><div className="grid grid-cols-2 items-end gap-4"><Field label="Ulangi setiap" name="interval" type="number" value={rule.interval} onChange={e=>set('interval',Number(e.target.value))} min={1} max={100} required/><p className="pb-2 text-sm text-muted-foreground">{{daily:'hari',weekly:'minggu',monthly:'bulan',yearly:'tahun'}[rule.frequency]}</p></div>
      {rule.frequency==='weekly'&&<fieldset><legend className="text-sm font-medium mb-3">Pada hari</legend><div className="flex flex-wrap gap-2">{[1,2,3,4,5,6,0].map(n=><Label key={n} htmlFor={`day-${n}`} className="flex items-center gap-2 rounded-lg border bg-background px-3 py-2"><Checkbox id={`day-${n}`} checked={rule.weekdays.includes(n)} onCheckedChange={checked=>set('weekdays',checked?[...rule.weekdays,n]:rule.weekdays.filter(d=>d!==n))}/>{weekdays[n]}</Label>)}</div></fieldset>}
      <Field label="Berakhir pada" name="until" type="date" value={rule.until} onChange={e=>set('until',e.target.value)} min={date} required/>
      <p className="text-xs text-muted-foreground">Tanggal bulanan/tahunan yang tidak tersedia menggunakan hari terakhir bulan tersebut.</p></>}
      <p role="status" className="text-sm font-medium text-primary">{preview}</p>
    </div>}
  </Form>;
}
export function ParticipantForm({session,players,save,...props}){
  const available=players.filter(p=>!p.deleted&&!session.participants.some(q=>q.playerId===p.id)).sort((a,b)=>a.name.localeCompare(b.name));
  if(!available.length)return <div className="space-y-5"><p className="text-sm text-muted-foreground">Tidak ada pemain tersedia. Tambah pemain di menu Data pemain terlebih dahulu.</p><Button variant="outline" onClick={props.onCancel}>Tutup</Button></div>;
  return <Form {...props} submit="Tambah pemain" onSubmit={f=>{const player=players.find(p=>p.id===f.get('player'));if(!player)throw Error('Pilih pemain terlebih dahulu.');return save(d=>addParticipant(d.sessions.find(s=>s.id===session.id),player),'Pemain ditambahkan');}}><p className="text-sm text-muted-foreground">{session.title} · {idr(session.fee)} / pemain</p><Picker label="Pilih pemain" name="player" required options={available.map(p=>[p.id,p.name])}/></Form>;
}
export function PaymentForm({session,participant,save,...props}){
  const [paid,setPaid]=useState(String(participant.paid));
  return <Form {...props} onSubmit={f=>save(d=>{const p=d.sessions.find(s=>s.id===session.id).participants.find(p=>p.id===participant.id);Object.assign(p,{paid:paid==='true',amount:Number(f.get('amount')),paidAt:paid==='true'?f.get('paidAt'):null});},'Pembayaran diperbarui')}><Picker label="Status pembayaran" name="paid" value={paid} onValueChange={setPaid} options={[["false","Belum bayar"],["true","Lunas"]]}/><Field label="Jumlah pembayaran (Rp)" name="amount" type="number" min={0} max={100000000} defaultValue={participant.amount} required/>{paid==='true'&&<Field label="Tanggal pembayaran" name="paidAt" type="date" defaultValue={participant.paidAt||today()} max={today()} required/>}</Form>;
}
export function CompleteSessionForm({target,save,...props}){
  const {session}=target;
  return <Form {...props} submit="Ya, tandai selesai" onSubmit={()=>save(d=>{const current=d.sessions.find(s=>s.id===session.id);if(current)current.completed=true;},'Jadwal ditandai selesai')}>
    <p className="text-sm text-muted-foreground">{session.title} · {fmt(session.date,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</p>
    <p className="text-sm">Setelah selesai, jadwal ini dikunci. Data pemain, kehadiran, dan pembayaran tidak dapat diubah lagi.</p>
  </Form>;
}
export function DeleteForm({target,state,save,...props}){
  const [scope,setScope]=useState('one');
  const session=target.session;
  return <Form {...props} danger submit="Hapus" onSubmit={()=>save(d=>{
    if(target.type==='delete-player')d.players.find(p=>p.id===target.player.id).deleted=true;
    else if(target.type==='remove-participant')d.sessions.find(s=>s.id===session.id).participants=d.sessions.find(s=>s.id===session.id).participants.filter(p=>p.id!==target.participant.id);
    else d.sessions=d.sessions.filter(s=>scope==='one'?s.id!==session.id:!(s.seriesId===session.seriesId&&s.date>=session.date));
  },'Data berhasil dihapus')}>
    <p className="text-sm text-muted-foreground">{target.type==='delete-player'?`${target.player.name} akan dihapus dari daftar. Riwayat jadwal dan pembayarannya tetap tersimpan.`:'Data peserta, kehadiran, dan pembayaran pada sesi yang dihapus ikut dihapus dari perhitungan.'}</p>
    {target.type==='delete-session'&&session.seriesId&&<Picker label="Sesi yang dihapus" name="scope" value={scope} onValueChange={setScope} options={[["one","Hanya sesi ini"],["following",`Sesi ini dan setelahnya (${state.sessions.filter(s=>s.seriesId===session.seriesId&&s.date>=session.date).length} sesi)`]]}/>}
  </Form>;
}
