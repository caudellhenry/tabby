# Tabby

Tabby is a browser extension for Google Chrome and Microsoft Edge. It tidies your open tabs.

## What Tabby does

- **Tidy tabs.** One button puts all tabs into colored groups. Each group has a name, for example "Email" or "AI".
- **Close duplicates.** One button closes tabs that show the same page. Tabby keeps the pinned, active and playing tab.
- **Close inactive tabs.** One button closes tabs you have not used for more than a set number of days. You set the number (default 7).

Tabby never closes or groups pinned tabs when "Protect pinned tabs" is on. It never closes the active tab. It never closes a tab that plays sound. It never closes a tab if it does not know the tab's age.

Tabby sends no data anywhere. It has no host permissions. It only needs the `tabs`, `tabGroups` and `storage` permissions.

## The 22 categories

| Group name | Color | Examples |
|---|---|---|
| Email | blue | Outlook mail, Gmail, Proton Mail, Fastmail |
| Calendar | cyan | Outlook calendar, Google Calendar, Calendly |
| SharePoint | cyan | SharePoint sites |
| Documents | blue | Google Docs, Word, Excel, PowerPoint, Notion, PDF files |
| Files & Drive | grey | Google Drive, OneDrive, Dropbox |
| AI | purple | ChatGPT, Claude, Gemini, Copilot, Perplexity |
| Chat & Calls | green | Slack, Teams, Zoom, Meet, Discord |
| Development | green | GitHub, Stack Overflow, cloud consoles, localhost |
| Projects & Tasks | orange | Jira, Linear, Asana, Trello, Planner |
| Design & Creative | pink | Figma, Canva, Miro |
| Research | yellow | Wikipedia, arXiv, Google Scholar, web search, .edu and .gov sites |
| Social | pink | LinkedIn, X, Reddit, Instagram |
| Business & CRM | orange | Salesforce, HubSpot, Power BI, Workday |
| Finance & Banking | green | Banks, PayPal, Stripe, Xero, HMRC |
| News & Reading | red | BBC, Guardian, Hacker News, Substack |
| Video & Media | red | YouTube, Netflix, Spotify, Twitch |
| Shopping | yellow | Amazon, eBay, Etsy, checkout pages |
| Travel & Maps | cyan | Google Maps, Booking.com, Airbnb, Trainline |
| Learning | purple | Coursera, Udemy, Khan Academy |
| Health & Fitness | green | Strava, Garmin, NHS |
| Browser | grey | `chrome://` and `edge://` pages, extension stores |
| Other | grey | Anything else |

Tabby checks a tab in this order: path rules, domain rules, subdomain rules, then page title words. The most specific rule wins.

You can edit the rules in `src/categories.js`.

## Get Tabby

Choose one way:

- **Option A (easiest).** Download `tabby-v1.0.0.zip` from the [Releases page](https://github.com/caudellhenry/tabby/releases/latest). Unzip it.
- **Option B.** Run `git clone https://github.com/caudellhenry/tabby.git`. You can also click **Code**, then **Download ZIP**, on the GitHub page.

Then follow the steps for your browser. Select the unzipped `Tabby` folder (the folder that contains `manifest.json`).

## Install in Google Chrome

1. Open `chrome://extensions`.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked**.
4. Select this `Tabby` folder.
5. Click the puzzle icon in the toolbar. Pin **Tabby**.

## Install in Microsoft Edge

1. Open `edge://extensions`.
2. Turn on **Developer mode** (left side).
3. Click **Load unpacked**.
4. Select this `Tabby` folder.
5. Click the puzzle icon in the toolbar. Show **Tabby**.

## Use Tabby

1. Click the Tabby icon.
2. Choose **This window** or **All windows**.
3. Click a button. Tabby shows a short result message.

Each card shows a live count, for example "3 found" or "4 stale". The button is off when there is nothing to do.

Tabby records when you last used each tab. This starts when you install it. Chrome and Edge also keep their own last-used time, and Tabby uses the newer of the two.

## Develop

```
npm test
```

There are no dependencies and no build step. To preview the popup in a normal browser tab, run `python3 -m http.server 8765 --bind 127.0.0.1` in this folder. Open `http://127.0.0.1:8765/src/popup.html`. The page then uses sample tabs.
