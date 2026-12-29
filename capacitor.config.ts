// Capacitor Native Mobile Wrapper Configuration (Android APK / Google Play & iOS)
// لتوليد مشروع أندرويد أصلي فوق نفس المنصة:
// 1. npm install @capacitor/core @capacitor/cli @capacitor/android
// 2. npx cap add android && npx cap sync android && npx cap open android

const config = {
  appId: 'eg.org.eea.beheira.syndicate',
  appName: 'نقابة المهندسين بالبحيرة',
  webDir: 'dist',
  server: {
    url: 'https://egyptian-engineers-syndicate-peach.vercel.app/app/?mode=mobile&pwa=1',
    cleartext: false,
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#0B1F3A',
  },
};

export default config;
