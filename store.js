import {config} from './config.js';
import {activity} from './activity.js';
import {FORMAT,validateImport} from './analysis.js';
export {cats} from './analysis.js';
export async function createStore(){
 const [A,U,F]=await Promise.all([import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js')]);
 const app=A.initializeApp(config.firebase),auth=U.getAuth(app),db=F.getFirestore(app);
 await auth.authStateReady();
 if(!auth.currentUser)await U.signInAnonymously(auth); // Invisible, no login form.
 const sid=activity.id;
 const assertSid=s=>{if(s!==sid)throw Error('Activity not found')};
 const session=F.doc(db,'sessions',sid),result=F.doc(db,'sessions',sid,'analysis','current'),responses=F.collection(db,'sessions',sid,'responses');
 const ownRef=()=>F.doc(responses,auth.currentUser.uid);
 const data=d=>d.exists()?{...d.data(),id:d.id}:null;
 // Initialize exactly once. Never reset an existing activity, title, state or responses.
 await F.runTransaction(db,async tx=>{const d=await tx.get(session);if(!d.exists())tx.set(session,{title:activity.title,open:true,createdAt:F.serverTimestamp()})});
 return {
 get:async s=>{assertSid(s);return data(await F.getDoc(session))},
 own:async s=>{assertSid(s);return (await F.getDoc(ownRef())).exists()},
 submit:async(s,v)=>{assertSid(s);await F.setDoc(ownRef(),{...v,createdAt:F.serverTimestamp()})},
 update:async(s,v)=>{assertSid(s);await F.updateDoc(session,v)},
 publish:async(s,input)=>{
  assertSid(s);
  const rows=(await F.getDocsFromServer(responses)).docs.map(data);
  const clean=await validateImport(input,s,rows);
  await F.runTransaction(db,async tx=>{
   const previous=await tx.get(result);
   if(previous.exists()&&previous.data().format===FORMAT&&previous.data().processedCount>clean.processedCount)throw Error('มีผลวิเคราะห์ชุดใหม่กว่าแล้ว กรุณาดาวน์โหลดข้อมูลล่าสุด');
   tx.set(result,{...clean,updatedAt:F.serverTimestamp(),publishedBy:auth.currentUser.uid});
  });
  return clean;
 },
 watch:(s,cb,err)=>{
  assertSid(s);
  let v={id:s,rows:[],result:null},ready=new Set();
  let emit=(key,val)=>{v[key]=val;ready.add(key);if(ready.size===3)cb({...v,...v.session})};
  let off=[F.onSnapshot(session,x=>{if(!x.exists()){err(Error('Activity not found'));return}emit('session',data(x))},err),F.onSnapshot(result,x=>{let r=x.data();emit('result',r?.format===FORMAT?r:null)},err),F.onSnapshot(responses,x=>emit('rows',x.docs.map(data)),err)];
  return()=>off.forEach(f=>f());
 }
 };
}
