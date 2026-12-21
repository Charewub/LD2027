import {config} from './config.js';
export const cats=['start','stop','continue'];
const id=()=>crypto.randomUUID().replaceAll('-','');
const demoKey='collective-voice-demo-v1';
const sample=[
 ['อยากเรียน AI และ Copilot','ลดการอบรมซ้ำ','Leadership Program'],
 ['อบรม AI ในงานจริง','ลดงานเอกสาร','Knowledge Sharing'],
 ['หลักสูตร Coaching สำหรับหัวหน้า','ลดการอบรมซ้ำทุกปี','Leadership Program'],
 ['เรียนออนไลน์ผ่านมือถือ','ลดการกรอกเอกสาร','On-the-job Learning'],
 ['พัฒนาทักษะ AI','ลดห้องเรียนที่นานเกินไป','แชร์ความรู้'],
 ['อยากมี career path','ลดการอบรมซ้ำ','Leadership Program'],
 ['Microlearning บนมือถือ','ลดงานเอกสาร','On-the-job Learning'],
 ['หลักสูตรหัวหน้างาน','ลด classroom','Knowledge Sharing']
];
export function demoAnalyze(rows){
 const rules={start:[['AI & Digital Skills',/ai|copilot|ดิจิทัล/i],['Leadership Development',/หัวหน้า|หัวหน้างาน|coaching/i],['Mobile Learning',/มือถือ|microlearning|ออนไลน์/i],['Career Development',/career|อาชีพ/i]],stop:[['Repetitive Training',/ซ้ำ/i],['Manual Administration',/เอกสาร/i],['Lengthy Classroom',/ห้องเรียน|classroom/i]],continue:[['Leadership Programs',/leadership|หัวหน้า/i],['Knowledge Sharing',/knowledge|แชร์ความรู้/i],['On-the-job Learning',/on-the-job|ปฏิบัติจริง/i]]};
 return Object.fromEntries(cats.map(c=>{let map=new Map(),unclassified=[];for(const r of rows){if(!r[c]?.trim())continue;let matched=rules[c].filter(([,re])=>re.test(r[c])).map(([label])=>label);if(!matched.length){unclassified.push(r.id);continue}for(const label of matched){if(!map.has(label))map.set(label,[]);map.get(label).push(r.id)}}return [c,{themes:[...map].map(([label,ids])=>({label,ids,count:ids.length})).sort((a,b)=>b.count-a.count||a.label.localeCompare(b.label)),unclassified}]}));
}
function readDemo(){let v=localStorage.getItem(demoKey);if(v)return JSON.parse(v);let rows=sample.map((r,i)=>({id:'sample'+i,start:r[0],stop:r[1],continue:r[2],createdAt:new Date().toISOString()}));let d={sessions:{demo2027:{id:'demo2027',title:'L&D Project 2027',open:true,createdAt:new Date().toISOString(),control:{mode:'manual',minNew:10,maxRuns:20,requestId:''},rows,result:{groups:demoAnalyze(rows),processedCount:rows.length,status:'done',runs:1,updatedAt:new Date().toISOString()}}}};localStorage.setItem(demoKey,JSON.stringify(d));return d}
const writeDemo=d=>{localStorage.setItem(demoKey,JSON.stringify(d));window.dispatchEvent(new Event('demo-change'))};
function demoStore(){let me=localStorage.getItem('cv-demo-uid')||id();localStorage.setItem('cv-demo-uid',me);return {demo:true,auth:async()=>true,login:async()=>true,logout:async()=>{},user:()=>({email:'Demo administrator'}),list:async()=>Object.values(readDemo().sessions).map(({rows,result,control,...s})=>s),
 get:async s=>readDemo().sessions[s]||null,own:async s=>!!readDemo().sessions[s]?.rows.some(r=>r.id===me),
 submit:async(s,data)=>{let d=readDemo(),x=d.sessions[s];if(!x?.open)throw Error('Session closed');if(x.rows.some(r=>r.id===me))throw Error('Already submitted');x.rows.push({id:me,...data,createdAt:new Date().toISOString()});writeDemo(d)},
 create:async title=>{let d=readDemo(),s=id();d.sessions[s]={id:s,title,open:true,createdAt:new Date().toISOString(),control:{mode:'manual',minNew:10,maxRuns:20,requestId:''},rows:[],result:null};writeDemo(d);return s},
 update:async(s,data)=>{let d=readDemo();Object.assign(d.sessions[s],data);writeDemo(d)},control:async(s,data)=>{let d=readDemo();Object.assign(d.sessions[s].control,data);writeDemo(d)},
 analyze:async s=>{let d=readDemo(),x=d.sessions[s];x.result={groups:demoAnalyze(x.rows),processedCount:x.rows.length,status:'done',runs:(x.result?.runs||0)+1,updatedAt:new Date().toISOString()};writeDemo(d)},
 watch:(s,cb,err)=>{let f=()=>{try{cb(readDemo().sessions[s])}catch(e){err(e)}};window.addEventListener('storage',f);window.addEventListener('demo-change',f);f();return()=>{window.removeEventListener('storage',f);window.removeEventListener('demo-change',f)}}}}
