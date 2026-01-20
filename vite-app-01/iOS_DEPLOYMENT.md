# iOS Deployment Guide

Your Museum Catalog app has been configured with Capacitor for iOS deployment!

## Quick Commands

```bash
# Build web assets and sync to iOS, then open Xcode
npm run ios

# Just sync web assets to iOS (use after code changes)
npx cap sync ios

# Open iOS project in Xcode
npx cap open ios
```

## Development Workflow

### Making Changes to the App

1. **Modify your React code** in `src/`
2. **Build and sync to iOS:**
   ```bash
   npm run build
   npx cap sync ios
   ```
3. **Reload in Xcode Simulator** (Cmd+R in simulator or use Xcode's debug tools)

### Testing on iOS Simulator

1. Open Xcode: `npx cap open ios`
2. Select a simulator (iPhone 15 Pro, etc.) from the top toolbar
3. Click the ▶️ Play button or press Cmd+R
4. The app will build and launch in the simulator

### Testing on Real iPhone

1. Connect your iPhone via USB
2. Open Xcode: `npx cap open ios`
3. Select your device from the device list (top toolbar)
4. Click ▶️ or press Cmd+R
5. Trust the developer certificate on your device (Settings > General > VPN & Device Management)

## Building for App Store

### 1. Update App Information

In Xcode, select "App" target and update:
- **Bundle Identifier**: `com.museumcatalog.app` (already set)
- **Version**: Increment before each release
- **Build**: Increment automatically
- **Display Name**: "Museum Catalog"
- **Team ID**: Your Apple Developer Team

### 2. Create App Store Connect Entry

1. Go to [App Store Connect](https://appstoreconnect.apple.com)
2. Create new app entry with:
   - Bundle ID: `com.museumcatalog.app`
   - Name: "Museum Catalog"
   - Primary Language: English
   - Category: Photography or Education

### 3. Build and Archive

```bash
# Build for production
npm run build

# In Xcode:
# 1. Select "Any iOS Device (arm64)" from device selector
# 2. Product > Archive
# 3. Distribute App > App Store Connect > Upload
```

### 4. Submit for Review

1. In App Store Connect, complete:
   - App Description
   - Keywords
   - Screenshots (iPhone sizes)
   - Privacy Policy URL
   - Category and Rating
   - Support URL

2. Submit for App Review
3. Apple reviews (typically 1-2 days)
4. Once approved, release to App Store!

## Important Notes

### Camera Permissions (Already Configured)

The app requests camera access. Ensure your App Store listing explains why.

### Data Storage

- All data is stored locally in **localStorage** (built into browser)
- Your Python HEIC server is for local testing only - you may need alternative for production
- Consider adding cloud sync (Firebase, Supabase, etc.) for multiple device sync

### Network Requests

- The Python server (`server.js`) runs on `http://localhost:3001`
- For production iOS, use a real server or cloud function
- Update API URLs in code for production deployment

### Required Fixes Before Release

1. **Server Integration**: Replace localhost with production server or cloud function
2. **Privacy Policy**: Create and host a privacy policy
3. **App Icon**: Replace default Capacitor icon
   - Location: `ios/App/App/Assets.xcassets/AppIcon.appiconset/`
   - Sizes needed: 1024x1024, 512x512, 256x256, etc.

4. **Splash Screen**: (Optional) Customize launch screen
5. **Testing**: Test on multiple iPhone models

## Troubleshooting

### Simulator won't load the app
```bash
# Clean build and sync
npx cap sync ios --clean
```

### Changes not appearing
1. Make sure you ran `npm run build`
2. Run `npx cap sync ios`
3. Clean Xcode build folder (Cmd+Shift+K)
4. Rebuild (Cmd+B)

### Camera not working
- Check Info.plist in Xcode for Camera permissions
- Add to Info.plist if missing:
  ```
  <key>NSCameraUsageDescription</key>
  <string>We need camera access to capture artifact photos</string>
  ```

## Next Steps

1. Test the app in iOS Simulator
2. Connect your iPhone and test on device
3. Fix any iOS-specific issues
4. Update Server/API for production
5. Customize app icon and splash screen
6. Build for App Store release

Happy deploying! 🚀
