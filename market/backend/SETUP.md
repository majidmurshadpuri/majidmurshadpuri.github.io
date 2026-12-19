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

## If you see "Sign-in not recognised" / "Client ID mismatch"
The Client ID in `Code.gs` must be exactly the one in `market/config.js`. After ANY change to Code.gs: Deploy → Manage deployments → pencil icon → Version: **New version** → Deploy. Saving alone does not update the live web app.

## Seller identity & verification (added)
- In `Code.gs` set `OWNER_WA` to your WhatsApp number (country code + number, digits only, e.g. 919876543210).
- `PUBLIC_DOB`: 'age' (default, buyers see "Age 34"), 'full' (shows the exact date), or 'none'.
- After changing Code.gs: Deploy → Manage deployments → Edit → New version → Deploy.
- Approving: the seller sends a code to your WhatsApp from the number they listed. In `admin.html`, open the listing, check the WhatsApp message came from that number with that code, tick the box, then Approve.

## Legal pages (added)
- `terms.html` and `privacy.html` are public pages linked from the market and the sell form. Put these two links in the Google **OAuth consent screen** (Privacy policy link and Terms link):
  https://majidmurshadpuri.github.io/market/privacy.html and https://majidmurshadpuri.github.io/market/terms.html
- The Grievance Officer email shown publicly is set in `terms.html`, `privacy.html`, `market.html` and `market.js` (search for it if you ever change it).
- If you change the terms, change `TERMS_VERSION` in Code.gs and the version date at the top of both pages.
- Check the grievance email every day. Respond to complaints within 24 hours, and take down listings immediately on any court/government notice (admin page → Live → Take down).