export async function createStore(){if(config.demo)return demoStore();
 const [A,U,F]=await Promise.all([import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js')]);
 const app=A.initializeApp(config.firebase),auth=U.getAuth(app),db=F.getFirestore(app);
 await auth.authStateReady();
 const session=s=>F.doc(db,'sessions',s),ctl=s=>F.doc(db,'sessions',s,'settings','control'),result=s=>F.doc(db,'sessions',s,'analysis','current'),responses=s=>F.collection(db,'sessions',s,'responses'),ownRef=s=>F.doc(responses(s),auth.currentUser.uid);
 const admin=async()=>{let u=auth.currentUser;if(!u||u.isAnonymous)return false;let d=await F.getDoc(F.doc(db,'admins',u.uid));return d.exists()&&d.data().enabled===true};
 const anon=async()=>{if(!auth.currentUser)await U.signInAnonymously(auth)};
 const data=d=>d.exists()?{id:d.id,...d.data()}:null;
 return {demo:false,user:()=>auth.currentUser,auth:admin,
 login:async()=>{await U.signInWithPopup(auth,new U.GoogleAuthProvider());return admin()},logout:()=>U.signOut(auth),
 list:async()=> (await F.getDocs(F.collection(db,'sessions'))).docs.map(data).sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0)),
 get:async s=>{await anon();return data(await F.getDoc(session(s)))},
 own:async s=>{await anon();return (await F.getDoc(ownRef(s))).exists()},
 submit:async(s,v)=>{await anon();await F.setDoc(ownRef(s),{...v,createdAt:F.serverTimestamp()})},
 create:async title=>{let ref=F.doc(F.collection(db,'sessions')),b=F.writeBatch(db);b.set(ref,{title,open:true,createdAt:F.serverTimestamp()});b.set(ctl(ref.id),{mode:'manual',minNew:10,maxRuns:20,requestId:''});await b.commit();return ref.id},
 update:(s,v)=>F.updateDoc(session(s),v),control:(s,v)=>F.setDoc(ctl(s),v,{merge:true}),
 analyze:s=>F.setDoc(ctl(s),{requestId:id()},{merge:true}),
 watch:(s,cb,err)=>{let v={id:s,rows:[],control:{},result:null},ready=new Set();let emit=(key,val)=>{v[key]=val;ready.add(key);if(ready.size===4)cb({...v,...v.session})};
 let off=[F.onSnapshot(session(s),x=>{if(!x.exists()){err(Error('Session not found'));return}emit('session',data(x))},err),F.onSnapshot(ctl(s),x=>emit('control',x.data()||{}),err),F.onSnapshot(result(s),x=>emit('result',x.data()||null),err),F.onSnapshot(responses(s),x=>emit('rows',x.docs.map(data)),err)];return()=>off.forEach(f=>f())}
 };
}
