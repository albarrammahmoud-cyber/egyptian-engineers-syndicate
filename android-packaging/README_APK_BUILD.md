# حزمة تحويل تطبيق المنصة (PWA) إلى تطبيق Android APK / Google Play

تطبيق الهاتف المحمول للمنصة جاهز تماماً كـ **Progressive Web App (PWA)** على الرابط:
`https://egyptian-engineers-syndicate-peach.vercel.app/app/?mode=mobile&pwa=1`

## الخيار 1: التغليف السريع عبر Google Bubblewrap (Trusted Web Activity — TWA)
هذا هو المسار الرسمي المعتمد من Google لتحويل PWA إلى ملف `.apk` و `.aab` لمتجر Google Play بدون إعادة كتابة الكود:

```bash
npm i -g @bubblewrap/cli
bubblewrap init --manifest https://egyptian-engineers-syndicate-peach.vercel.app/manifest.webmanifest
bubblewrap build
```
* يتم وضع بصمة `SHA256` الناتجة في الملف `public/.well-known/assetlinks.json` لإخفاء شريط المتصفح وتشغيل التطبيق بملء الشاشة كتطبيق أصلي 100%.

## الخيار 2: التغليف عبر Capacitor (`capacitor.config.ts`)
تم تجهيز ملف `capacitor.config.ts` في جذر المشروع مسبقاً بمعرّف الحزمة `eg.org.eea.beheira.syndicate`:

```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npm run build
npx cap add android
npx cap sync android
npx cap open android
```
ثم من **Android Studio** اختر: `Build > Build Bundle(s) / APK(s) > Build APK(s)`.
