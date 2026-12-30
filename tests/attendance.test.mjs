import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
class Element {
 constructor(){this.value='';this.hidden=false;this.disabled=false;this.textContent='';this.children=[];this.events={};this.style={};this.dataset={};this.attributes={}}
 addEventListener(type,fn){this.events[type]=fn}
 replaceChildren(){this.children=[]}
 append(...items){this.children.push(...items)}
 insertRow(){const row=new Element();this.children.push(row);return row}
 insertCell(){const cell=new Element();this.children.push(cell);return cell}
 setAttribute(k,v){this.attributes[k]=v}
 focus(){} scrollIntoView(){}
}
class FixedDate extends Date {constructor(...a){super(...(a.length?a:['2026-10-28T12:00:00Z']))} static now(){return new Date('2026-10-28T12:00:00Z').getTime()}}
function record(date,id,comments=''){return {id,employee_id:795,attendance_date:date,created_at:date+'T09:00:00Z',check_in:'09:00:00',check_out:'17:00:00',hours:'08:00',comments,created_by:'u1'}}
async function app(initialRows,loggedIn=true,initialEmployees=[{id:795,name:'Ahmed',lob:'Justice',is_active:true}],now='2026-10-28T12:00:00Z'){
 class ClockDate extends FixedDate {constructor(...a){super(...(a.length?a:[now]))} static now(){return new Date(now).getTime()}}
 const nodes={};const el=id=>nodes[id]??=new Element();
 let rows=structuredClone(initialRows),exports=[],queries=[],fail=false,confirmed=true,loginBody,loseInsertResponse=false;
 const session={user:{id:'u1',email:'private@example.invalid'}};
 const db={auth:{onAuthStateChange(){},async getSession(){return {data:{session:loggedIn?session:null},error:null}},async setSession(tokens){assert.equal(tokens.access_token,'access');return {data:{session},error:null}},async signOut(){return {error:null}}},from(table){
  let from,to,id,less,greater,activeOnly,ascending=true,operation='select',payload;const equalities={};
  const matches=r=>Object.entries(equalities).every(([key,value])=>r[key]===value);
  const q={select(){return q},gte(k,v){from=v;return q},lte(k,v){to=v;return q},lt(k,v){less=v;return q},gt(k,v){greater=v;return q},order(k,options){if(options)ascending=options.ascending;return q},async limit(n){if(fail)return {error:{message:'offline'}};return {data:rows.filter(r=>(!less||r.attendance_date<less)&&(!greater||r.attendance_date>greater)).sort((a,b)=>(ascending?1:-1)*a.attendance_date.localeCompare(b.attendance_date)).slice(0,n),error:null}},eq(k,v){equalities[k]=v;if(k==='is_active')activeOnly=v;else if(k==='id')id=v;return q},insert(p){operation='insert';payload=p;return q},update(p){operation='update';payload=p;return q},delete(){operation='delete';return q},
   async maybeSingle(){if(fail)return {error:{message:'offline'}};if(table==='app_users')return {data:{user_id:'u1',username:'hashem'},error:null};return {data:structuredClone(rows.find(matches) || null),error:null}},
   async range(start,end){queries.push({from,to,start,end});if(fail)return {error:{message:'offline'}};return {data:rows.filter(r=>r.attendance_date>=from&&r.attendance_date<=to).sort((a,b)=>a.attendance_date.localeCompare(b.attendance_date)||a.id.localeCompare(b.id)).slice(start,end+1),error:null}},
   then(resolve,reject){return Promise.resolve({data:structuredClone(initialEmployees.filter(e=>activeOnly===undefined || e.is_active===activeOnly)),error:null}).then(resolve,reject)},
   async single(){if(fail)return {error:{message:'offline'}};let r=rows.find(matches);if(operation==='insert'){if(rows.some(r=>r.id===payload.id || (r.employee_id===payload.employee_id && r.attendance_date===payload.attendance_date)))return {error:{code:'23505',message:'duplicate key'}};r={...payload,created_at:'2026-10-28T12:00:00Z'};rows.push(r);if(loseInsertResponse){loseInsertResponse=false;return {error:{message:'response lost'}}}}if(operation==='update'&&r)Object.assign(r,payload);if(operation==='delete')rows=rows.filter(r=>r.id!==id);return r?{data:structuredClone(r),error:null}:{error:{message:'not found'}}},
  };return q;
 }};
 const c={Date:ClockDate,Intl,console,crypto:webcrypto,setTimeout,window:{supabase:{createClient:()=>db}},document:{getElementById:el,querySelector:()=>el('tbody'),createElement:()=>new Element()},alert:message=>el('alert').textContent=message,confirm:()=>confirmed,fetch:async(url,opts)=>{loginBody=JSON.parse(opts.body);assert(url.endsWith('/username-login'));return {ok:true,json:async()=>({access_token:'access',refresh_token:'refresh'})}},XLSX:{utils:{book_new:()=>({}),aoa_to_sheet:x=>x,book_append_sheet:(wb,s,n)=>wb[n]=s},writeFile:(wb,name)=>exports.push({wb,name})}};
 vm.createContext(c);vm.runInContext(script,c);
 const run=s=>vm.runInContext(s,c); const tick=()=>new Promise(r=>setImmediate(r)); await tick();await tick();
 const filter=async(from,to)=>{el('fromDate').value=from;el('toDate').value=to;await run('applyDateFilter()')};
 return {el,run,filter,exports,queries,rows:()=>rows,fail:v=>fail=v,confirm:v=>confirmed=v,login:()=>loginBody,loseInsertResponse:()=>loseInsertResponse=true,setNow:v=>now=v,tick};
}
const sample=()=>[record('2026-10-09','r9'),record('2026-10-05','r5'),record('2026-10-07','r7','Sick Leave'),record('2026-10-28','today'),record('2026-10-04','before'),record('2026-10-10','after')];
test('instant check-in uses the selected employee and Cairo click time to the minute with a 17:00 default',async()=>{
 const people=[{id:795,name:'Ahmed',is_active:true},{id:829,name:'Abdulla',is_active:true}];
 const a=await app([],true,people,'2026-12-29T07:15:37Z');
 a.el('empSelect').value='829';a.el('attDate').value='2026-01-01';
 a.el('checkIn').value='11:00';a.el('checkOut').value='14:00';a.el('comments').value='Annual Leave';
 const saving=a.run('instantCheckIn()');
 assert.equal(a.el('instantCheckInButton').disabled,true);assert.equal(a.el('instantCheckOutButton').disabled,true);
 a.setNow('2026-12-29T07:20:00Z');await saving;
 const saved=a.rows()[0];assert.equal(saved.employee_id,829);assert.equal(saved.attendance_date,'2026-12-29');
 assert.equal(saved.check_in,'09:15');assert.equal(saved.check_out,'17:00');assert.equal(saved.hours,'07:45');assert.equal(saved.comments,'');
 assert.equal(a.el('empSelect').value,'829');assert.equal(a.el('attDate').value,'2026-01-01');assert.equal(a.el('checkIn').value,'11:00');
 assert.equal(a.el('instantCheckInButton').disabled,false);assert.equal(a.el('tbody').children[0].children[3].textContent,'09:15');
 await a.run('instantCheckIn()');assert.equal(a.rows().length,1);assert.match(a.el('status').textContent,/الشخص مسجل من قبل/);
});
test('late instant check-in leaves checkout pending and contributes zero hours to both Excel sheets',async()=>{
 const a=await app([],true,undefined,'2026-12-29T15:01:00Z');
 await a.run('instantCheckIn()');
 const saved=a.rows()[0];assert.equal(saved.check_in,'17:01');assert.equal(saved.check_out,null);assert.equal(saved.hours,'00:00');
 assert.equal(a.el('tbody').children[0].children[4].textContent,'');
 a.run('exportToExcel()');const wb=a.exports[0].wb,detail=wb['Support Team Attendance'][1];
 assert.equal(detail[4],'');assert.equal(detail[5].v,0);assert.equal(detail[5].f,'IF(OR(D2="",E2=""),0,MOD(E2-D2,1))');
 assert.equal(wb.Summary[1][10].v,0);assert.equal(wb.Summary[1][4],1);
 await a.run('instantCheckIn()');assert.equal(a.rows().length,1);
 a.setNow('2026-12-29T17:31:48Z');await a.run('instantCheckOut()');
 assert.equal(a.rows()[0].check_out,'19:31');assert.equal(a.rows()[0].hours,'02:30');
 a.run('exportToExcel()');const finished=a.exports[1].wb;
 assert.equal(finished['Support Team Attendance'][1][5].v,150/1440);assert.equal(finished.Summary[1][10].v,150/1440);
});
test('17:00 remains the default for instant check-in at or before 17:00',async()=>{
 for(const [now,checkIn,hours] of [['2026-12-29T14:59:00Z','16:59','00:01'],['2026-12-29T15:00:00Z','17:00','00:00']]){
  const a=await app([],true,undefined,now);await a.run('instantCheckIn()');
  assert.equal(a.rows()[0].check_in,checkIn);assert.equal(a.rows()[0].check_out,'17:00');assert.equal(a.rows()[0].hours,hours);
 }
});
test('editing an incomplete late check-in keeps zero hours until checkout is entered',async()=>{
 const r={...record('2026-12-29','pending'),check_in:'18:00:00',check_out:null,hours:'00:00'};
 const a=await app([r],true,undefined,'2026-12-29T16:00:00Z');
 a.run("startEdit('pending')");assert.equal(a.el('checkOut').value,'');
 await a.run('addRecord()');
 assert.equal(a.rows()[0].check_out,null);assert.equal(a.rows()[0].hours,'00:00');
 a.run("startEdit('pending')");a.el('checkOut').value='02:00';await a.run('addRecord()');
 assert.equal(a.rows()[0].hours,'08:00');
 a.run('exportToExcel()');const wb=a.exports[0].wb;
 assert.equal(wb['Support Team Attendance'][1][5].v,8/24);assert.equal(wb.Summary[1][10].v,8/24);
});
test('instant check-in defaults to the already selected employee and rejects database duplicates outside the displayed range',async()=>{
 const a=await app([record('2026-10-28','today')]);
 await a.filter('2026-10-01','2026-10-09');await a.run('instantCheckIn()');
 assert.equal(a.rows().length,1);assert.equal(a.rows()[0].check_in,'09:00:00');assert.match(a.el('status').textContent,/الشخص مسجل من قبل/);
 const b=await app([]);await b.run('instantCheckIn()');assert.equal(b.rows()[0].employee_id,795);
});
test('instant checkout finds only the selected employee today in the database even while browsing history',async()=>{
 const a=await app([record('2026-10-27','yesterday'),record('2026-10-28','today','إذن ساعتين'),{...record('2026-10-28','other'),employee_id:829}]);
 await a.filter('2026-10-27','2026-10-27');
 a.rows().find(r=>r.id==='today').check_in='11:15:00';
 const previous=structuredClone(a.rows().find(r=>r.id==='yesterday')),other=structuredClone(a.rows().find(r=>r.id==='other'));
 await a.run('instantCheckOut()');const saved=a.rows().find(r=>r.id==='today');
 assert.equal(saved.check_out,'15:00');assert.equal(saved.check_in,'11:15:00');assert.equal(saved.hours,'03:45');assert.equal(saved.comments,'إذن ساعتين');
 assert.equal(saved.created_by,'u1');assert.deepEqual(a.rows().find(r=>r.id==='yesterday'),previous);assert.deepEqual(a.rows().find(r=>r.id==='other'),other);
 assert.equal(a.run('selectedDay'),'2026-10-27');assert.match(a.el('status').textContent,/خارج الفترة المعروضة/);
});
test('instant checkout drops seconds at the click and keeps both exports and manual edits in hours and minutes',async()=>{
 const r={...record('2026-12-29','today'),check_in:'09:15:00'};
 const a=await app([r],true,undefined,'2026-12-29T10:43:19Z');
 const saving=a.run('instantCheckOut()');a.setNow('2026-12-29T10:50:00Z');await a.run('instantCheckOut()');await saving;
 assert.equal(a.rows()[0].check_out,'12:43');assert.equal(a.rows()[0].hours,'03:28');
 assert.match(a.el('status').textContent,/12:43/);assert.doesNotMatch(a.el('status').textContent,/12:43:19/);assert.equal(a.el('tbody').children[0].children[4].textContent,'12:43');
 a.run('exportToExcel()');const wb=a.exports[0].wb,detail=wb['Support Team Attendance'][1];
 assert.equal(detail[3].z,'hh:mm');assert.equal(detail[4].z,'hh:mm');assert.equal(detail[5].z,'[h]:mm');assert.equal(wb.Summary[1][10].z,'[h]:mm');
 assert(Math.abs(detail[3].v-(9*60+15)/1440)<1e-12);
 assert(Math.abs(detail[5].v-(3*60+28)/1440)<1e-12);assert.equal(wb.Summary[1][10].v,detail[5].v);
 a.run("startEdit('today')");assert.equal(a.el('checkIn').value,'09:15');assert.equal(a.el('checkOut').value,'12:43');
 await a.run('addRecord()');assert.equal(a.rows()[0].check_in,'09:15');assert.equal(a.rows()[0].check_out,'12:43');assert.equal(a.rows()[0].hours,'03:28');
});
test('instant checkout shows attendance created by another browser after the current view loaded',async()=>{
 const a=await app([]);a.rows().push(record('2026-10-28','other-browser'));
 await a.run('instantCheckOut()');assert.equal(a.rows().length,1);assert.equal(a.rows()[0].check_out,'15:00');
 assert.equal(a.run('records.length'),1);assert.equal(a.el('tbody').children.length,1);assert.equal(a.el('emptyRecords').hidden,true);
});
test('instant checkout refuses missing attendance, leave records, missing check-in and future check-in',async()=>{
 for(const rows of [[],[record('2026-10-27','yesterday')],[{...record('2026-10-28','leave','Annual Leave'),check_in:null}],
   [record('2026-10-28','leave','Casual Leave')],[{...record('2026-10-28','empty'),check_in:null}],[{...record('2026-10-28','future'),check_in:'16:00:00'}]]){
  const a=await app(rows);await a.run('instantCheckOut()');assert.deepEqual(a.rows(),rows);
  assert.equal(a.el('status').attributes.role,'alert');assert.equal(a.el('instantCheckOutButton').disabled,false);
 }
});
test('instant actions require authentication and an active employee, and are disabled during editing or other requests',async()=>{
 const a=await app(sample());a.run("startEdit('today')");
 assert.equal(a.el('instantCheckInButton').disabled,true);assert.equal(a.el('instantCheckOutButton').disabled,true);
 await a.run('instantCheckIn()');await a.run('instantCheckOut()');assert.equal(a.rows().length,6);assert.equal(a.rows().find(r=>r.id==='today').check_out,'17:00:00');
 a.run('cancelEdit()');assert.equal(a.el('instantCheckInButton').disabled,false);
 a.run('setBusy(true)');await a.run('instantCheckIn()');await a.run('instantCheckOut()');assert.equal(a.rows().length,6);a.run('setBusy(false)');
 const b=await app([],false);await b.run('instantCheckIn()');await b.run('instantCheckOut()');assert.equal(b.rows().length,0);
 const c=await app([],true,[{id:795,name:'Ahmed',is_active:false}]);c.el('empSelect').value='795';
 await c.run('instantCheckIn()');await c.run('instantCheckOut()');assert.equal(c.rows().length,0);
});
test('instant actions report failed requests and re-enable controls without falsely reporting a save',async()=>{
 const a=await app([record('2026-10-28','today')]);a.fail(true);await a.run('instantCheckOut()');
 assert.match(a.el('status').textContent,/تعذر تأكيد الانصراف/);assert.equal(a.rows()[0].check_out,'17:00:00');assert.equal(a.el('instantCheckOutButton').disabled,false);
 const b=await app([]);b.fail(true);await b.run('instantCheckIn()');assert.equal(b.rows().length,0);assert.match(b.el('status').textContent,/تعذر تأكيد الحفظ/);assert.equal(b.el('instantCheckInButton').disabled,false);
});
test('instant actions use the same Cairo date and time at midnight and during daylight saving time',async()=>{
 const a=await app([],true,undefined,'2026-12-28T22:00:07Z');await a.run('instantCheckIn()');
 assert.equal(a.rows()[0].attendance_date,'2026-12-29');assert.equal(a.rows()[0].check_in,'00:00');
 const b=await app([],true,undefined,'2026-07-01T21:30:00Z');await b.run('instantCheckIn()');
 assert.equal(b.rows()[0].attendance_date,'2026-07-02');assert.equal(b.rows()[0].check_in,'00:30');
});
test('another-project attendance starts at 09:00–17:00, saves edited times and exports to both sheets',async()=>{
 const note='Attende at Another Project';
 const a=await app([record('2026-10-27','previous',note),record('2026-10-26','outside',note)]);
 a.el('checkIn').value='08:00';a.el('checkOut').value='15:00';
 a.el('comments').value=note;a.el('comments').events.change();
 assert.equal(a.el('checkIn').value,'09:00');assert.equal(a.el('checkOut').value,'17:00');
 assert.equal(a.el('checkIn').disabled,false);assert.equal(a.el('checkOut').disabled,false);
 a.el('checkIn').value='10:00';a.el('checkOut').value='16:30';await a.run('addRecord()');
 const saved=a.rows().find(r=>r.attendance_date==='2026-10-28');
 assert.equal(saved.check_in,'10:00');assert.equal(saved.check_out,'16:30');assert.equal(saved.hours,'06:30');
 a.run("startEdit('"+saved.id+"')");a.el('comments').events.change();
 assert.equal(a.el('checkIn').value,'10:00');assert.equal(a.el('checkOut').value,'16:30');a.run('cancelEdit()');
 await a.filter('2026-10-27','2026-10-28');a.run('exportToExcel()');
 const {wb}=a.exports[0];
 assert.deepEqual(Object.keys(wb),['Support Team Attendance','Summary']);
 assert.equal(wb['Support Team Attendance'][2][6],note);
 assert.equal(wb['Support Team Attendance'][2][5].v,6.5/24);
 assert.equal(wb.Summary[1][5],2);assert.equal(wb.Summary[1][10].v,14.5/24);
});
test('opens on Cairo today, loads only today and shows current username',async()=>{
 const a=await app(sample());assert.equal(a.el('fromDate').value,'2026-10-28');assert.equal(a.el('toDate').value,'2026-10-28');assert.equal(a.el('appPanel').hidden,false);assert.equal(a.el('accountUsername').textContent,'hashem');assert.equal(a.el('tbody').children.length,1);assert.equal(a.queries[0].from,'2026-10-28');assert.equal(a.run("todayDate(new Date('2026-10-27T22:30:00Z'))"),'2026-10-28');
});
test('range starts at first populated day, arrows skip gaps and export the entire sorted period',async()=>{
 const a=await app(sample());await a.filter('2026-10-05','2026-10-09');
 assert.equal(a.run('selectedDay'),'2026-10-05');assert.equal(a.el('tbody').children.length,1);assert.equal(a.el('previousDayButton').disabled,true);assert.equal(a.el('nextDayButton').disabled,false);
 await a.run('navigateDay(1)');assert.equal(a.run('selectedDay'),'2026-10-07');assert.equal(a.el('tbody').children.length,1);assert.equal(a.el('tbody').children[0].children[0].textContent,'2026-10-07');
 a.run('exportToExcel()');const exported=a.exports[0];
 assert.deepEqual(Array.from(exported.wb['Support Team Attendance'].slice(1),r=>r[0]),['2026-10-05','2026-10-07','2026-10-09']);assert.equal(exported.wb.Summary[1][4],2);assert.equal(exported.wb.Summary[1][7],1);assert.equal(exported.wb.Summary[1][3],21);assert.equal(exported.wb.Summary[1][10].v,1);assert.equal(exported.wb.Summary[1][10].z,'[h]:mm');assert.equal(exported.name,'Attendance_Report_2026-10-05_to_2026-10-09.xlsx');
 await a.run('navigateDay(1)');assert.equal(a.run('selectedDay'),'2026-10-09');assert.equal(a.el('nextDayButton').disabled,true);await a.run('navigateDay(1)');assert.equal(a.run('selectedDay'),'2026-10-09');
 await a.run('navigateDay(-1)');assert.equal(a.run('selectedDay'),'2026-10-07');
});
test('blank To uses today; equal dates select one day; empty days omitted',async()=>{
 const a=await app(sample());await a.filter('2026-10-09','');assert.equal(a.run('activeRange.to'),'2026-10-28');assert.equal(a.el('tbody').children.length,1);assert.equal(a.run('records.length'),3);
 await a.filter('2026-10-07','2026-10-07');assert.equal(a.el('tbody').children.length,1);
 await a.filter('2026-10-06','2026-10-06');assert.equal(a.el('previousDayButton').disabled,true);assert.equal(a.el('nextDayButton').disabled,true);assert.equal(a.el('emptyRecords').hidden,false);a.run('exportToExcel()');assert.equal(a.exports.length,0);
});
test('invalid/reversed ranges do not fetch; dirty filters cannot export stale data',async()=>{
 const a=await app(sample());const count=a.queries.length;await a.filter('2026-10-09','2026-10-05');assert.equal(a.queries.length,count);a.run('exportToExcel()');assert.equal(a.exports.length,0);
 await a.filter('2026-02-30','2026-10-28');assert.equal(a.queries.length,count);
});
test('all API batches are fetched and exported beyond 1000 rows',async()=>{
 const a=await app(Array.from({length:1005},(_,i)=>record('2026-10-28',String(i).padStart(4,'0'))));assert.equal(a.el('tbody').children.length,1005);assert.equal(a.queries.length,2);a.run('exportToExcel()');assert.equal(a.exports[0].wb['Support Team Attendance'].length,1006);
});
test('failed filter preserves prior results and prevents mismatched export',async()=>{
 const a=await app(sample());a.fail(true);await a.filter('2026-10-05','2026-10-09');assert.equal(a.run('activeRange.from'),'2026-10-28');assert.equal(a.el('tbody').children.length,1);assert.equal(a.el('exportButton').disabled,true);
});
test('delete last record of displayed day advances to next remaining day; cancellation preserves it',async()=>{
 const a=await app(sample());await a.filter('2026-10-05','2026-10-09');await a.run('navigateDay(1)');
 a.confirm(false);await a.run("deleteRecord('r7')");assert.equal(a.rows().length,6);a.confirm(true);await a.run("deleteRecord('r7')");
 assert.equal(a.run('selectedDay'),'2026-10-09');assert.equal(a.el('tbody').children.length,1);assert.equal(a.el('nextDayButton').disabled,true);await a.run('navigateDay(-1)');assert.equal(a.run('selectedDay'),'2026-10-05');
});
test('edit recalculates hours and export sees updated row',async()=>{
 const a=await app(sample());a.run("startEdit('today')");a.el('checkIn').value='10:00';a.el('checkOut').value='17:00';a.el('empSelect').value='795';await a.run('addRecord()');assert.equal(a.rows().find(r=>r.id==='today').hours,'07:00');a.run('exportToExcel()');assert.equal(a.exports[0].wb['Support Team Attendance'][1][5].v,7/24);assert.equal(a.exports[0].wb['Support Team Attendance'][1][5].f,'IF(OR(D2="",E2=""),0,MOD(E2-D2,1))');
});
test('inserting outside the period saves but does not contaminate displayed/exported range',async()=>{
 const a=await app(sample());a.el('empSelect').value='795';a.el('attDate').value='2026-10-01';a.el('checkIn').value='09:00';a.el('checkOut').value='17:00';await a.run('addRecord()');assert.equal(a.rows().length,7);assert.equal(a.el('tbody').children.length,1);a.run('exportToExcel()');assert.equal(a.exports[0].wb['Support Team Attendance'].length,2);
});
test('username login uses endpoint then adopts Supabase session',async()=>{
 const a=await app(sample(),false);a.el('username').value=' Hashem ';a.el('password').value='unchanged password';await a.el('loginForm').events.submit({preventDefault(){}});assert.equal(a.login().username,'hashem');assert.equal(a.login().password,'unchanged password');assert.equal(a.el('password').value,'');assert.equal(a.el('appPanel').hidden,false);
});

