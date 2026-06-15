# WaterCareApp

A mobile app for managing water softener and purifier customers, service records, and upcoming service reminders. Built with React Native (Expo) for Android.

---

## Prerequisites

Install these once on your PC before anything else:

| Tool | Download | Purpose |
|---|---|---|
| Node.js | Already installed (v22) | Runs the build tools |
| Expo Go | Play Store on dad's phone | Lets you test the app live |
| Git | Already installed | Version control |

---

## Project Setup (First Time Only)

```powershell
# 1. Open IntelliJ IDEA
# 2. Open Terminal inside IntelliJ (bottom tab: Terminal)
# 3. Navigate to the project folder
cd D:\CMS\WaterCareApp

# 4. Install dependencies (only needed once, or after pulling new code)
npm install
```

---

## Running the App for Testing

### On Your PC + Dad's Android Phone (Recommended)

Both your PC and dad's phone must be on the **same Wi-Fi network**.

```powershell
# In IntelliJ terminal, inside D:\CMS\WaterCareApp
npx expo start
```

This starts a development server and shows a **QR code** in the terminal.

**On dad's phone:**
1. Open **Expo Go** app (install from Play Store first)
2. Tap **"Scan QR Code"**
3. Point camera at the QR code in your terminal
4. App opens on his phone instantly

Any time you save a file in IntelliJ, the app **automatically reloads** on the phone. This is called "hot reload" — it's the same as browser DevTools live reload you may know from React web.

### Difference from React Web Development

| React Web | React Native |
|---|---|
| Runs in browser | Runs on Android/iOS |
| `<div>`, `<p>`, `<button>` | `<View>`, `<Text>`, `<TouchableOpacity>` |
| CSS stylesheets | `StyleSheet.create({})` — similar but inline |
| `react-router` | `@react-navigation/stack` |
| `localStorage` | `expo-sqlite` (real database on device) |
| Opens at `localhost:3000` | Opens via Expo Go QR scan |

The logic (useState, useEffect, fetch, etc.) is **identical** to React web. Only the UI components and APIs differ.

---

## Building a Standalone APK (To Install Without Expo Go)

Once the app is complete and tested, you can build a single `.apk` file to install directly on any Android phone — no Play Store, no Expo Go needed.

```powershell
# Install EAS CLI (one time)
npm install -g eas-cli

# Login with an Expo account (free to create at expo.dev)
eas login

# Configure build (one time)
eas build:configure

# Build APK for Android
eas build -p android --profile preview
```

EAS builds in the cloud (free tier available). It emails you a download link for the `.apk` file when done. Install it on the phone by opening the file.

---

## Data Backup

The app stores all data in SQLite on the phone. To back up:

1. Open the app → tap **"Export to Excel"**
2. An `.xlsx` file is generated with all customers and service records
3. Share it via **WhatsApp** or **Gmail** directly from the share dialog
4. Save that file on PC or Google Drive as backup

To restore data on a new phone: the app will have an **Import** feature (future enhancement).

---

## Project Structure

```
WaterCareApp/
├── App.js                  # Entry point, navigation setup
├── src/
│   ├── database/
│   │   └── db.js           # SQLite setup and all queries
│   ├── screens/
│   │   ├── HomeScreen.js       # Dashboard — due soon list
│   │   ├── CustomerListScreen.js
│   │   ├── AddCustomerScreen.js
│   │   ├── CustomerDetailScreen.js
│   │   └── AddServiceScreen.js
│   └── utils/
│       └── exportExcel.js  # Excel export logic
├── package.json
└── README.md
```

---

## Common Commands

```powershell
# Start dev server
npx expo start

# Start and force clear cache (if app behaves strangely)
npx expo start --clear

# Install a new package
npx expo install <package-name>
```

---

## Git Workflow

This repo is configured with your personal GitHub account (TARAKA RUPESH / tarakrupesh4@gmail.com).

```powershell
# Check status
git status

# Stage and commit your work
git add .
git commit -m "your message here"

# Push to GitHub (after creating a repo on github.com)
git remote add origin https://github.com/tarakrupesh4/WaterCareApp.git
git push -u origin main
```

> **Note:** When pushing, Windows will prompt for GitHub login. Use your personal account `tarakrupesh4@gmail.com` — not your work account.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| QR code scan does nothing | Make sure PC and phone are on same Wi-Fi |
| App stuck on loading | Run `npx expo start --clear` |
| "Module not found" error | Run `npm install` again |
| Phone shows red error screen | Read the error — it shows file + line number, same as React web |
| Changes not reflecting | Save the file in IntelliJ (Ctrl+S), app auto-reloads |
