# L&D Collective Voice 2027 — Single Activity
Full Production Package: GitHub Pages + Firebase, ไม่มีหน้าล็อกอินหรือระบบสร้าง Session

## ติดตั้งแบบเร็ว
1. แตก ZIP แล้ววางทับไฟล์ใน GitHub Repository เดิมที่ root: index.html, admin.html, app.js, store.js, analysis.js, activity.js, style.css และ .nojekyll
2. **ถ้าตั้ง Firebase แล้ว ให้เก็บ config.js เดิมของคุณไว้ ห้ามวางทับด้วย template ใน ZIP**. หากเริ่ม repository ใหม่ ให้แก้ config.js ใส่ Firebase web config ของ Project จริง.
3. Firebase Console > Firestore Database > Rules → วาง firestore.rules แล้ว Publish (ถ้าใช้ project ร่วมกับแอปอื่น ให้รวม rules อย่างระมัดระวัง).
4. Firebase Authentication ต้องเปิด Anonymous sign-in ไว้; ไม่มี Google login ที่ต้องทำสำหรับกิจกรรมนี้
5. รอ GitHub deploy แล้ว Ctrl+F5. เปิด admin.html หรือ index.html ครั้งแรก ระบบสร้างกิจกรรมเองโดยไม่ต้องกดสร้าง.

## ลิงก์ (แทน YOUR_USERNAME และ YOUR_REPO ด้วยของจริง)
- ผู้ตอบ: https://YOUR_USERNAME.github.io/YOUR_REPO/index.html (หรือ root ของ Pages)
- ผู้จัดกิจกรรม: https://YOUR_USERNAME.github.io/YOUR_REPO/admin.html
- Full screen: กด Live display ในหน้า Admin (admin.html?view=live)

ส่งลิงก์ผู้ตอบเพียงลิงก์เดียว; QR อยู่ใน Admin > Survey Link.
กิจกรรมเดียวใช้ sessions/ld-project-2027; เก็บใน collection เดิม. ระบบไม่โอน/ลบคำตอบจาก Session ID อื่น. ถ้าเคยสร้าง session ชื่ออื่นแล้ว ข้อมูลเดิมยังอยู่ แต่จะไม่แสดงในกิจกรรมใหม่. หากต้องการใช้ ID เดิมแทน ให้เปลี่ยน id ใน activity.js และ openActivity(sid) ใน firestore.rules ให้ตรงกันก่อนเริ่มงาน.
ถ้ามี worker Apps Script เดิมติดตั้งไว้ ให้หยุด trigger ก่อน (ถ้าไม่เคยติดตั้ง ข้ามได้).

## ประมวลผล
1. เปิด admin.html > Download JSON
2. ส่งไฟล์ CV_Raw_ld-project-2027.json ให้เจนและขอ "ประมวล Start Stop Continue ตาม instructions และส่งผล JSON ที่ import ได้"
3. Admin > Import Analysis > เลือกไฟล์ JSON > ตรวจ Preview > Publish Analysis
4. Live display จะแสดง Top 5 ล่าสุดจากผลที่ Publish; จำนวนผู้ตอบอัปเดตตาม Firestore. หากมีผู้ตอบใหม่ ให้ Download และวิเคราะห์รอบใหม่.
5. Raw responses → Export Excel เพื่อดู Raw / Themes / Unclassified / Insights / Projects

## สิทธิ์ Open Access (ตามที่เลือก)
- **ใครก็ตามที่เข้าถึง Firebase project ของเว็บนี้และมี Anonymous Auth สามารถอ่านคำตอบของกิจกรรม ld-project-2027, ดาวน์โหลด, เปิด/ปิดรับคำตอบ และอัปโหลดผลทับได้โดยไม่ต้อง Login.** URL ไม่ใช่รหัสผ่าน; ไม่สามารถป้องกันการเข้าถึงโดยคนนอกได้. Firestore Rules จำกัดการเปิดแบบนี้เฉพาะ session ID ดังกล่าว; ไม่เปิด raw ของ session อื่นแบบ public.
- Firebase Anonymous Auth ทำงานเงียบ ๆ ในเบื้องหลัง ใช้ UID ต่อ browser profile; 1 UID ส่งได้ครั้งเดียวต่อกิจกรรม. ไม่รับประกันหนึ่งคนหนึ่งเสียง: ล้าง browser data หรือเปลี่ยนอุปกรณ์อาจส่งซ้ำได้.
- ไม่มีปุ่มลบ/แก้คำตอบเดิม; client สามารถเผยแพร่ผลวิเคราะห์ซ้ำและเปิดปิดกิจกรรมได้. การตรวจความถูกต้อง JSON ฝั่ง client ไม่สามารถกันผู้จงใจ bypass เว็บได้.
- **ใช้เฉพาะกิจกรรมที่ไม่มีข้อมูลลับหรือข้อมูลส่วนบุคคลเท่านั้น** แจ้งผู้ตอบก่อนส่งคำตอบ. ข้อความเปิดให้ผู้อื่นอ่าน/download ได้. ไม่ใช้เก็บ feedback ที่จำเป็นต้องรักษาความลับ.
- เมื่อจบกิจกรรม ควรให้ผู้ดูแล Firestore เปลี่ยน rules กลับเป็น Admin-only เพื่อหยุดการเข้าถึง/แก้ไขจากคนนอก; ปิดรับคำตอบอย่างเดียวไม่ทำให้ผลหรือคำตอบเป็นส่วนตัว.
- ไม่ต้องเปิด Gemini API หรือใช้ Apps Script; ยังมี Firebase/ChatGPT usage quotas.
- JSON export ใช้ hash แทน Firebase UID ไม่ใส่ email หรือ timestamp แต่ข้อความอาจมีข้อมูลระบุตัวบุคคล ให้ตรวจข้อมูลก่อนส่ง ChatGPT และปฏิบัติตาม policy ขององค์กร
- จำกัดผลวิเคราะห์ 1,000 ผู้ตอบต่อชุด, 120 themes ต่อหมวด, JSON result payload 500KB. ไม่ต้องครบ 5 themes หากไม่มีข้อมูลสนับสนุน. ผู้ตอบหนึ่งคนอยู่หลาย theme ได้.
- ทดสอบ unit logic / syntax แล้ว; ยังไม่ได้เชื่อม Firebase project ของผู้ใช้จริง. ก่อน Workshop ให้ทดลองตอบสอง browser profiles, download/import/publish และทดสอบกด Close survey.
