# Overlap

Find the hour that works for everyone.

See your team’s working hours on one local day.  
Drag the meeting window or let Overlap find the best time.  
Share a link, collect replies, or copy local times into a message.

## How it works

Overlap uses the browser’s `Intl` time-zone data. It needs no account, calendar connection, or external time API. It checks 15-minute slots, favors full attendance, then minimizes time outside work. When the team has no shared hour, it shows the closest match. The sample team spans San Francisco, Berlin, and Tokyo, so normal 9–5 hours do not all overlap.

Your last plan and up to ten saved teams stay in this browser. The URL hash (the part after `#`) holds the whole shared plan, including names, hours and replies. No server stores the plan. Send links only to people who should see that information. The strip shows the selected calendar day in the viewer’s zone. Meetings and replies use UTC minutes since 1970 plus an elapsed duration. Each viewer sees the same moment on their own date. The ruler skips missing hours and includes repeated hours. Use the time menu to distinguish repeated times by UTC offset. Old links have no date or zone. They open on the viewer’s current day with a warning.

**Ask for replies** copies a link. Each person opens it, chooses a time, enters a name, and selects **Send my reply**. Open the returned link to see replies and use a shared time. Pass the latest link on to the next person: separate links do not sync or merge automatically.

## Run locally

```sh
npm install
npm run dev
```

Use `npm run icons` to generate both PNG icons. `npm run build` also generates the icons, checks TypeScript and writes the static site to `dist/`. Use `npm run preview` to serve the build. Install and offline support need HTTPS or localhost and a production build. The site can run under a subfolder.

## Make it part of your day

Open the page and click the install icon in Chrome’s address bar. On iPhone, use **Share → Add to Home Screen**. Let the first visit finish online before you open the app offline.

Drag the window, then press **Add to calendar**. Open or import `overlap-meeting.ics` in Apple Calendar, Google Calendar, or Outlook. Save the meeting to keep its 15-minute reminder. Notification settings depend on your calendar.

## Shortcuts

| Key | Action |
| --- | --- |
| ← / → | Move 15 minutes |
| Shift + ← / → | Change length by 15 minutes |
| 1–6 | Pick a length |
| F | Find best time |
| T | Copy times |
| L | Copy link |
| R | Ask for replies |
| C | Add to calendar |
| ? | Toggle shortcuts |
| Esc | Close |
| Home / End | First / last slot of the day |
| Page Up / Page Down | Change length by 30 minutes |
| ↑ / ↓ | Move one hour |
| [ / ] | Previous / next date |
| D / N | Today / next quarter hour |
| A / S | Add person / save team |
| H | Help page |
