'use strict';
(() => {
 const SID='ld-project-2027', TITLE='L&D Project 2027', CATS=['start','stop','continue'];
 const $=id=>document.getElementById(id), status=(msg,err=false)=>{const el=$('status');el.textContent=msg;el.style.color=err?'#b42318':''};
 let configPromise, identity=null, authPromise, rows=[], preview=null, busy=false;
 const timeout=(p,ms,label)=>new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error(label)),ms);p.then(x=>{clearTimeout(t);resolve(x)},e=>{clearTimeout(t);reject(e)})});
 function cfg(){
   if(!configPromise)configPromise=timeout(import('./config.js').then(m=>{
    const c=m.config?.firebase||m.firebaseConfig||m.default?.firebase;
    if(!c?.apiKey||!c.projectId||/YOUR_/.test(c.apiKey+c.projectId))throw Error('กรุณาตรวจ Firebase Configuration ใน config.js');
    return c;
   }),6000,'ไม่สามารถโหลด config.js ได้').catch(e=>{configPromise=null;throw e});
   return configPromise;
 }
 async function request(url,options={}){
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
   try{
    const r=await fetch(url,{...options,signal:controller.signal,cache:'no-store'});
    const v=await r.json().catch(()=>({}));
    if(!r.ok){const e=Error(v.error?.message||'HTTP '+r.status);e.code=r.status;e.providerCode=v.error?.status;throw e}return v;
   }catch(e){if(e.name==='AbortError')throw Error('Firebase ตอบช้าเกิน 10 วินาที กรุณาลองใหม่');throw e}finally{clearTimeout(timer)}
 }
 const json=(v)=>({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(v)});
 const storageKey=c=>'cv-quick-auth:'+c.projectId;
 function read(c){try{return JSON.parse(localStorage.getItem(storageKey(c))||'null')}catch{return null}}
 function save(c,i){identity=i;try{localStorage.setItem(storageKey(c),JSON.stringify(i))}catch{}return i}
 async function auth(){
  if(identity&&identity.expires>Date.now()+60000)return identity;
  if(authPromise)return authPromise;
  authPromise=(async()=>{
   const c=await cfg(), cache=identity||read(c), key=encodeURIComponent(c.apiKey);
   if(cache?.token&&cache.expires>Date.now()+60000){identity=cache;return cache}
   if(cache?.refresh){
    // Do not create a fresh UID on network failure; this preserves repeat-submission protection.
    try{
     const v=await request('https://securetoken.googleapis.com/v1/token?key='+key,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'refresh_token',refresh_token:cache.refresh})});
     return save(c,{uid:v.user_id,token:v.id_token,refresh:v.refresh_token,expires:Date.now()+Number(v.expires_in)*1000})
    }catch(e){if(!/INVALID_REFRESH_TOKEN|USER_NOT_FOUND|TOKEN_EXPIRED|USER_DISABLED/.test(e.message))throw e}
   }
   const v=await request('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key='+key,json({returnSecureToken:true}));
   return save(c,{uid:v.localId,token:v.idToken,refresh:v.refreshToken,expires:Date.now()+Number(v.expiresIn)*1000});
  })().finally(()=>{authPromise=null});
  return authPromise;
 }
 async function api(path,options={}){
   const c=await cfg(),a=await auth();
   return request('https://firestore.googleapis.com/v1/projects/'+encodeURIComponent(c.projectId)+'/databases/(default)/documents'+path,{...options,headers:{...options.headers,Authorization:'Bearer '+a.token}});
 }
 async function optional(path){try{return await api(path)}catch(e){if(e.code===404)return null;throw e}}
 function encode(v){if(typeof v==='string')return {stringValue:v};if(typeof v==='boolean')return {booleanValue:v};if(typeof v==='number'&&Number.isInteger(v))return {integerValue:String(v)};if(Array.isArray(v))return {arrayValue:{values:v.map(encode)}};if(v&&typeof v==='object')return {mapValue:{fields:fields(v)}};throw Error('Unsupported value')}
 function fields(obj){return Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,encode(v)]))}
 function decode(v){if('stringValue'in v)return v.stringValue;if('booleanValue'in v)return v.booleanValue;if('integerValue'in v)return Number(v.integerValue);if('timestampValue'in v)return v.timestampValue;if('arrayValue'in v)return (v.arrayValue.values||[]).map(decode);if('mapValue'in v)return Object.fromEntries(Object.entries(v.mapValue.fields||{}).map(([k,x])=>[k,decode(x)]));return null}
 function row(d){return {...Object.fromEntries(Object.entries(d.fields||{}).map(([k,v])=>[k,decode(v)])),id:d.name.split('/').pop()}}
 const path='/sessions/'+SID;
 async function write(path,value,timestamp,precondition){
  const c=await cfg();const update={name:'projects/'+c.projectId+'/databases/(default)/documents'+path,fields:fields(value)};
  const w={update,updateTransforms:[{fieldPath:timestamp,setToServerValue:'REQUEST_TIME'}]};
  if(precondition)w.currentDocument=precondition;
  return api(':commit',json({writes:[w]}));
 }
 async function ensureSession(){
  let s=await optional(path);
  if(!s){try{await write(path,{title:TITLE,open:true},'createdAt',{exists:false})}catch(e){s=await optional(path);if(!s)throw e}if(!s)s=await optional(path)}
  if(s?.fields?.open?.booleanValue===false)throw Error('กิจกรรมนี้ปิดรับคำตอบแล้ว');
 }
 async function submit(v){
  const a=await auth(), own=path+'/responses/'+encodeURIComponent(a.uid);
  if(await optional(own))return;
  await ensureSession();
  try{await write(own,v,'createdAt',{exists:false})}catch(e){if(!(await optional(own)))throw e}
 }
 async function getRows(){
  let out=[],page='';
  do{const p=await api(path+'/responses?pageSize=200'+(page?'&pageToken='+encodeURIComponent(page):''));out.push(...(p.documents||[]).map(row));page=p.nextPageToken||''}while(page);
  return out.sort((a,b)=>String(a.createdAt||'').localeCompare(String(b.createdAt||''))||a.id.localeCompare(b.id))
 }
 function failure(e){const m=e.message||String(e);if(/OPERATION_NOT_ALLOWED|ADMIN_ONLY_OPERATION/.test(m))return 'Firebase ยังไม่ได้เปิด Anonymous Authentication';if(e.code===403||/PERMISSION_DENIED/.test(m))return 'Firebase ปฏิเสธสิทธิ์: ตรวจสอบ Firestore Rules ของกิจกรรม ld-project-2027';return m}
 function download(content,name,type){const u=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
 function table(){for(const c of CATS)$(c+'Count').textContent=rows.filter(r=>String(r[c]||'').trim()).length;$('participants').textContent=rows.length;
  const tbody=$('rows');tbody.replaceChildren();if(!rows.length){const tr=tbody.insertRow();const td=tr.insertCell();td.colSpan=4;td.textContent='ยังไม่มีคำตอบ'}
  rows.forEach((r,i)=>{const tr=tbody.insertRow();[i+1,...CATS.map(c=>r[c]||'—')].forEach(v=>{tr.insertCell().textContent=v})});
  $('csv').disabled=$('json').disabled=!rows.length;
 }
 const analysis=()=>timeout(import('./analysis.js'),6000,'ไม่สามารถโหลดโมดูล Export ได้');
 function showResults(el,r){
  el.replaceChildren();
  if(!r){el.textContent='ยังไม่มีผลวิเคราะห์';return}
  const count=document.createElement('p');count.textContent='Analyzed '+r.processedCount+' respondents';el.append(count);
  const grid=document.createElement('div');grid.className='themes';el.append(grid);
  for(const c of CATS){const section=document.createElement('section');section.className='panel theme-card '+c;const h=document.createElement('h2');h.textContent=c.toUpperCase();section.append(h);const list=document.createElement('ol');section.append(list);for(const t of (r.groups?.[c]?.themes||[]).slice(0,5)){const li=document.createElement('li');li.textContent=t.label+' — '+t.count+' คน';list.append(li)}grid.append(section)}
 }
 async function refresh(){
  if(busy)return;busy=true;$('refresh').disabled=true;status('กำลังดึงข้อมูลจาก Firebase…');
  try{rows=await getRows();table();status('อัปเดตล่าสุด · '+new Date().toLocaleTimeString('th-TH'));
   try{const d=await optional(path+'/analysis/current');showResults($('results'),d?row(d):null)}catch(e){$('results').textContent='ยังอ่านผลวิเคราะห์ไม่ได้: '+failure(e)}
  }catch(e){status(failure(e),true)}finally{busy=false;$('refresh').disabled=false}
 }
 const csvCell=v=>{let s=String(v??'');if(/^[\s]*[=+\-@\t\r\n]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
 if(document.body.dataset.page==='survey'){
   const form=$('surveyForm');form.addEventListener('submit',async e=>{
    e.preventDefault();const v=Object.fromEntries(CATS.map(c=>[c,form.elements[c].value.trim()]));if(!Object.values(v).some(Boolean)){status('กรุณาตอบอย่างน้อย 1 ช่อง',true);return}
    $('submit').disabled=true;status('กำลังบันทึกคำตอบ…');
    try{await submit(v);form.hidden=true;$('thanks').hidden=false}catch(e){status(failure(e),true);$('submit').disabled=false}
   });
 }else{
   $('refresh').onclick=refresh;
   $('csv').onclick=()=>{const lines=[['No','START','STOP','CONTINUE'],...rows.map((r,i)=>[i+1,...CATS.map(c=>r[c]||'')])];download('\ufeff'+lines.map(r=>r.map(csvCell).join(',')).join('\r\n'),'LD2027_responses.csv','text/csv;charset=utf-8')};
   $('json').onclick=async()=>{try{const m=await analysis();const file=await m.exportForAnalysis(SID,TITLE,rows);download(JSON.stringify(file,null,2),'CV_Raw_'+SID+'.json','application/json')}catch(e){status(failure(e),true)}};
   $('analysisFile').onchange=async()=>{preview=null;$('publish').disabled=true;$('preview').replaceChildren();const p=$('previewStatus');const file=$('analysisFile').files[0];if(!file)return;try{if(file.size>2000000)throw Error('ไฟล์ใหญ่เกิน 2 MB');const m=await analysis();preview=await m.validateImport(JSON.parse(await file.text()),SID,rows);showResults($('preview'),preview);p.textContent='ตรวจสอบสำเร็จ กรุณาตรวจ Preview ก่อนเผยแพร่';$('publish').disabled=false}catch(e){p.textContent=failure(e)}};
   $('publish').onclick=async()=>{if(!preview||!confirm('เผยแพร่ผลวิเคราะห์?'))return;$('publish').disabled=true;try{const m=await analysis(),clean=await m.validateImport(preview,SID,await getRows()),old=await optional(path+'/analysis/current');if(old&&row(old).processedCount>clean.processedCount)throw Error('มีผลชุดใหม่กว่าแล้ว');const a=await auth();await write(path+'/analysis/current',{...clean,publishedBy:a.uid},'updatedAt',old?{updateTime:old.updateTime}:{exists:false});preview=null;$('previewStatus').textContent='เผยแพร่ผลแล้ว';$('preview').replaceChildren();await refresh()}catch(e){$('previewStatus').textContent=failure(e);$('publish').disabled=false}};
   if(new URLSearchParams(location.search).get('view')==='live'){document.body.classList.add('live-only');for(const e of document.querySelectorAll('main > :not(#published)'))e.hidden=true;setInterval(refresh,20000)}
   refresh();
 }
})();
