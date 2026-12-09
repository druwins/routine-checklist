# School Routine Tracker (PWA)

An offline-ready, installable web app (PWA) for managing school-night and school-morning routines—designed to keep **Can't-Miss** items front and center:

- **Morning priorities:** Put on charged watch & take morning medicine
- **Night-before priorities:** Pick out tomorrow's outfit & make/chill tomorrow's lunch + water bottle
- **Key time reminders:** Live countdowns & gentle alerts for heading upstairs to bed and heading out the door, plus one-tap recurring weekday calendar export (`.ics`) for phone lock-screen alerts even when the app is closed
- **Fully customizable in-app:** Edit child's name, anchor times, bath-night days, and add/edit/reorder/mark tasks as **Can't-Miss**

## Try It Locally

Because this is a zero-build static PWA, you can either:

1. **Open [index.html](index.html) directly** in your browser for quick preview/editing, or
2. **Run a local server** (required for Service Worker offline caching & PWA install):
   ```powershell
   npx serve .
   ```
   Then open the shown `http://localhost:...` URL in Chrome or Edge and click **Install App** in the header.

## Install on Your Phone

Host this folder for free on **GitHub Pages**, **Netlify**, or **Cloudflare Pages** (over HTTPS):

- **iPhone / iPad (Safari):** Open the site → tap **Share** → **Add to Home Screen**.
- **Android (Chrome):** Open the site → tap **Install App** in the header (or browser menu → **Install app**).
- **Lock-screen reminders when closed:** Open **Reminders** inside the app and tap **Download Weekday Reminders (.ics)** to add recurring weekday alarms directly to Apple Calendar or Google Calendar.

## Shared Family Sync (Supabase)

Sync checkmarks in real time between parents so you can see who checked off each item (e.g., `✓ Mom · 6:24 AM` / `✓ Dad · 7:12 PM`) — no logins or passwords required.

### One-Time Setup (2 minutes, free tier)

1. Create a free project at [supabase.com](https://supabase.com).
2. In your Supabase dashboard, open **SQL Editor → New query**, paste the entire contents of [supabase-schema.sql](supabase-schema.sql), and click **Run**.
3. Go to **Project Settings → API Keys** (or **Data API**) and copy your:
   - **Project URL** (e.g., `https://xxxx.supabase.co`)
   - **Publishable / anon key**
4. Paste both into [sync-config.js](sync-config.js) and deploy/push your site (e.g., GitHub Pages).
   *(You can also paste them inside **More → Family Sync → Supabase Connection Settings** to test locally right away.)*

### Pairing Both Phones

1. On the first phone, tap **More → Family Sync**, enter your name (e.g., **Dad**), and tap **Create Family Code & Link**.
2. Tap **Copy Link** (or **Share Invite Link**) and text it to your partner.
3. On her phone, she opens the link, enters her name (e.g., **Mom**), and taps **Join**.

Both phones now stay in sync live, merge concurrent checkmarks without overwriting each other, and queue changes automatically if briefly offline.
