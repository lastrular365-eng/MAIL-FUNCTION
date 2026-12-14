# MailFlow — Gmail campaign app

A Netlify-hosted, single-user Gmail sender for **up to 50 opted-in recipients per task**. It supports manual recipient entry and bulk paste, a minimum 5-second client-side interval, live success/failure/remaining counters, pause/resume, activity log and reset.

## Important limits and responsible use
- Send only to people who explicitly agreed to receive your messages. Do not use purchased, scraped or unsolicited lists.
- A 5-second delay does **not** guarantee inbox placement or prevent spam classification.
- Gmail API quotas, Google policies and account restrictions apply. The app does not bypass them.
- The browser reports a success when Gmail API accepts a message, not when it reaches the recipient's inbox.
- This starter app is single-user and intended for low-volume, permission-based communication. It does not yet include a subscription-management database or one-click unsubscribe endpoint. Add a compliant unsubscribe process appropriate to your use case before sending marketing mail.
- Netlify Blobs stores the OAuth refresh token server-side. Never expose it in browser code, commit secrets, or share your deployed app URL publicly.

## 1. Create Google OAuth credentials
1. Open Google Cloud Console: https://console.cloud.google.com/
2. Create/select a project and enable **Gmail API**.
3. Configure the OAuth consent screen. Add your account as a test user while in testing mode.
4. Create an OAuth Client ID of type **Web application**.
5. Add this Authorized redirect URI (replace with your deployed site URL):
   `https://YOUR-SITE.netlify.app/.netlify/functions/auth-callback`
6. Copy the Client ID and Client Secret.

Google may require OAuth app verification for public use or broader access. Keep the app in testing mode for your own account while developing.

## 2. Deploy to Netlify
1. Upload this project to a private GitHub repository.
2. In Netlify, choose **Add new site → Import an existing project** and connect that repository.
3. Build command: leave blank. Publish directory: `.`.
4. In **Site configuration → Environment variables**, add:
   - `APP_URL` = `https://YOUR-SITE.netlify.app` (no trailing slash)
   - `GOOGLE_CLIENT_ID` = your OAuth client ID
   - `GOOGLE_CLIENT_SECRET` = your OAuth client secret
5. Redeploy the site after adding variables.
6. Ensure the OAuth redirect URI in Google Cloud exactly matches the callback URL above.
7. Open the deployed site and click **Connect Google**.

Netlify Functions use `@netlify/blobs`; Netlify installs it from `package.json` during deployment. The private OAuth store is created automatically.

## 3. Local development
Install Node.js 18+ and Netlify CLI, then:
```bash
npm install
npx netlify dev
```
Set the three environment variables in Netlify's local environment or `.env` (do not commit `.env`).

## 4. Notes
- The app's 5-second delay is enforced by the browser campaign loop. Keep the tab open while a campaign is running.
- If a campaign is interrupted by closing the tab, already-sent messages cannot be rolled back. The current UI does not persist a resumable queue.
- A task reset clears the current page's recipients, counters, subject, body and activity log. It does not revoke Google authorization.
- The OAuth connection is stored in a private Netlify Blobs store. To disconnect, delete the `mailflow-private-oauth` store through your Netlify site tooling or revoke the app from your Google Account security settings.
