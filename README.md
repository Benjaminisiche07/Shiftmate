# ShiftMate

## Run (Web)

```powershell
cd "C:\Users\Benja\OneDrive\ShiftMate\shiftmate"
npm install
npm run start
# then press: w
```

## Install on iPhone (PWA / installable website)

1) Run web (`w`) or deploy it (see below)
2) On iPhone: open the site in **Safari**
3) Tap **Share** → **Add to Home Screen**

## Build a deployable website

```powershell
cd "C:\Users\Benja\OneDrive\ShiftMate\shiftmate"
npm install
npm run export:web
```

This generates `dist/` (static files).

Preview locally:

```powershell
cd "C:\Users\Benja\OneDrive\ShiftMate\shiftmate"
npm run preview:web
```

Deploy options (pick one):
- **Netlify**: drag-and-drop the `dist` folder
- **Vercel**: deploy as a static site (output directory: `dist`)
- Any static hosting/CDN works

## Run as an actual phone app (no emulator)

Expo Go is currently crashing with:
`TypeError: expected dynamic type 'boolean', but had type 'string'`

Important: Expo Go always runs React Native's **New Architecture**. Your project is configured with `newArchEnabled: false`, so the reliable path is a **Development Build** (custom Expo client) installed on your phone.

### iPhone (recommended path)

To run this as a real iPhone app without an emulator, you need an **iOS Development Build**.

Requirements:
- An **Apple Developer Program** account (paid)
- You’ll sign into your Apple account during `eas build` to generate certificates/profiles

Build and install:

```powershell
cd "C:\Users\Benja\OneDrive\ShiftMate\shiftmate"

# If you don't have EAS installed:
npm install -g eas-cli

# Login (opens a browser):
eas login

# Create/link an EAS project (one-time):
eas build:configure

# Build an installable iOS dev client (.ipa):
eas build -p ios --profile development
```

When the build finishes, EAS gives you an install link.
Open that link on your iPhone and follow the prompts (it may ask to register your device).

### Android

```powershell
cd "C:\Users\Benja\OneDrive\ShiftMate\shiftmate"

# If you don't have EAS installed:
npm install -g eas-cli

# Login (opens a browser):
eas login

# Create/link an EAS project (one-time):
eas build:configure

# Build an installable APK dev client:
eas build -p android --profile development
```

When the build finishes, EAS gives you a link to download the APK.
Install that APK on your Android phone.

### 2) Start the dev server for the dev client

```powershell
cd "C:\Users\Benja\OneDrive\ShiftMate\shiftmate"
npm run start:dev
```

Open the installed **ShiftMate** dev app on your phone and scan the QR code.

Notes:
- Android phone must have **USB debugging** enabled if you want to install via USB.
- You can still use Wi‑Fi for the Metro server as long as phone + PC are on the same network.
