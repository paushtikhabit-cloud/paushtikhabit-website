'use strict';
const el=id=>document.getElementById(id);
const time=el('daily-time');
const slug=document.body.dataset.product;
const name=el('product-title').textContent;
const pad=v=>String(v).padStart(2,'0');
const localStamp=d=>d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())+'T'+pad(d.getHours())+pad(d.getMinutes())+pad(d.getSeconds());
const utcStamp=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
function eventDetails(){
 if(!time.checkValidity())return null;
 const [hour,min]=time.value.split(':').map(Number);const start=new Date();start.setHours(hour,min,0,0);
 if(start<=new Date()){start.setDate(start.getDate()+1);start.setHours(hour,min,0,0)}
 const end=new Date(start.getTime()+5*60000);
 return {start,end,title:name+' reminder',details:'Paushtik Habit daily reminder. Follow the directions on your product packaging.'};
}
function refreshGoogle(){
 const entry=eventDetails();if(!entry){el('google').removeAttribute('href');return;}
 const {start,end,title,details}=entry;const params=new URLSearchParams({action:'TEMPLATE',text:title,dates:localStamp(start)+'/'+localStamp(end),ctz:Intl.DateTimeFormat().resolvedOptions().timeZone,recur:'RRULE:FREQ=DAILY',details});
 el('google').href='https://calendar.google.com/calendar/render?'+params;
}
time.addEventListener('input',refreshGoogle);
el('download').disabled=false;
refreshGoogle();
el('google').addEventListener('click',e=>{if(!eventDetails()){e.preventDefault();time.reportValidity();}else refreshGoogle()});
const esc=s=>s.replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
function fold(line){let out='',chunk='';for(const char of line){if(new TextEncoder().encode(chunk+char).length>73){out+=chunk+'\r\n';chunk=' ';}chunk+=char;}return out+chunk}
el('download').addEventListener('click',()=>{
 const e=eventDetails();if(!e){time.reportValidity();return;}
 const uid=(globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2))+'@paushtikhabit.com';
 const contents=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Paushtik Habit//Daily Reminder//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+uid,'DTSTAMP:'+utcStamp(new Date()),'DTSTART:'+localStamp(e.start),'DTEND:'+localStamp(e.end),'RRULE:FREQ=DAILY','SUMMARY:'+esc(e.title),'DESCRIPTION:'+esc(e.details),'TRANSP:TRANSPARENT','BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT0M','DESCRIPTION:'+esc(e.title),'END:VALARM','END:VEVENT','END:VCALENDAR'].map(fold).join('\r\n')+'\r\n';
 const url=URL.createObjectURL(new Blob([contents],{type:'text/calendar;charset=utf-8'}));const link=document.createElement('a');link.href=url;link.download=slug+'-daily-reminder.ics';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
});

const reportNotice=el('notice');
const reportError=el('report-error');
const reportList=el('reports');
const reportSelect=el('batch');
const reportLink=el('report-link');
(async()=>{
 try {
  const url=new URL('reports/index.json',location.href);
  const response=await fetch(url,{cache:'no-cache'});
  if(!response.ok)throw new Error('Could not load reports');
  const rows=await response.json();
  if(!Array.isArray(rows))throw new Error('Invalid report list');
  const entries=new Map();
  for(const row of rows){
   if(row && typeof row.batch==='string' && row.batch.trim() && typeof row.file==='string' && /^[A-Za-z0-9][A-Za-z0-9._-]*[.]pdf$/i.test(row.file))entries.set(row.batch.trim(),row.file);
  }
  if(rows.length && !entries.size)throw new Error('Invalid report records');
  if(!entries.size)return;
  for(const [batch,file] of entries)reportSelect.add(new Option(batch,new URL(file,url).href));
  reportSelect.addEventListener('change',()=>{
   if(reportSelect.value){reportLink.href=reportSelect.value;reportLink.hidden=false;}
   else {reportLink.removeAttribute('href');reportLink.hidden=true;}
  });
  reportNotice.hidden=true;reportList.hidden=false;
 }catch{
   reportNotice.hidden=true;reportError.hidden=false;
 }
})();
