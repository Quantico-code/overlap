# Overlap

**Find the hour that works for everyone.**

Overlap is a one-screen time-zone meeting planner.  
Drag one window across a 24-hour strip of your day and watch each person's working hours, live local clock and availability update.  
Find the best time, copy a summary, share a link, save teams and download a calendar invite. No account and no server are needed.

[**Open the live app →**](https://quantico-code.github.io/overlap/)  
[**Open the hosted setup guide →**](https://quantico-code.github.io/overlap/setup/)  
[**Open the local one-click setup page →**](http://localhost:4317/)  
Run `npm run setup` to start the local page and open it in your browser. The hosted guide copies commands; the local page runs them.

## How it works

- Every clock, date and time-zone offset comes from the browser's built-in `Intl` API. There is no date library.
- The whole plan lives in the URL hash. People, the meeting window, replies and reply mode travel inside a Base64URL link.
- There is no backend and there are no network calls at runtime. Everything runs in your browser, including replies passed back by link.

## Run it

### One-click local setup

```bash
npm run setup
```

This starts a local setup page at [http://localhost:4317/](http://localhost:4317/) and opens it in your browser.  
The page checks your Node version and has buttons to install dependencies, start the app, run tests, build and rebuild icons.  
It listens only on localhost and only runs the commands listed below. Press `Ctrl+C` in the terminal to stop it.  
The [hosted setup guide](https://quantico-code.github.io/overlap/setup/) shows the same steps and copies commands, because a web page cannot run commands on your computer.

### Manual setup

```bash
npm install
npm run dev
npm test
npm run build
npm run icons
```

`npm test` runs the Vitest suite in `tests/`. It covers timezone math, best-time search, share links, replies, ICS export and saved teams.  
`npm run icons` rebuilds `public/icon-192.png` and `public/icon-512.png` from `public/favicon.svg` with Sharp. `npm run build` runs `tsc -b` and creates the static site in `dist/`.

## Shortcuts

| Keys | Action |
| --- | --- |
| `←` `→` | Move 15 minutes |
| `Shift` + `←` `→` | Change length |
| `F` | Find best time (or Send my reply in reply mode) |
| `T` | Copy times |
| `L` | Copy link |
| `R` | Ask for replies |
| `C` | Add to calendar |
| `1`–`6` | Pick a length |
| `?` | Toggle the shortcuts sheet |
| `Esc` | Close the sheet, the city modal, then any popover |

Shortcuts are ignored while you type in an input, select or text area.

## Privacy

Your people, hours, saved teams and replies stay in your browser's local storage. The only thing that leaves the device is a link you copy and send yourself: the complete plan is encoded inside the link after `#`, so it is never uploaded. Open a link and the app restores everyone, the window, the replies and reply mode.

## Make it part of your day

Open the page, click the install icon in Chrome's address bar (or choose Share → Add to Home Screen on iPhone), drag the window, then press **Add to calendar**. The meeting and its 15-minute reminder are now in your calendar. After one visit the app also opens offline.