test('homepage arrows browse nearest saved dates and export only the displayed day',async()=>{
 const a=await app(sample());assert.equal(a.run('selectedDay'),'2026-10-28');assert.equal(a.el('nextDayButton').disabled,true);
 await a.run('navigateDay(-1)');assert.equal(a.run('selectedDay'),'2026-10-10');assert.equal(a.el('tbody').children.length,1);assert.equal(a.el('fromDate').value,'2026-10-10');
 a.run('exportToExcel()');assert.deepEqual(Array.from(a.exports[0].wb['Support Team Attendance'].slice(1),r=>r[0]),['2026-10-10']);assert.equal(a.exports[0].name,'Attendance_Report_2026-10-10_to_2026-10-10.xlsx');
 await a.run('navigateDay(1)');assert.equal(a.run('selectedDay'),'2026-10-28');
});
test('empty today remains visible initially and arrows can reach nearest saved date',async()=>{
 const a=await app([record('2026-10-05','past'),record('2026-10-30','future')]);
 assert.equal(a.run('selectedDay'),'2026-10-28');assert.equal(a.el('emptyRecords').hidden,false);assert.equal(a.el('previousDayButton').disabled,false);assert.equal(a.el('nextDayButton').disabled,false);
 await a.run('navigateDay(-1)');assert.equal(a.run('selectedDay'),'2026-10-05');assert.equal(a.el('previousDayButton').disabled,true);await a.run('navigateDay(1)');assert.equal(a.run('selectedDay'),'2026-10-30');
});
test('no records disable both arrows on homepage and in filtered range',async()=>{
 const a=await app([]);assert.equal(a.el('previousDayButton').disabled,true);assert.equal(a.el('nextDayButton').disabled,true);assert.equal(a.el('emptyRecords').hidden,false);
 await a.filter('2026-10-01','2026-10-31');assert.equal(a.run('selectedDay'),null);assert.equal(a.el('previousDayButton').disabled,true);assert.equal(a.el('nextDayButton').disabled,true);
});
test('navigation confirms unsaved edits, blocks dirty filters and preserves prior day on fetch failure',async()=>{
 const a=await app(sample());a.run("startEdit('today')");a.confirm(false);await a.run('navigateDay(-1)');assert.equal(a.run('selectedDay'),'2026-10-28');assert.equal(a.run('editingId'),'today');
 a.confirm(true);await a.run('navigateDay(-1)');assert.equal(a.run('editingId'),null);assert.equal(a.run('selectedDay'),'2026-10-10');
 a.fail(true);await a.run('navigateDay(-1)');assert.equal(a.run('selectedDay'),'2026-10-10');assert.equal(a.el('tbody').children[0].children[0].textContent,'2026-10-10');a.fail(false);
 a.el('fromDate').value='2026-10-01';a.run('updateFilterHint()');assert.equal(a.el('previousDayButton').disabled,true);await a.run('navigateDay(-1)');assert.equal(a.run('selectedDay'),'2026-10-10');
});
test('Today restores home browsing and single-day export after a range',async()=>{
 const a=await app(sample());await a.filter('2026-10-05','2026-10-09');await a.run('openHomeDay(todayDate())');assert.equal(a.run('browseMode'),'home');assert.equal(a.run('selectedDay'),'2026-10-28');a.run('exportToExcel()');assert.equal(a.exports[0].wb['Support Team Attendance'].length,2);
});

