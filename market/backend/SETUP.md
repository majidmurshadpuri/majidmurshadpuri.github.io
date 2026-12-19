# Open Market — one-time setup (about 10 minutes)

## 1. Google Cloud: get a Client ID
1. Go to https://console.cloud.google.com → create a project (e.g. "Majid Open Market").
2. **APIs & Services → Library** → enable **Google Drive API**.
3. **OAuth consent screen** (Google Auth Platform) → External → app name "Majid Open Market", your email. Add scope `.../auth/drive.file` (plus openid, email, profile). Then press **Publish app** (move to "In production"). These scopes need no Google review.
4. **Credentials → Create credentials → OAuth client ID → Web application**.
   Authorised JavaScript origin: `https://majidmurshadpuri.github.io`
5. Copy the **Client ID**.

## 2. Apps Script: the backend (lives in YOUR Google account)
1. https://script.google.com → New project → paste all of `Code.gs`.
2. Set `OWNER_EMAIL` (your Gmail) and `CLIENT_ID` at the top.
3. Pick function **setup** → Run → approve permissions. It creates the Google Sheet "Majid Open Market — Data" in your Drive (Products + Categories tabs).
4. **Deploy → New deployment → Web app** → Execute as **Me**, Who has access **Anyone** → Deploy → copy the URL ending in `/exec`.
   (After any later change to Code.gs use Deploy → Manage deployments → edit → New version.)

## 3. Website
Put both values in `market/config.js`, upload the `market` folder + changed files to GitHub.
Open `/market/admin.html`, sign in with your Gmail — approvals happen there.
