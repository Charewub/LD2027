# Collective Voice — L&D Project 2027
## เริ่มทดลอง (ไม่ต้องมี Firebase)
1. แตก ZIP แล้วเปิด terminal ในโฟลเดอร์ที่มี index.html
2. รัน `python -m http.server 8000` แล้วเปิด http://localhost:8000/
3. หน้า Admin: http://localhost:8000/?view=admin&s=demo2027
4. จอ Presentation: http://localhost:8000/?view=live&s=demo2027

Demo ใช้ localStorage ใน browser เดียวกันและข้อมูลตัวอย่าง 8 คน เปิดได้หลายแท็บใน origin เดียวกัน แต่ไม่ sync ข้ามอุปกรณ์ ไม่เรียก Gemini และไม่ใช่ AI จริง (ตัวอย่างใช้ keyword). ใช้ Analyze Now เพื่อทดสอบผล. ใน Demo mode Auto settings เป็นเพียง UI. ล้าง site data เพื่อเริ่ม Demo ใหม่. ต้องใช้ HTTP(S) ไม่เปิด index.html ด้วย file://. QR และ XLSX ต้องเข้าถึง CDN; Kanit fallback เป็น system font.

## 1. Firebase
- สร้าง **Firebase project ใหม่** สำหรับกิจกรรมนี้ (อย่าใช้ project ระบบเดิม)
- Build > Firestore Database > Create database > Native mode / default database. เลือก region ตามนโยบายองค์กร. เริ่มด้วย production rules.
- Firestore > Rules วางไฟล์ `firestore.rules` ทั้งหมด แล้ว Publish.
- Authentication > Sign-in method เปิด Anonymous และ Google (กำหนด support email)
- Project settings > General > Your apps > Add web app. คัดลอก apiKey, authDomain, projectId, appId ไปใส่ใน `config.js`. Firebase web API key เป็น public client identifier ไม่ใช่ Gemini secret. จำกัด API key ให้ตรงกับ Firebase APIs ตามคู่มือ Firebase หากใช้งานจริง
- Authentication > Settings > Authorized domains เพิ่ม `YOUR_USERNAME.github.io` และ custom domain ที่ใช้. หากทดสอบ localhost ให้เพิ่ม localhost ตามจำเป็น.
- ตั้ง `demo: false` เมื่อพร้อมทดสอบจริง
- **Admin bootstrap:** ให้ admin เปิด URL ?view=admin แล้ว Sign in with Google ครั้งแรก (จะถูกปฏิเสธจนกว่าจะ whitelist). ใน Firebase Authentication > Users คัดลอก UID จากบัญชี Google นั้น. ใน Firestore Console สร้าง collection `admins` > Document ID = UID > field `enabled` type boolean = true. ให้ sign in อีกครั้ง. เพิ่ม admin คนอื่นแบบเดียวกัน. เปลี่ยน enabled เป็น false เพื่อ revoke. อย่าใช้ email เป็น ID. ห้ามเปิด write ของ admins ให้ client.

