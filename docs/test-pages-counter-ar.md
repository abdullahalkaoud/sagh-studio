# عدّاد صفحات تجربة «صفحتي» على sagh.co (SAG-120)

## وش يسوي
- `sagh.co/p/<slug>/`: صفحة المحل الثابتة. فيها `noindex` (ما تطلع في قوقل)، وكل فتحة لها تنحسب «زيارة».
- `sagh.co/go/<slug>/<زر>?to=<رابط>`: تنحسب الضغطة، وبعدين يروح الزائر للواتساب أو خرائط قوقل.
  - **يحوّل بس لـ** `wa.me` و`api.whatsapp.com/send` وخرائط قوقل. أي رابط ثاني يرجع 404، عشان ما يستغله أحد في التحويل لمواقع ثانية.
- العدّ أرقام مجمّعة لكل يوم وصفحة وزر. ما نحفظ IP ولا كوكيز ولا أي معرّف للزائر، ونتجاهل البوتات ومعاينات الروابط (مثل معاينة الواتساب).
- **لو ما فعّلت قاعدة البيانات:** التحويل يشتغل عادي، بس ما ينحسب شي.

## ليش D1 وليش مو Analytics Engine أو KV
- **D1** مجاني في خطة Workers المجانية: 100 ألف كتابة باليوم، والتجربة بعيدة عن هالرقم. وكل ضغطة تنضاف بدقة.
- **KV** ما يناسب العدّ: لو ضغط شخصين بنفس اللحظة تضيع وحدة، وحده المجاني ألف كتابة باليوم.
- **Analytics Engine** قراءته تحتاج مفتاح API (توكن)، وD1 تقراه بـ`wrangler` بحسابك أنت بدون مفاتيح.

## التفعيل (مرة وحدة، من جهازك)
في مجلد `C:\Users\alkao\Projects\sagh-studio`:

1. سجّل دخول wrangler (لو ما سويته قبل):
   ```
   npx.cmd wrangler login
   ```
2. سوّ قاعدة البيانات (مجانية):
   ```
   npx.cmd wrangler d1 create sagh-clicks
   ```
   انسخ قيمة `database_id` اللي تطلع.
3. افتح `wrangler.jsonc`:
   - احذف `// ` من بداية السطور السبعة تحت تعليق «Click counter».
   - حط الـ id مكان `PASTE-ID-HERE`.
4. سوّ الجدول:
   ```
   npx.cmd wrangler d1 migrations apply sagh-clicks --remote
   ```
5. الفرع جاهز: `feat/test-pages-counter`. ادمجه في `main` وارفعه، وCloudflare ينشر الموقع لحاله:
   ```
   git checkout main
   git merge --no-ff feat/test-pages-counter
   git push
   ```
   **انتبه:** الرفع على `main` ينشر sagh.co مباشرة. نفّذ الخطوات 2-4 قبله.

## إضافة صفحة محل
```
cd innovation\studies\link-page\test
python make_page.py pages\<slug>.json --site
```
- تطلع نسخة للمعاينة في `pages\<slug>\index.html`، وتشتغل من جهازك بدون نت.
- وتطلع نسخة الموقع في `src\p\<slug>\index.html`.
- بعد ما توافق على الصفحة: `git add src/p/<slug>`، وcommit، وpush. وبعدها تفتح على `sagh.co/p/<slug>/`.
- الأزرار اللي تنحسب: زر الواتساب الرئيسي (`main`)، والخريطة (`maps`)، وأي رابط واتساب أو خرائط في الروابط (`link-1`، `link-2`...). روابط انستقرام وغيرها تروح مباشرة وما تنحسب.

## قراءة الأرقام
```
node scripts/test-clicks.mjs        (آخر 14 يوم)
node scripts/test-clicks.mjs 30     (آخر 30 يوم)
```
يطلع لكل صفحة: الزيارات، والضغطات على كل زر، ونسبة الضغط من الزيارات. يقرأ بس، وما يعدل شي.

## التحقق بعد النشر
- افتح `https://sagh.co/p/<slug>/` واضغط زر الواتساب: لازم يفتح المحادثة.
- افتح `https://sagh.co/go/x/main?to=https://example.com`: لازم يطلع 404.
- شغّل `node scripts/test-clicks.mjs`: لازم تشوف زيارة وضغطة.

## الاختبارات
```
node --test test/
```
