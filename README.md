# The November Cohort — Yearbook

The yearbook for the **10Alytics AI School · AI Automation Engineering · November 2026 Cohort**.

- **Frontend:** Next.js 16 (App Router, Tailwind CSS v4, Motion), hosted on Vercel
- **Backend:** Google Apps Script web app ([apps-script/Code.gs](apps-script/Code.gs))
- **Storage:** Google Sheets (profiles) + Google Drive (photos)

```
Browser ──► Next.js on Vercel (/api/submit, /api/update)  ← holds the secret
                 │
                 ▼
          Apps Script web app ──► Google Sheet  (one row per student)
                              └─► Drive folder  (one photo per student)
```

The browser never talks to Apps Script directly. That avoids CORS problems and keeps the secret and access code on the server.

## Run it locally

```bash
npm install
npm run dev          # http://localhost:3000
```

With no `.env.local`, the site runs in **demo mode** with six sample classmates and accepts any access code, so you can review the design before setting up Google.

## Set up the backend (about 15 minutes, once)

### 1. Create the Sheet and the folder
1. Create a Google Sheet called **"November Cohort Yearbook"**. Copy its ID from the URL:
   `https://docs.google.com/spreadsheets/d/`**`THIS_PART`**`/edit`
2. Create a Google Drive folder called **"Yearbook Photos"**. Open it and copy its ID from the URL:
   `https://drive.google.com/drive/folders/`**`THIS_PART`**

### 2. Create the Apps Script project
1. In the Sheet, go to **Extensions → Apps Script**.
2. Delete the sample code, paste the contents of [apps-script/Code.gs](apps-script/Code.gs), and save.
3. Go to **Project Settings (⚙) → Script Properties** and add:

   | Property | Value |
   |---|---|
   | `SHEET_ID` | the Sheet ID from step 1 |
   | `FOLDER_ID` | the folder ID from step 1 |
   | `API_SECRET` | a long random string (see below) |
   | `ADMIN_EMAIL` | *(optional)* your email, to be notified of new submissions |

   To generate a secret in PowerShell:
   ```powershell
   -join ((48..57)+(65..90)+(97..122) | Get-Random -Count 40 | % {[char]$_})
   ```
4. In the editor, choose the **`setup`** function and click **Run**. Approve the permissions (Google warns that the app is unverified, because it's your own script: **Advanced → Go to project**). This creates the header row and the status dropdown.

### 3. Deploy it as a web app
1. **Deploy → New deployment → ⚙ → Web app**
2. **Execute as:** Me  **Who has access:** Anyone
3. Click **Deploy** and copy the **Web app URL** (it ends in `/exec`).

> "Anyone" is required so Vercel can reach it. Without the `API_SECRET` the script refuses every request, so the URL alone is useless to anyone else.
>
> After editing `Code.gs` later, use **Deploy → Manage deployments → ✏️ → Version: New version** so the URL stays the same.

### 4. Connect the site
Create `.env.local` (copy `.env.example`) and fill in:

```
APPS_SCRIPT_URL=https://script.google.com/macros/s/…/exec
APPS_SCRIPT_SECRET=<same value as API_SECRET>
ACCESS_CODE=<the code you'll share in the cohort chat>
ADMIN_PASSWORD=<a long password for /admin>
```

`NEXT_PUBLIC_SITE_URL` is optional: on Vercel the site's address is detected automatically. Set it only if you add a custom domain.

Restart `npm run dev`. The site now uses real data.

## Deploy to Vercel
1. Push this folder to a GitHub repository.
2. In Vercel: **Add New → Project → import the repo**.
3. Add the environment variables from `.env.example` (`NEXT_PUBLIC_SITE_URL` can stay empty).
4. Deploy.

## Admin dashboard (`/admin`)
Set `ADMIN_PASSWORD` (and optionally `ADMIN_SESSION_SECRET`), then visit `/admin` and log in. Sessions last 12 hours.

Every new or edited profile arrives as **pending**. From the dashboard you can:

- **Approve** a page (it goes live within seconds), **Hide** it, or **Restore** a hidden one
- Expand a row to read the full submission before approving
- **Edit** any page, including replacing the photo. Admin edits keep the current status.
- **Copy a student's private edit link** if they lose theirs
- **Delete** a page permanently (removes the Sheet row and the Drive photo)
- **Export CSV** of every submission

> After updating `apps-script/Code.gs`, redeploy it: **Deploy → Manage deployments → ✏️ → Version: New version → Deploy**. The URL stays the same.

You can still change the `status` cell directly in the Sheet (`pending` / `approved` / `hidden`). The site picks it up within about a minute.

### Facilitators (`/admin/facilitators`)
Add, edit (including the photo), hide, reorder (↑/↓) and delete facilitators. Visible facilitators appear in **The Faculty** section on the cover page and in the PDF. With one facilitator it's a featured spread; with two or more they sit side by side. Facilitator email and phone are private: they never appear on the site or in the PDF.

### Yearbook PDF
The **Yearbook PDF** panel on the Students tab lets you **Preview** the PDF at any time. When you're happy, click **Publish for everyone**: a *Download the yearbook (PDF)* button then appears on the cover page. **Unpublish** removes it again.

The PDF is an A4 document built from the latest data: cover, The Faculty, the class portrait grid, one page per approved student (alphabetical), The Wall of quotes, and a back cover. Email addresses and phone numbers are never included. Public downloads are cached for 5 minutes.

### Upgrading the Apps Script
When `apps-script/Code.gs` changes:
1. Paste the new code into your Apps Script project and save.
2. Run **`setup`** once. It safely adds any new tabs (`Facilitators`, `Settings`) and columns (e.g. `phone`) without touching existing data.
3. **Deploy → Manage deployments → ✏️ → Version: New version → Deploy.**

## Project map

| Path | What it is |
|---|---|
| `apps-script/Code.gs` | The whole backend: list, submit, update, photo upload |
| `src/lib/backend.ts` | Server-side client for Apps Script (and demo mode) |
| `src/lib/schema.ts` | Form fields, limits and validation (shared by client and server) |
| `src/lib/site.ts` | Cohort name, class size and other copy |
| `src/app/page.tsx` | Cover, class grid and quote wall |
| `src/app/class/[id]` | Individual profile page |
| `src/app/sign`, `src/app/edit/[token]` | Submission and edit form |
| `src/components/profile-form.tsx` | Three-step form with live preview |
| `src/components/photo-picker.tsx` | Photo picker and 4:5 cropper |

<!-- https://drive.google.com/drive/folders/1hyazJSrcVx4Qr1JP-JlkHnpuKC3kETmW?usp=sharing

https://docs.google.com/spreadsheets/d/13Fti4weFhtxXQapS32_wk9rHpQr88JUnyMNXitDCq1E/edit?gid=0#gid=0 -->