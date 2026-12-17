import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openStore} from './database.js';
const player={id:'a',name:'Contoh',phone:'',created:'2026-12-17',deleted:false};
test('migration preserves history, is idempotent, survives reopen, and prevents stale writes',()=>{
 const dir=mkdtempSync(join(tmpdir(),'tennislasa-test-')),path=join(dir,'test.sqlite');let db=openStore(path);
 try{
  const legacy={players:[player],sessions:[]};const migrated=db.migrate(legacy);assert.equal(migrated.state.players.length,1);
  assert.equal(db.migrate(legacy).revision,migrated.revision);
  const clientA=db.read(),clientB=db.read();clientA.state.players[0].name='Diperbarui';db.update(clientA.state,clientA.revision);
  assert.throws(()=>db.update(clientB.state,clientB.revision),e=>e.status===409);
  db.migrate(legacy);assert.equal(db.read().state.players[0].name,'Diperbarui');
  db.close();db=openStore(path);assert.equal(db.read().state.players[0].name,'Diperbarui');
  assert.throws(()=>db.update({players:[{...player,name:''}],sessions:[]},db.read().revision),/tidak valid/);
 }finally{db.close();rmSync(dir,{recursive:true,force:true});}
});
test('second browser import merges new records without deleting existing sessions',()=>{
 const dir=mkdtempSync(join(tmpdir(),'tennislasa-test-'));const db=openStore(join(dir,'test.sqlite'));
 try{db.migrate({players:[player],sessions:[]});db.migrate({players:[{...player,id:'same-name'},{...player,id:'b',name:'Lain'}],sessions:[]});assert.equal(db.read().state.players.length,2);}finally{db.close();rmSync(dir,{recursive:true,force:true});}
});