function enterAttendance(a,date='2026-10-28') {
 a.el('empSelect').value='795';a.el('attDate').value=date;a.el('checkIn').value='09:00';a.el('checkOut').value='17:00';
}
test('same employee and day is rejected locally with a clear Arabic error; editing remains available',async()=>{
 const a=await app(sample());enterAttendance(a);await a.run('addRecord()');assert.equal(a.rows().length,6);assert.match(a.el('status').textContent,/الشخص مسجل من قبل في هذا اليوم/);assert.equal(a.el('status').attributes.role,'alert');
 a.run("startEdit('today')");a.el('checkIn').value='10:00';await a.run('addRecord()');assert.equal(a.rows().length,6);assert.equal(a.rows().find(r=>r.id==='today').hours,'07:00');
});
test('database duplicate outside the viewed day displays the same error without changing existing data',async()=>{
 const a=await app(sample());enterAttendance(a,'2026-10-05');await a.run('addRecord()');assert.equal(a.rows().length,6);assert.match(a.el('status').textContent,/الشخص مسجل من قبل في هذا اليوم/);assert.equal(a.rows().find(r=>r.id==='r5').check_in,'09:00:00');assert.equal(a.el('addButton').disabled,false);
});
test('a concurrent addition from another browser is caught by the database conflict',async()=>{
 const a=await app([]);a.rows().push(record('2026-10-28','other-browser'));enterAttendance(a);await a.run('addRecord()');assert.equal(a.rows().length,1);assert.match(a.el('status').textContent,/الشخص مسجل من قبل في هذا اليوم/);
});
test('employee can be added on another day, and after deleting their existing same-day record',async()=>{
 const a=await app([record('2026-10-27','yesterday')]);enterAttendance(a);await a.run('addRecord()');assert.equal(a.rows().length,2);
 const id=a.rows().find(r=>r.attendance_date==='2026-10-28').id;await a.run(`deleteRecord('${id}')`);assert.equal(a.rows().length,1);enterAttendance(a);await a.run('addRecord()');assert.equal(a.rows().length,2);
});
test('different employees can have attendance on the same day',async()=>{
 const other={...record('2026-10-28','other-employee'),employee_id:829};const a=await app([other]);enterAttendance(a);await a.run('addRecord()');assert.equal(a.rows().length,2);assert.equal(a.rows().filter(r=>r.employee_id===795).length,1);
});
test('retry after lost insert response recovers the saved UUID without duplication',async()=>{
 const a=await app([]);enterAttendance(a);a.loseInsertResponse();await a.run('addRecord()');assert.equal(a.rows().length,1);const savedId=a.rows()[0].id;assert.match(a.el('status').textContent,/تعذر تأكيد الحفظ/);await a.run('addRecord()');assert.equal(a.rows().length,1);assert.equal(a.rows()[0].id,savedId);assert.equal(a.run('records.length'),1);assert.match(a.el('status').textContent,/تم حفظ التسجيل/);
});

