# Collective Voice 2027 — Production Manual Analysis Patch

ปรับจากแพ็กเกจเดิม LD_Collective_Voice_2027 ให้ใช้เฉพาะ GitHub Pages + Firebase
โดยไม่เรียก AI API และไม่ต้องมี Apps Script
นี่คือ PATCH สำหรับอัปเดตเว็บเดิม ไม่ใช่ Firebase project ใหม่

## ติดตั้ง (ทำครั้งเดียว)
1. แตก ZIP
2. ไป GitHub repository เดิม อัปโหลด **app.js, store.js, analysis.js** ไปที่ root เดียวกับ index.html แล้ว Commit (app.js และ store.js แทนที่เดิม, analysis.js เป็นไฟล์ใหม่).
   - เก็บ index.html, style.css, config.js และ .nojekyll เดิมไว้
   - ไม่ต้องเปลี่ยน config.js / Firebase API key เดิม; store.js ใหม่ใช้ config.firebase เท่านั้นและไม่มีโหมดข้อมูลจำลอง
   - GitHub Pages ต้องใช้ HTTPS เพื่อใช้ Web Crypto API (สำหรับตรวจ snapshot / ทำรหัสแฮช).
3. Firebase Console > Firestore Database > Rules: วาง firestore.rules ของ Patch แล้ว Publish
   - Rules นี้อ้างอิง rules ของ Collective Voice รุ่นเดิมและเพิ่มสิทธิ์ Admin ให้เขียน analysis/current เท่านั้น
   - ถ้า Firebase project ใช้ rules ร่วมกับแอปอื่นหรือมี custom rules อย่าเขียนทับทันที ให้ merge เฉพาะฟังก์ชัน analysisShape/groupShape กับ match /sessions/{sid}/analysis/current ภายใต้กฎเดิม และห้ามเปิด write ให้คนทั่วไป
   - คง admins/{uid} enabled=true, Auth Google/Anonymous, sessions และ responses เดิม; ไม่ต้องสร้างฐานข้อมูลหรือ Collection ใหม่
