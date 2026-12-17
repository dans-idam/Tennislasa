import { frequencyLabels } from '../src/recurrence.js';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createHash } from 'node:crypto';

const fail = (message, status = 400) => { throw Object.assign(new Error(message), {status}); };
const text = (v, max = 200) => typeof v === 'string' && v.length <= max;
const date = v => text(v, 10) && /^\d{4}-\d{2}-\d{2}$/.test(v);
const money = v => Number.isSafeInteger(v) && v >= 0 && v <= 100000000;
export function validate(state) {
  if (!state || !Array.isArray(state.players) || !Array.isArray(state.sessions)) fail('Format data tidak valid.');
  const ids = new Set();
  for (const p of state.players) {
    if (!text(p.id) || !p.id || ids.has(p.id) || !text(p.name,80) || !p.name.trim() || !text(p.phone,25) || !date(p.created) || typeof p.deleted !== 'boolean') fail('Data pemain tidak valid.');
    ids.add(p.id);
  }
  const sessions = new Set();
  for (const s of state.sessions) {
    if (!text(s.id) || !s.id || sessions.has(s.id) || !text(s.title,80) || !s.title.trim() || !text(s.location,120) || !s.location.trim() || !date(s.date) || !/^\d{2}:\d{2}$/.test(s.time) || !/^\d{2}:\d{2}$/.test(s.end) || s.end<=s.time || !money(s.fee) || !Number.isInteger(s.capacity) || s.capacity<1 || s.capacity>100 || !Array.isArray(s.participants) || s.participants.length>s.capacity || (s.completed!==undefined&&typeof s.completed!=='boolean')) fail('Data jadwal tidak valid.');
    if(s.seriesId!==undefined && (!text(s.seriesId)||!s.seriesId||!s.recurrence)) fail('Seri jadwal tidak valid.');
    if(s.recurrence){const r=s.recurrence;if(!s.seriesId||!(r.frequency in frequencyLabels)||r.frequency==='none'||!Number.isInteger(r.interval)||r.interval<1||r.interval>100||!date(r.start)||!date(r.until)||r.until<r.start||!Array.isArray(r.weekdays)||r.weekdays.some(d=>!Number.isInteger(d)||d<0||d>6)||(r.frequency==='weekly'&&!r.weekdays.length))fail('Pengulangan tidak valid.');}
    sessions.add(s.id); const participants = new Set(), people = new Set();
    for (const p of s.participants) {
      if (!text(p.id) || !p.id || participants.has(p.id) || !ids.has(p.playerId) || people.has(p.playerId) || !text(p.name,80) || !money(p.amount) || typeof p.paid!=='boolean' || typeof p.attended!=='boolean' || (p.paid ? !date(p.paidAt) : p.paidAt!==null)) fail('Data peserta tidak valid.');
      participants.add(p.id); people.add(p.playerId);
    }
  }
}
export function openStore(path) {
  mkdirSync(dirname(path), {recursive:true});
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS app_state (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, data TEXT NOT NULL);
    INSERT OR IGNORE INTO app_state VALUES(1,0,'{"players":[],"sessions":[]}');
    CREATE TABLE IF NOT EXISTS browser_imports (hash TEXT PRIMARY KEY, data TEXT NOT NULL, imported_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);`);
  const read = () => {const row=db.prepare('SELECT revision,data FROM app_state WHERE id=1').get();return {revision:row.revision,state:JSON.parse(row.data)};};
  const update = (state,revision) => {
    validate(state);
    if (!Number.isSafeInteger(revision)) fail('Revisi data tidak valid.');
    const current=read();
    const nextById=new Map(state.sessions.map(s=>[s.id,s]));
    for(const session of current.state.sessions){
      if(session.completed&&nextById.has(session.id)&&JSON.stringify(session)!==JSON.stringify(nextById.get(session.id)))fail('Jadwal yang sudah selesai tidak dapat diubah.');
    }
    const result=db.prepare('UPDATE app_state SET data=?,revision=revision+1 WHERE id=1 AND revision=?').run(JSON.stringify(state),revision);
    if (!result.changes) fail('Data telah berubah di browser lain. Data terbaru dimuat; buka kembali formulir dan ulangi perubahan.',409);
    return read();
  };
  const migrate = legacy => {
    validate(legacy); const raw=JSON.stringify(legacy),hash=createHash('sha256').update(raw).digest('hex');
    db.exec('BEGIN IMMEDIATE');
    try {
      if (!db.prepare('SELECT hash FROM browser_imports WHERE hash=?').get(hash)) {
        const current=read(), mapping=new Map();
        for(const p of legacy.players){
          const match=current.state.players.find(q=>q.id===p.id || (p.phone && q.phone.replace(/\D/g,'')===p.phone.replace(/\D/g,'')) || (!p.phone && !q.phone && q.name.toLowerCase()===p.name.toLowerCase()));
          mapping.set(p.id,match?.id||p.id); if(!match)current.state.players.push(p);
        }
        for(const s of legacy.sessions) if(!current.state.sessions.some(q=>q.id===s.id)) current.state.sessions.push({...s,participants:s.participants.map(p=>({...p,playerId:mapping.get(p.playerId)}))});
        update(current.state,current.revision);
        db.prepare('INSERT INTO browser_imports(hash,data) VALUES(?,?)').run(hash,raw);
      }
      db.exec('COMMIT'); return read();
    } catch(e){db.exec('ROLLBACK');throw e;}
  };
  return {read,update,migrate,close:()=>db.close()};
}