test('Excel formulas use entered times only and ignore notes and previously saved hour totals',async()=>{
 const permission={...record('2026-10-05','permission','إذن ساعتين'),check_in:'11:00:00',check_out:'17:00:00',hours:'08:00'};
 const leave={...record('2026-10-07','leave','Sick Leave'),check_in:'10:00:00',check_out:'17:00:00',hours:'00:00'};
 const a=await app([permission,leave]);await a.filter('2026-10-05','2026-10-09');a.run('exportToExcel()');const wb=a.exports[0].wb;
 const detail=wb['Support Team Attendance'];assert.equal(detail[1][3].v,11/24);assert.equal(detail[1][4].v,17/24);assert.equal(detail[1][3].z,'hh:mm');assert.equal(detail[1][5].v,6/24);assert.equal(detail[2][5].v,7/24);assert.equal(detail[2][5].f,'IF(OR(D3="",E3=""),0,MOD(E3-D3,1))');
 assert(Math.abs(wb.Summary[1][10].v-13/24)<1e-12);assert.equal(wb.Summary[1][10].f,"SUMIF('Support Team Attendance'!$H$2:$H$3,A2,'Support Team Attendance'!$F$2:$F$3)");assert.equal(detail['!cols'][7].hidden,true);
});
test('Excel durations preserve minutes, total beyond 24h, overnight shifts and empty times',async()=>{
 const rs=Array.from({length:22},(_,i)=>({...record(`2026-10-${String(i+1).padStart(2,'0')}`,String(i)),check_out:i===0?'17:30:00':'17:00:00'}));
 const a=await app(rs);await a.filter('2026-10-01','2026-10-31');a.run('exportToExcel()');const cell=a.exports[0].wb.Summary[1][10];assert(Math.abs(cell.v*24-176.5)<1e-9);assert.equal(cell.z,'[h]:mm');assert.match(cell.f,/\$F\$23/);
 const overnight={...record('2026-10-28','night'),check_in:'23:00:00',check_out:'01:30:00'};
 const b=await app([overnight]);b.run('exportToExcel()');assert.equal(b.exports[0].wb['Support Team Attendance'][1][5].v,150/1440);
 const c=await app([{...record('2026-10-28','empty'),check_in:null,check_out:null,hours:'08:00'}]);c.run('exportToExcel()');assert.equal(c.exports[0].wb['Support Team Attendance'][1][5].v,0);assert.equal(c.exports[0].wb.Summary[1][10].v,0);
});
test('Excel groups by employee ID even when names are identical',async()=>{
 const a=await app([{...record('2026-10-28','first'),check_in:'11:00:00'}, {...record('2026-10-28','second'),employee_id:829,check_out:'10:00:00'}]);
 a.run("employees.push({id:829,name:'Ahmed',lob:'Justice'});records=records.map(r=>({...r,Name:'Ahmed'}));exportToExcel()");
 const wb=a.exports[0].wb;assert.equal(wb.Summary[1][10].v,6/24);assert.equal(wb.Summary[2][10].v,1/24);assert.match(wb.Summary[2][10].f,/,A3,/);assert.equal(wb['Support Team Attendance'][1][7],795);assert.equal(wb['Support Team Attendance'][2][7],829);
});