## 2. Apps Script — backend ไม่ต้อง Deploy เป็น Web App
แนวทางนี้ใช้ Firestore เป็นคิว: หน้า Admin เขียน requestId หรือ mode; Apps Script time trigger รับงานผ่าน OAuth. ไม่เปิด endpoint สาธารณะ ไม่มี CORS และไม่ส่ง Gemini API key ไป client.
1. ไป https://script.google.com/ สร้าง project ภายใต้บัญชีที่องค์กรอนุมัติ (แนะนำบัญชีเฉพาะระบบ)
2. ใน Google Cloud Console ของ **Firebase project** เปิด Cloud Firestore API แล้วให้บัญชีเจ้าของ trigger มี IAM role **Cloud Datastore User (roles/datastore.user)**. ใช้ least privilege และ project แยก. บัญชีนี้จะ bypass Firestore Rules ผ่าน IAM; อย่าให้บุคคลทั่วไปแก้ Script.
3. ใน Script project settings เปิด Show appsscript.json manifest. วาง `backend/appsscript.json` แทน manifest และวาง `backend/Code.gs` ใน Code.gs. หาก OAuth consent หรือ API ถูก block ให้ประสาน IT; บางองค์กรอาจต้องเชื่อม Apps Script กับ standard Google Cloud project ใน Project Settings และตั้ง consent screen/API ให้ครบ.
4. Project Settings > Script Properties เพิ่ม:
   - FIREBASE_PROJECT_ID = Firebase project ID
   - GEMINI_API_KEY = คีย์จาก Google AI Studio หรือโครงการที่องค์กรอนุมัติ
   - GEMINI_MODEL = ชื่อ model ID แบบไม่เติม models/ (เลือกโมเดล Flash/Flash-Lite ที่ API account รองรับ structured output เช่น gemini-3.1-flash-lite หากบัญชีมีรุ่นนี้; ตรวจสอบจาก https://ai.google.dev/gemini-api/docs/models)
5. กด Run ฟังก์ชัน `testConnection` แล้วอนุญาต scopes. ต้องเห็น Firestore connection OK ใน Execution log. หาก HTTP 403 ให้ตรวจ OAuth scopes, IAM, Firestore API, project ID และ account.
6. กด Run ฟังก์ชัน `installTrigger` ครั้งเดียว; ตรวจ Triggers ว่ามี processQueue แบบ every minute เพียงหนึ่งตัว. ไม่ต้อง deploy. Trigger ทำงานด้วย identity ของผู้ติดตั้ง. Manual จะเข้าคิวรอ trigger เช่นกัน ไม่ใช่ response ทันที.
7. เปิด Apps Script Executions ตรวจการทำงาน. หลังจบกิจกรรม/ไม่ใช้ระบบ ให้ Run `stopTrigger` เพื่อหยุด polling และลด Firestore reads. เริ่มใหม่ด้วย installTrigger. หากมีหลายคนติดตั้ง trigger แยกบัญชี ให้ลบ trigger ซ้ำในแต่ละ account.

## 3. GitHub Pages
- สร้าง repository ใหม่ แล้ว upload ไฟล์ **ด้านใน ZIP** ให้ index.html อยู่ที่ root (ไม่ใช่โฟลเดอร์ collective-voice ซ้อน)
- ควร upload เฉพาะ index.html, config.js, style.css, app.js, store.js และ .nojekyll สำหรับ public site. ไฟล์ backend/rules/guide/test เก็บใน private repo หรือ local เพื่อไม่เปิดเผย implementation โดยไม่จำเป็น (ไม่มี secret ใน package)
- Settings > Pages > Deploy from a branch > main > /(root) > Save
- เมื่อ Pages พร้อม เปิด https://YOUR_USERNAME.github.io/YOUR_REPO/?view=admin
- เข้า Sessions > New Session > กรอกชื่อ L&D Project 2027. ระบบสร้าง session ID สุ่มและ QR จาก URL จริง
- เปิด Survey จาก QR บนมือถือ, ส่งอย่างน้อย 1 จาก 3 กล่อง; ดู Participants ใน Admin. จากนั้น Analyze Now, รอรอบ trigger และเปิด Live display
- QR เป็นลิงก์สาธารณะและไม่ได้จำกัดเฉพาะพนักงานองค์กร. ใครมีลิงก์สามารถส่งคำตอบได้เมื่อกิจกรรมเปิด; ต้องใช้มาตรการ invite/SSO/App Check เพิ่มหากต้องจำกัดกลุ่มหรือป้องกัน spam.

## 4. การทำงานรายวัน
- Overview: จำนวนผู้ตอบ (เอกสาร), total responses (ช่องไม่ว่าง), pending (ผู้ตอบที่ยังไม่รวมในผลล่าสุด), Top 5 ต่อ category
- Sessions: create / switch / QR / open-close. ไม่ลบ session ผ่านหน้าเว็บเพื่อป้องกันข้อมูลสูญหาย.
- Raw responses: search / export .xlsx (Responses, Themes, Unclassified)
- AI Control: Manual / Auto ทุก 1 นาทีเมื่อมีคำตอบใหม่ / Auto แบบครบจำนวนคน; ตั้ง minNew และ maxRuns. Auto ทำงานเมื่อ session เปิดเท่านั้น. หลังปิดกด Analyze Now เพื่อ Final Analysis.
- Live display: Admin login เท่านั้น, เปิดแท็บใหม่แล้ว Full Screen; ไม่แสดง raw text. แสดง denominator ของคนที่วิเคราะห์แล้วต่างจากจำนวนตอบทั้งหมด; ผลค้างจากรอบสำเร็จล่าสุดหากรอบใหม่ล้มเหลว.
- AI สามารถจัดกลุ่มหลายประเด็นต่อคน; backend นับ distinct UID ต่อ theme และจัดอันดับเอง. AI ได้หมายเลขชั่วคราวแทน UID. หากข้อความไม่ได้ถูกจัดกลุ่ม จะอยู่ใน Unclassified; ตรวจสอบ Raw response โดยใช้ ID ใน Excel. Theme เป็นผลชั่วคราว ต้องมีคนตรวจทานก่อนสรุปแผน. เวอร์ชันนี้ยังไม่มี merge/split/rename ใน UI (ใช้ Excel ในขั้น review แทน).

## 5. Firestore schema
```
admins/{uid}                    enabled: boolean
sessions/{sid}                   title, open, createdAt
  responses/{firebaseUid}        start, stop, continue, createdAt
  settings/control              mode, minNew, maxRuns, requestId
  analysis/current              status, groups, processedCount, runs,
                                attemptedCount, handledRequest, updatedAt, error
```
- Participant อ่าน session เดียวโดย ID และคำตอบตนเองเท่านั้น; ห้าม list responses, update, delete หรืออ่านผลวิเคราะห์
- Admin ที่ได้รับ whitelist อ่านข้อมูลทั้งหมดและแก้ session/settings ได้ แต่เขียนผล AI ตรงจาก client ไม่ได้
- Firebase Anonymous Auth ทำให้ไม่ต้องกรอกชื่อ แต่ไม่รับประกัน one person one vote: 1 UID ต่อ session; ล้าง storage, incognito หรือเปลี่ยนอุปกรณ์อาจตอบซ้ำได้. Firebase และระบบ cloud ยังมี identifier/technical logs. ไม่ใช่ anonymity แบบสมบูรณ์
- Backend อ่านด้วย OAuth IAM ไม่ใช่ security rules. ไม่มี service account key หรือ Gemini key ใน client
- QR session ID ไม่ใช่รหัสผ่าน. Client validation จะ trim ข้อความ; rules จำกัดขนาด 600 chars ต่อช่องแต่ไม่ได้ reject whitespace-only ที่ส่งผ่าน API โดยตรง.
- อย่าใส่ชื่อบุคคล, ข้อมูลลูกค้า, เลขบัตรหรือข้อมูลลับลงในคำตอบ. ข้อความจะส่งไป Gemini เมื่อ analyze. ตรวจ DPA/retention/data residency และเงื่อนไขของ model/paid API กับองค์กรก่อนเปิดใช้งาน. กำหนดอายุข้อมูลและลบ subcollections ผ่าน Firebase Console/CLI โดยผู้รับผิดชอบตาม retention policy.
- Production: ทำ threat model เพิ่ม, เปิด App Check หลังตั้งค่าและทดสอบ, จำกัด usage/quotas, monitor abuse, permissions และ error. หากใช้ข้อมูลภายใน ควรใช้ Firebase/AI account ขององค์กรที่ approved.

## 6. Limit และต้นทุน
V1 ตั้ง limit 300 คน/session, 600 ตัวอักษร/ช่อง, ไม่เกิน 100 sessions/project สำหรับ worker polling และ 1 รอบ/session ต่อ trigger; default 20 attempts ต่อ session (ปรับ 1–100). AI เรียกแยก Start/Stop/Continue สูงสุด 3 ครั้งต่อรอบ; ส่งคำตอบทั้งหมดซ้ำเพื่อให้จัดกลุ่มใหม่และลด drift. ใช้ cost มากกว่า incremental. ถ้าข้อมูลเยอะหรือ API timeout ให้ลด session, model output/ปรับ backend; ห้ามลด limit แบบสุ่มโดยไม่ทดสอบ. Trigger อาจล่าช้ากว่า 1 นาทีและ Apps Script มี execution/URL Fetch quota. Failed attempt จะนับใน budget; auto ไม่ retry เมื่อ error และไม่มีคำตอบใหม่; manual สามารถ retry ได้. ถ้า timeout ค้าง running ให้ตรวจ execution และกด Analyze Now หลังแน่ใจว่า execution เดิมจบแล้ว.
ตัวอย่าง 20 รอบ = สูงสุด 60 Gemini requests. ค่า AI คำนวณจาก tokens input/output ตาม pricing ของโมเดลที่เลือก; ไม่รับประกันฟรี. Firestore polling/read/Apps Script และบริการอื่นมี quotas. ติดตั้ง API quota/billing budget alert และหยุด trigger หลังงาน; budget alert ไม่ใช่ hard cap. หากองค์กรห้าม external GenAI ห้ามเปิดจริง.
Pricing: https://ai.google.dev/gemini-api/docs/pricing
Firestore REST auth: https://firebase.google.com/docs/firestore/use-rest-api
Apps Script triggers: https://developers.google.com/apps-script/guides/triggers/installable
Firebase rules: https://firebase.google.com/docs/firestore/security/get-started
GitHub Pages: https://docs.github.com/en/pages

## 7. Acceptance testing ก่อนใช้จริง
1. ทดสอบด้วยบัญชี admin และ non-admin: admin เข้าได้, non-admin ถูกปฏิเสธ.
2. เปิด participant 2 browser profiles: ส่งคนละคำตอบ; ตรวจ Firestore + dashboard.
3. reload คนเดิม: เห็น Thank you; ปิด session: profile ใหม่ส่งไม่ได้.
4. ทดสอบ read รายการ responses ด้วย anonymous SDK: ต้อง permission-denied.
5. ทดสอบเขียน analysis/current หรือ admins ด้วย client: ต้อง permission-denied.
6. ใส่ 2 คำตอบคล้ายกันและ 1 คำตอบหลายประเด็น. กด Analyze Now; ตรวจ count และ ID ใน Excel ให้ตรง; ทดสอบข้อความภาษาไทย/อังกฤษ/คำสั่งหลอก AI.
7. เปิด auto, ส่งคำตอบใหม่ และรอ trigger; ปิด session และตรวจว่า auto หยุด.
8. เปิด live screen, เช็กจอ 16:9 และมือถือ. สแกน QR ด้วยโทรศัพท์.
9. ทดลอง API key ผิดใน sandbox; ควรแสดง error โดยเก็บผลสำเร็จล่าสุด.
10. ยืนยัน policy, quotas, ค่าใช้จ่าย และ accessibility ก่อน workshop จริง.

Package นี้เป็นโค้ดพร้อมตั้งค่า ไม่ได้ provision Firebase/GitHub/Gemini จริง. ทดสอบ local demo และ unit logic ได้โดยไม่ใช้ credentials; integration + rules emulator ต้องทดสอบกับ project ของผู้ใช้ก่อน production.