4. รอ GitHub Pages deploy แล้ว Ctrl+F5. เปิด URL เดิมพร้อม ?view=admin (เช่น https://YOUR_USERNAME.github.io/YOUR_REPO/?view=admin).
5. หากเคยติดตั้ง trigger จากรุ่นเก่า ให้หยุด/ลบ processQueue ใน Apps Script ก่อนใช้งาน Patch เพราะสิทธิ์ IAM ของ worker เก่าสามารถเขียนทับ analysis/current ได้; ถ้ายังไม่เคยติดตั้ง ให้ข้ามขั้นตอนนี้เลย.

## ใช้งาน
1. Admin → Sessions: สร้างกิจกรรม/เลือกกิจกรรมเดิม และส่ง QR ให้ผู้ตอบ
2. Admin → Analysis Center → Download for Analysis (.json)
3. ตรวจว่าข้อความไม่มีข้อมูลลับหรือข้อมูลส่วนบุคคล และได้รับอนุญาตให้ส่งให้ ChatGPT
4. ส่งไฟล์ CV_Raw_<sessionId>.json เข้าแชทกับเจน พร้อมข้อความ:
   "เจน ช่วยจัดกลุ่ม Start Stop Continue ของ L&D Project ตาม instructions ในไฟล์นี้ แล้วส่งผลกลับเป็นไฟล์ JSON ตาม resultShape ให้ดาวน์โหลดเพื่อนำเข้า Collective Voice"
5. รับไฟล์ผลวิเคราะห์ JSON กลับมา เลือกไฟล์ใน Import Analysis Results; ระบบตรวจ session/snapshot/IDs และแสดง Preview
6. ตรวจ Top 5, Unclassified, Key Insights และ Suggested L&D Projects แล้วกด Publish Analysis
7. เปิด Live display — จำนวนคนตอบขึ้นทันทีจาก Firestore, Top 5 ขึ้นเมื่อ Publish สำเร็จ; ผู้ฉายต้องเป็น Admin
8. หากยังมีคนตอบใหม่ ให้ดาวน์โหลดชุดใหม่มาวิเคราะห์แล้ว Publish ซ้ำ; ระบบยอมให้เผยแพร่ผลชุดเก่าที่ยังตรงกับข้อมูลต้นฉบับและแสดงจำนวนคนที่รอวิเคราะห์ แต่ป้องกันการใช้ผลที่จำนวนคนต่ำกว่าผล manual ล่าสุด
9. Raw responses > Export Excel มี Responses / Themes / Unclassified / Key Insights / Suggested Projects. รหัสอ้างอิงใน Excel เป็นรหัสแฮชเดียวกับไฟล์ JSON.

## File contract
ไฟล์ export มี format, sessionId, sessionTitle, snapshotId, responseIds, respondentCount, exportedAt, instructions, resultShape, responses
ทุก response มี id แบบแฮช (ไม่ใช่ UID จริง) และ start/stop/continue
ผล AI ต้องใช้ format "collective-voice-analysis-v1" และคัดลอก sessionId, snapshotId, responseIds จาก export แบบครบถ้วน
groups แยก start/stop/continue โดยแต่ละกลุ่มมี themes: [{label, ids:[...]}] และ unclassified: [id,...]
ต้องจัดทุก response ที่มีข้อความในแต่ละหมวดลงหนึ่งหรือหลาย theme หรือ unclassified (ห้ามว่าง/ซ้ำใน theme เดียว/ซ้ำกับ unclassified)
ระบบคำนวณ count และ sort เอง ไม่เชื่อ count จาก JSON. คนหนึ่งอยู่หลาย theme ได้. เปอร์เซ็นต์ใช้ผู้ตอบใน snapshot เป็นตัวหาร รวมอาจเกิน 100%.
keyInsights/suggestedProjects เป็น array ของข้อความอย่างละไม่เกิน 5 (optional).
รองรับ 1,000 คนต่อชุด, 120 themes ต่อหมวด, result payload 500KB และไฟล์ upload 2MB. ไม่จำเป็นต้องมี 5 themes หากคำตอบไม่สนับสนุน.
ผลวิเคราะห์เก่ารูปแบบ backend เดิมจะไม่แสดงจน Publish ผลตาม format ใหม่ (raw responses ยังอยู่).
การ Publish เขียน analysis/current ใหม่แทนผลเก่า; หากต้องเก็บประวัติ ให้เก็บไฟล์ JSON และ Excel แต่ละรอบก่อน Publish.

## Security/Privacy
- ผู้ตอบไม่สามารถอ่านผล/คำตอบผู้อื่น. Admin ต้องอยู่ใน whitelist เดิม.
- การ validate เชิงรายละเอียดทำใน client; Firestore Rules ตรวจสิทธิ์และโครงสร้างระดับเอกสาร แต่ไม่พิสูจน์ semantic accuracy ของ AI หรือป้องกัน admin ที่ได้รับสิทธิ์จงใจแก้ข้อมูลผ่าน client API. ให้ถือ Admin เป็น trusted operator.
- รหัสแฮชแบบ deterministic ต่อ session ช่วยไม่ต้องส่ง UID, email, เวลา submit แต่ข้อความอาจมีข้อมูลระบุตัวบุคคลหรือข้อมูลลับ จึงไม่ได้รับประกัน anonymous. ตรวจและขอสิทธิ์ใช้ ChatGPT ตามข้อกำหนดองค์กรก่อนส่งข้อมูล.
- ไม่ใช้ Gemini API (ไม่มีค่า Gemini API) แต่ยังมี Firebase quotas, ChatGPT usage และ internet/CDN requirements เดิม.

## ทดสอบ
ผ่าน unit tests การตรวจ snapshot, session, IDs, นับคนไม่ซ้ำ, หลายธีม, ข้อมูลใหม่, ผลที่ไม่ครบ/ผิดชุด และ JavaScript syntax.
ต้องทดสอบ Firebase จริงก่อนเปิด Workshop: 2 คนตอบ, download JSON, import ผล, preview, publish, เปิด live, และตรวจว่า anonymous ไม่สามารถ write analysis/current / list responses ได้.
ไม่มีการ deploy ไปยัง GitHub หรือแก้ Firebase account ให้โดยอัตโนมัติ.
