/* Renewal Reminder: dates, repeats, month totals and the .ics calendar file. No page code here. */
(function () {
'use strict';
const pad=n=>String(n).padStart(2,'0'),iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const day=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const now0=()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate())};
const gap=(s,t=now0())=>Math.round((day(s)-t)/864e5);
const MON={m:1,q:3,h:6,y:12},PER={w:365.25/7,m:12,q:4,h:2,y:1,n:0};
function nth(it,k){ // k-th repeat counted from the original day, so the 31st stays the 31st
  const a=day(it.date),D=it.anchor||a.getDate();
  if(it.cyc==='w')return iso(new Date(a.getFullYear(),a.getMonth(),a.getDate()+7*k));
  const m=a.getMonth()+MON[it.cyc]*k,last=new Date(a.getFullYear(),m+1,0).getDate();return iso(new Date(a.getFullYear(),m,Math.min(D,last)))}
function rolled(it,t=now0()){if(it.cyc==='n')return it.date;let k=1;while(k<2000&&gap(nth(it,k),t)<0)k++;return nth(it,k)}
function months(items,t=now0()){
  const M=Array.from({length:12},(_,i)=>({d:new Date(t.getFullYear(),t.getMonth()+i,1),v:0})),end=new Date(t.getFullYear(),t.getMonth()+12,1);
  for(const it of items){if(it.done||!it.amt)continue;for(let k=0;k<700;k++){const s=k?(it.cyc==='n'?null:nth(it,k)):it.date;if(!s)break;const x=day(s);if(x>=end)break;if(x>=t)M[(x.getFullYear()-t.getFullYear())*12+x.getMonth()-t.getMonth()].v+=it.amt}}
  return M}
const esc=s=>String(s).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');
function fold(l){const e=new TextEncoder();let out='',n=0;for(const ch of l){const b=e.encode(ch).length;if(n+b>74){out+='\r\n ';n=1}out+=ch;n+=b}return out}
function rrule(it){if(it.cyc==='n'||it.kind==='warranty')return'';if(it.cyc==='w')return'RRULE:FREQ=WEEKLY';
  const D=it.anchor||day(it.date).getDate(),base=it.cyc==='y'?`RRULE:FREQ=YEARLY;BYMONTH=${day(it.date).getMonth()+1}`:`RRULE:FREQ=MONTHLY;INTERVAL=${MON[it.cyc]}`;
  if(D<=28)return it.cyc==='y'?'RRULE:FREQ=YEARLY':base;return base+`;BYMONTHDAY=${Array.from({length:D-27},(_,i)=>28+i).join(',')};BYSETPOS=-1`}
function calendar(items,money,label,stamp=new Date()){
  const z=s=>s.replace(/-/g,''),L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//AI Pathshala//Renewal Reminder//EN','CALSCALE:GREGORIAN'];
  for(const it of items){const n=day(it.date);n.setDate(n.getDate()+1);const r=rrule(it),h=it.lead*24-9;
    L.push('BEGIN:VEVENT','UID:'+it.id+'@renewal-reminder','DTSTAMP:'+stamp.toISOString().replace(/[-:]|\.\d+/g,''),'DTSTART;VALUE=DATE:'+z(it.date),'DTEND;VALUE=DATE:'+z(iso(n)),'SUMMARY:'+esc(`${it.name}: ${label(it)}${it.amt?' ('+money(it.amt)+')':''}`));
    if(it.note)L.push('DESCRIPTION:'+esc(it.note));if(r)L.push(r);
    L.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+esc(it.name),h>0?`TRIGGER:-PT${h}H`:'TRIGGER:PT9H','END:VALARM','END:VEVENT')}
  L.push('END:VCALENDAR');return L.map(fold).join('\r\n')+'\r\n'}
window.RenewalEngine = { iso, day, now0, gap, PER, nth, rolled, months, rrule, calendar };
})();