test('Excel preserves every original visible column from A in both sheets alongside hours formulas',async()=>{
 const a=await app([record('2026-10-28','today','إذن ساعتين')]);a.run('exportToExcel()');
 const wb=a.exports[0].wb, detail=wb['Support Team Attendance'], summary=wb.Summary;
 assert.deepEqual(Array.from(detail[0].slice(0,7)),['Date','Day','Name','Check In','Check Out','Total Working Hours','Comments']);
 assert.equal(detail[1][0],'2026-10-28');assert.equal(detail[1][1],'Wednesday');assert.equal(detail[1][2],'Ahmed');assert.equal(detail[1][6],'إذن ساعتين');
 assert.equal(detail['!cols'].length,8);
 for(const col of detail['!cols'].slice(0,7)){assert(col.wch>0);assert.equal(col.hidden,false)}
 assert.equal(detail['!cols'][7].hidden,true);
 assert.equal(summary[0][0],'ID');assert.equal(summary[0][1],'Name');assert.equal(summary[0][2],'LOB');assert.equal(summary[0][10],'Actual Working Hours');assert.equal(summary[0].length,14);assert.equal(summary[1][0],795);
 assert.equal(summary['!cols'].length,14);
 for(const col of summary['!cols']){assert(col.wch>0);assert.equal(col.hidden,false)}
 assert.equal(detail[1][5].z,'[h]:mm');assert.match(detail[1][5].f,/MOD\(E2-D2,1\)/);assert.match(summary[1][10].f,/SUMIF/);
});

