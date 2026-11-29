import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  // Change appId to a reverse-domain name you own before publishing (it can't change after release).
  appId: 'app.rootinerary.notebook',
  appName: 'Rootinerary',
  webDir: 'dist',
  backgroundColor: '#EDF1EC',
  ios: {
    // Let the web layout handle the notch and home indicator via CSS safe-area insets.
    contentInset: 'never',
  },
};

export default config;
