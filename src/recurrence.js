const iso = d => d.toISOString().slice(0,10);
function parse(value){
  const d=new Date(`${value}T00:00:00Z`);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||!Number.isFinite(d.getTime())||iso(d)!==value)throw Error('Tanggal tidak valid.');
  return d;
}
export const frequencyLabels={none:'Tidak berulang',daily:'Harian',weekly:'Mingguan',monthly:'Bulanan',yearly:'Tahunan'};
export function recurrenceDates(start,rule={frequency:'none'}){
  const anchor=parse(start),frequency=rule.frequency;
  if(!(frequency in frequencyLabels))throw Error('Jenis pengulangan tidak valid.');
  if(frequency==='none')return [start];
  const end=parse(rule.until),interval=Number(rule.interval);
  if(end<anchor)throw Error('Tanggal akhir tidak boleh sebelum tanggal mulai.');
  if(!Number.isInteger(interval)||interval<1||interval>100)throw Error('Interval harus antara 1 dan 100.');
  if(end.getUTCFullYear()-anchor.getUTCFullYear()>20)throw Error('Rentang pengulangan maksimal 20 tahun.');
  const results=[],add=d=>{if(results.length>=1000)throw Error('Maksimal 1.000 sesi per seri. Perpendek rentang pengulangan.');results.push(iso(d));};
  if(frequency==='daily'||frequency==='weekly'){
    const weekdays=[...new Set(rule.weekdays||[])];
    if(frequency==='weekly'&&(!weekdays.length||weekdays.some(n=>!Number.isInteger(n)||n<0||n>6)))throw Error('Pilih minimal satu hari pengulangan.');
    const weekStart=new Date(anchor);weekStart.setUTCDate(anchor.getUTCDate()-((anchor.getUTCDay()+6)%7));
    for(let d=new Date(anchor);d<=end;d.setUTCDate(d.getUTCDate()+1)){
      const days=Math.round((d-anchor)/86400000),weeks=Math.floor((d-weekStart)/604800000);
      if(frequency==='daily'?days%interval===0:weeks%interval===0&&weekdays.includes(d.getUTCDay()))add(d);
    }
  }else{
    for(let n=0;;n++){
      const month=frequency==='monthly'?anchor.getUTCMonth()+n*interval:anchor.getUTCMonth();
      const year=anchor.getUTCFullYear()+(frequency==='yearly'?n*interval:0);
      const d=new Date(Date.UTC(year,month,1));
      const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
      d.setUTCDate(Math.min(anchor.getUTCDate(),last));
      if(d>end)break;add(d);
    }
  }
  if(!results.length)throw Error('Tidak ada sesi dalam rentang dan hari yang dipilih.');
  return results;
}
export function createSessions(data,rule){
  const dates=recurrenceDates(data.date,rule),seriesId=rule.frequency==='none'?null:crypto.randomUUID();
  return dates.map(date=>({...data,date,id:crypto.randomUUID(),participants:[],...(seriesId?{seriesId,recurrence:{...rule,start:data.date}}:{})}));
}