test('annual and casual leave insert null attendance times even when inputs retain values',async()=>{
 for(const type of ['Annual Leave','Casual Leave']) {
  const a=await app([]);enterAttendance(a);a.el('comments').value=type;a.el('comments').events.change();
  assert.equal(a.el('checkIn').disabled,true);assert.equal(a.el('checkOut').disabled,true);assert.equal(a.el('leaveTimeHint').hidden,false);
  await a.run('addRecord()');assert.equal(a.rows().length,1);
  const saved=a.rows()[0];assert.equal(saved.comments,type);assert.equal(saved.check_in,null);assert.equal(saved.check_out,null);assert.equal(saved.hours,'00:00');
  assert.equal(a.el('checkIn').disabled,true);assert.equal(a.el('checkOut').disabled,true);
  a.run('exportToExcel()');const detail=a.exports[0].wb['Support Team Attendance'];assert.equal(detail[1][3],'');assert.equal(detail[1][4],'');assert.equal(detail[1][5].v,0);assert.equal(a.exports[0].wb.Summary[1][10].v,0);
 }
});
test('changing existing attendance to annual or casual leave clears persisted times',async()=>{
 for(const type of ['Annual Leave','Casual Leave']) {
  const a=await app([record('2026-10-28','today')]);a.run("startEdit('today')");a.el('empSelect').value='795';a.el('comments').value=type;a.el('comments').events.change();await a.run('addRecord()');
  assert.equal(a.rows().length,1);assert.equal(a.rows()[0].id,'today');assert.equal(a.rows()[0].check_in,null);assert.equal(a.rows()[0].check_out,null);assert.equal(a.rows()[0].hours,'00:00');
 }
});
test('time fields follow leave selection, edit cancellation and busy state without changing other note types',async()=>{
 const a=await app([record('2026-10-28','leave','Annual Leave')]);
 a.el('comments').value='';a.run("startEdit('leave')");assert.equal(a.el('checkIn').disabled,true);assert.equal(a.el('checkOut').disabled,true);
 a.run('cancelEdit()');assert.equal(a.el('checkIn').disabled,false);assert.equal(a.el('checkOut').disabled,false);
 for(const type of ['Annual Leave','Casual Leave']) {
  a.el('comments').value=type;a.el('comments').events.change();assert.equal(a.el('checkIn').disabled,true);
 }
 for(const type of ['', 'Sick Leave','إذن ساعتين','Working Days in Weekends (Remotely)']) {
  a.el('comments').value=type;a.el('comments').events.change();assert.equal(a.el('checkIn').disabled,false);assert.equal(a.el('checkOut').disabled,false);assert.equal(a.el('leaveTimeHint').hidden,true);
 }
 a.run('setBusy(true)');assert.equal(a.el('checkIn').disabled,true);a.run('setBusy(false)');assert.equal(a.el('checkIn').disabled,false);
});
test('an annual leave record can be changed back to normal timed attendance',async()=>{
 const a=await app([{...record('2026-10-28','leave','Annual Leave'),check_in:null,check_out:null,hours:'00:00'}]);
 a.run("startEdit('leave')");a.el('comments').value='';a.el('comments').events.change();enterAttendance(a);a.el('checkIn').value='11:00';await a.run('addRecord()');
 assert.equal(a.rows()[0].check_in,'11:00');assert.equal(a.rows()[0].check_out,'17:00');assert.equal(a.rows()[0].hours,'06:00');
});

