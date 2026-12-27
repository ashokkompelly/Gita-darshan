# Daily Gita — local development

This is a mobile-friendly React web app, with an Express API and Vite development server.

Use Node.js 22.12+ (Node 24 is also supported). Run commands from this folder, which contains `package.json`.

```powershell
npm.cmd install
npm.cmd run dev
```

Open http://localhost:3000. On Windows, `npm.cmd` works even when PowerShell blocks `npm.ps1`; no execution policy change is needed.

## Local settings

Copy `.env.example` to `.env.local` if it does not already exist. The server loads `.env.local` first, then `.env`, without overriding environment variables supplied by your shell. Restart after changing settings.

- `GEMINI_API_KEY`: your Google AI Studio API key, used only by the server. Leave blank to use guest mode and bundled featured verses; uncached AI translations and app-generated audio require a key. Choose an app-generated voice in Profile; signed-in users sync that choice across devices, while guests keep it on this device. If generation is unavailable, the app reports an error rather than switching to a device voice.
- `GEMINI_TEXT_MODEL` and `GEMINI_TTS_MODEL`: default to the model IDs from the exported app. Availability depends on your Gemini account; change these if the API reports an unavailable model.
- `PORT`: defaults to `3000`.
- `HOST`: defaults to `127.0.0.1`. Set to `0.0.0.0` for access from your phone on the same Wi-Fi, then open `http://<your-PC-LAN-IP>:3000`. Windows Firewall may need to allow Node on your private network. Some browser capabilities require HTTPS on a phone.
- `DISABLE_HMR`: leave `false` for live updates while editing.

Never commit `.env.local` or put the Gemini key in a `VITE_` variable.

## Firebase / Google sign-in

The existing Firebase project is configured in `firebase-applet-config.json`. Guest mode stores progress and bookmarks in this browser. Google sign-in and cloud sync need access to that Firebase project, Google authentication enabled, and deployed Firestore rules from `firestore.rules`.

For local Google sign-in, open [Authentication settings for the configured Firebase project](https://console.firebase.google.com/project/gen-lang-client-0647182580/authentication/settings), then **Authorized domains → Add domain** and add `localhost`. Enter only the hostname, without `http://` or `:3000`. Open this app at http://localhost:3000 and retry. If you use http://127.0.0.1:3000, authorize `127.0.0.1` separately. This is a Firebase server setting; editing `authDomain` in the local JSON file does not authorize localhost. Keep `authDomain` set to the Firebase project's hosted authentication domain.

If the error is `auth/operation-not-allowed`, enable **Google** under **Authentication → Sign-in method** in that same project. Allow popups for the app if the error is `auth/popup-blocked`. Local development now displays the Firebase error code and a specific next step when sign-in fails.

Testing through a LAN address needs that hostname authorized too; use localhost for initial sign-in testing. To use your own Firebase project, replace the configuration with its web app settings and set `firestoreDatabaseId` to your database ID (`(default)` for the default database). A Firestore permissions/database error after successful sign-in is a separate cloud sync issue; check rules and the configured database without weakening authentication or rules.

## Checks and production build

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd start
```

`start` serves the built frontend and API together. `preview` previews only the Vite build and does not provide the Express API. `clean` removes the generated `dist` directory on Windows, macOS, and Linux.
