export const idr=n=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(n);
export const fmt=(d,options={day:'numeric',month:'long',year:'numeric'})=>new Intl.DateTimeFormat('id-ID',options).format(new Date(d+'T12:00:00'));
export const initials=name=>name.split(' ').filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase();
export function shiftDate(value,amount,unit='day'){const d=new Date((value.length===7?value+'-01':value)+'T12:00:00');if(unit==='month')d.setMonth(d.getMonth()+amount);else d.setDate(d.getDate()+amount);const result=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;return unit==='month'?result.slice(0,7):result;}
