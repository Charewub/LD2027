import {config} from './config.js';
import {FORMAT,validateImport} from './analysis.js';
export {cats} from './analysis.js';
export async function createStore(){
 const [A,U,F]=await Promise.all([import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js'),import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js')]);
 const app=A.initializeApp(config.firebase),auth=U.getAuth(app),db=F.getFirestore(app);
 await auth.authStateReady();
 const session=s=>F.doc(db,'sessions',s),result=s=>F.doc(db,'sessions',s,'analysis','current'),ownRef=s=>F.doc(F.collection(db,'sessions',s,'responses'),auth.currentUser.uid);
 const responseCollection=s=>F.collection(db,'sessions',s,'responses');
 const admin=async()=>{let u=auth.currentUser;if(!u||u.isAnonymous)return false;let d=await F.getDoc(F.doc(db,'admins',u.uid));return d.exists()&&d.data().enabled===true};
 const anon=async()=>{if(!auth.currentUser)await U.signInAnonymously(auth)};
 const data=d=>d.exists()?{...d.data(),id:d.id}:null;
 return {user:()=>auth.currentUser,auth:admin,
 login:async()=>{await U.signInWithPopup(auth,new U.GoogleAuthProvider());return admin()},logout:()=>U.signOut(auth),
 list:async()=> (await F.getDocs(F.collection(db,'sessions'))).docs.map(data).sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0)),
 get:async s=>{await anon();return data(await F.getDoc(session(s)))},
 own:async s=>{await anon();return (await F.getDoc(ownRef(s))).exists()},
 submit:async(s,v)=>{await anon();await F.setDoc(ownRef(s),{...v,createdAt:F.serverTimestamp()})},
 create:async title=>{let ref=F.doc(F.collection(db,'sessions'));await F.setDoc(ref,{title,open:true,createdAt:F.serverTimestamp()});return ref.id},
 update:(s,v)=>F.updateDoc(session(s),v),
 publish:async(s,input)=>{
  if(!await admin())throw Error('Admin access required');
  // Recheck against the server immediately before publishing rather than trusting the preview.
  const rows=(await F.getDocsFromServer(responseCollection(s))).docs.map(data);
  const clean=await validateImport(input,s,rows);
  await F.runTransaction(db,async tx=>{
   const previous=await tx.get(result(s));
   if(previous.exists()&&previous.data().format===FORMAT&&previous.data().processedCount>clean.processedCount)throw Error('มีผลวิเคราะห์ชุดใหม่กว่าแล้ว กรุณาดาวน์โหลดข้อมูลล่าสุด');
   tx.set(result(s),{...clean,updatedAt:F.serverTimestamp(),publishedBy:auth.currentUser.uid});
  });
  return clean;
 },
 watch:(s,cb,err)=>{
  let v={id:s,rows:[],result:null},ready=new Set();
  let emit=(key,val)=>{v[key]=val;ready.add(key);if(ready.size===3)cb({...v,...v.session})};
  let off=[F.onSnapshot(session(s),x=>{if(!x.exists()){err(Error('Session not found'));return}emit('session',data(x))},err),F.onSnapshot(result(s),x=>{let r=x.data();emit('result',r?.format===FORMAT?r:null)},err),F.onSnapshot(responseCollection(s),x=>emit('rows',x.docs.map(data)),err)];
  return()=>off.forEach(f=>f());
 }
 };
}
