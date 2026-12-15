# Truth or Dare

A mobile friendly, offline Truth or Dare game built with HTML, CSS, and vanilla JavaScript, packaged for Android with Capacitor. The app includes a party mode and a couples mode, each with Mild, Spicy, and Extreme prompt levels.

## Features

- Add players and spin a wheel to select whose turn it is.
- Choose Truth or Dare prompts from the selected game mode and heat level.
- Skip a prompt and receive a forfeit.
- Responsive interface with reduced motion support and an 18+ confirmation for Extreme mode.
- Runs locally in the Android app; prompts and assets are included in the project.

## Project layout

- `www/index.html` — app markup and styles.
- `www/app.js` — game flow and interface behavior.
- `www/decks.js` — Truth, Dare, and forfeit prompt decks.
- `www/fonts/` — bundled Unbounded display font.
- `android/` — Capacitor Android project.
- `capacitor.config.json` — Capacitor app settings.
- `build-apk.ps1` — validation, Capacitor sync, and debug APK build script.
- `TruthOrDare.apk` — generated Android debug APK, when present.

## Requirements

- Node.js and npm.
- For Android builds: Android Studio with the Android SDK installed and initialized once. The script uses Android Studio's bundled JDK when available.
- Windows PowerShell to run the provided APK build script.

## Setup

Install the project dependencies:

```powershell
npm install
```

## Check the project

Run the project's validation script:

```powershell
npm run check
```

## Build the Android APK

From the project root, run:

```powershell
powershell -ExecutionPolicy Bypass -File .\build-apk.ps1
```

The script runs the validation check, syncs the web assets into the Android project, builds the Android debug APK, and copies the result to `TruthOrDare.apk` in the project root.

To sync Capacitor manually:

```powershell
npm run sync
```

## App configuration

Capacitor's app ID is `com.truthordare.afterdark`, the displayed app name is `Truth or Dare`, and the web assets are served from `www/`. Update `capacitor.config.json` if these values need to change.
