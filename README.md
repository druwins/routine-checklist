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