const activityRoster=()=>[
 {id:795,name:'Ahmed Mokhtar Eid',lob:'Development-Digital Justice',is_active:false},
 {id:1056,name:'Amira Ahmed Hashem Atia',lob:'Development-Digital Government',is_active:false},
 {id:1053,name:'Beshoy Atef Sabaa Farag',lob:'Development-Digital Government',is_active:false},
 {id:1044,name:'Mohamed Abass',lob:'Development-Digital Government',is_active:true},
 {id:1037,name:'Mohamed Mostafa Kamel',lob:'Development-Digital Government',is_active:true},
 {id:924,name:'Mostafa Magdy Hamouda',lob:'Development-Digital Justice',is_active:true},
];
const historicalRosterRows=()=>[795,1056,1053,1044].map(id=>({...record('2026-10-28',`employee-${id}`),employee_id:id}));
test('new attendance dropdown hides inactive employees and includes Mohamed Abass',async()=>{
 const a=await app(historicalRosterRows(),true,activityRoster());
 assert.deepEqual(a.el('empSelect').children.map(o=>o.value),['1044','1037','924']);
 assert.equal(a.el('empSelect').value,'1044');assert.match(a.el('empSelect').children[0].textContent,/Mohamed Abass/);
 assert.equal(a.run('employees.length'),6);
 const names=a.el('tbody').children.map(row=>row.children[2].textContent);
 for(const name of ['Ahmed Mokhtar Eid','Amira Ahmed Hashem Atia','Beshoy Atef Sabaa Farag','Mohamed Abass'])assert(names.includes(name));
});
test('historical inactive employees and their hours remain in both Excel sheets',async()=>{
 const a=await app(historicalRosterRows(),true,activityRoster());a.run('exportToExcel()');
 const wb=a.exports[0].wb,details=wb['Support Team Attendance'];assert.equal(details.length,5);
 for(const e of activityRoster().filter(e=>e.is_active===false)){
  const detail=details.find(r=>r[7]===e.id);assert(detail);assert.equal(detail[2],e.name);assert.equal(detail[5].v,8/24);
  const summary=wb.Summary.find(r=>r[0]===e.id);assert(summary);assert.equal(summary[1],e.name);assert.equal(summary[10].v,8/24);
 }
 assert.equal(wb.Summary.find(r=>r[0]===1037)[2],'Development-Digital Government');
 assert.equal(wb.Summary.find(r=>r[0]===924)[2],'Development-Digital Justice');
});
test('inactive historical records remain editable and cancel removes the temporary option',async()=>{
 const a=await app(historicalRosterRows(),true,activityRoster());
 for(const employeeId of [795,1056,1053]) {
  a.run(`startEdit('employee-${employeeId}')`);assert.equal(a.el('empSelect').value,String(employeeId));assert.equal(a.el('empSelect').disabled,true);
  const option=a.el('empSelect').children.find(o=>o.value===String(employeeId));assert(option);assert.match(option.textContent,/سجل سابق/);
  a.run('cancelEdit()');assert.deepEqual(a.el('empSelect').children.map(o=>o.value),['1044','1037','924']);assert.equal(a.el('empSelect').value,'1044');
 }
 a.run("startEdit('employee-795')");a.el('checkIn').value='11:00';await a.run('addRecord()');
 assert.equal(a.rows().length,4);assert.equal(a.rows().find(r=>r.id==='employee-795').hours,'06:00');
 assert.deepEqual(a.el('empSelect').children.map(o=>o.value),['1044','1037','924']);
});
test('inactive historical records remain deletable without deleting the employee',async()=>{
 const a=await app(historicalRosterRows(),true,activityRoster());await a.run("deleteRecord('employee-1053')");
 assert.equal(a.rows().length,3);assert(!a.rows().some(r=>r.employee_id===1053));assert.equal(a.run('employees.some(e=>e.id===1053)'),true);
 assert.equal(a.run("employees.find(e=>e.id===1053).name"),'Beshoy Atef Sabaa Farag');
});
test('inactive employee cannot be inserted by changing the dropdown value; active newcomer can',async()=>{
 const a=await app([],true,activityRoster());a.el('empSelect').value='795';a.el('attDate').value='2026-10-28';
 await a.run('addRecord()');assert.equal(a.rows().length,0);assert.match(a.el('status').textContent,/غير نشط/);
 a.el('empSelect').value='1044';a.el('checkIn').value='09:00';a.el('checkOut').value='17:00';await a.run('addRecord()');
 assert.equal(a.rows().length,1);assert.equal(a.rows()[0].employee_id,1044);assert.equal(a.el('tbody').children[0].children[2].textContent,'Mohamed Abass');
});
test('when no employees are active, old records still export and can be edited',async()=>{
 const roster=activityRoster().filter(e=>e.is_active===false);
 const a=await app(historicalRosterRows().filter(r=>r.employee_id!==1044),true,roster);
 assert.equal(a.el('empSelect').children.length,0);assert.equal(a.el('empSelect').value,'');assert.equal(a.el('tbody').children.length,3);
 a.run("startEdit('employee-1056')");assert.equal(a.el('empSelect').value,'1056');a.run('cancelEdit()');assert.equal(a.el('empSelect').children.length,0);
 a.run('exportToExcel()');assert.equal(a.exports[0].wb['Support Team Attendance'].length,4);
});
