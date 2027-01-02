# Set Champ Finder

A responsive event finder for Disney Lorcana Set Championships, including Local Qualifier (LQ) Set Championships. The page includes address search, a Filters panel (travel radius of 10–500 miles or 15–800 km, weekends, days to skip, and event type), an Open spots only switch, distance/date sorting, saved events, list and map views, and an interactive Leaflet map using OpenStreetMap tiles.

Live site: https://setchampfinder.github.io/ (repository [setchampfinder/setchampfinder.github.io](https://github.com/setchampfinder/setchampfinder.github.io))

Until Dec 23, 2026 the site was at https://pfral.github.io/set-champ-finder/. That address now holds only a page that forwards visitors here (repository [pfral/set-champ-finder](https://github.com/pfral/set-champ-finder)). It keeps the search in the link, and passes along what the visitor's device saved at the old address (saved events, last search, mi/km and light/dark) after `#carry=`, since browsers keep saved data per address. A script at the top of `index.html` copies that in without overwriting anything already saved, then removes it from the address. It can be removed once old links have stopped being used.

## Run locally

1. Make an event snapshot (needs Node 18 or later, takes about 30 seconds):

   ```
   node scripts/fetch-events.mjs
   ```

   This writes `events.json` in the project folder. It is ignored by git; the deployed site builds its own.

2. Serve the folder over HTTP, for example with VS Code Live Server, and open the local address it gives you. Opening `index.html` directly from disk (a `file://` address) does not work, because browsers block reading `events.json` from a page opened that way.

Address geocoding and map tiles require an internet connection.

## Files

- `index.html`: page structure
- `app.js`: loading the snapshot, filtering, list, map, and controls
- `styles.css`: all styles, including responsive and Leaflet map overrides
- `scripts/fetch-events.mjs`: fetches every upcoming Set Championship from Play Hub into `events.json`, and writes a calendar file for each event into `cal/` (see [Event cards](#event-cards))
- `scripts/fetch-last-set.mjs`: fetches the stores that ran a Set Championship last set into `last-set.json`, which is committed. Run it once per set (see [Returning stores](#returning-stores))
- `.github/workflows/deploy.yml`: refreshes the snapshot and publishes to GitHub Pages
- `art/intro-many-stops.svg` and `art/intro-many-stops-dark.svg`: the intro illustration in light and dark mode; unused alternatives are in `art/alternates/`
- `art/share-card.png`: the picture shown when a link to the site is shared, made from `art/share-card.html` (a 1200 × 630 screenshot of it). Its sample events use week numbers, not dates, so it doesn't go out of date. Every shared link shows the same card, searches included. Apps keep their own copy, so a changed card can take a while to appear; giving the picture a new file name in `index.html` gets around that
- `art/icon.svg`, `art/icon-32.png` and `art/icon-180.png`: the browser tab icon (lighter green on dark devices), a fallback for browsers that can't use the SVG, and the phone home screen icon
- `ROADMAP.md`: planned improvements in priority order, and what's done. It isn't published with the site.

## Event data

Play Hub's API only allows browsers on Ravensburger's own site to read it, so the page can't query it directly. Instead, a GitHub Action runs `scripts/fetch-events.mjs` every 30 minutes (and on every push to `main`); see [Refresh timer](#refresh-timer). The script fetches all upcoming Set Championships worldwide, plus the stores whose event has already started (about 70 to 100 requests per run), and publishes them with the site as `events.json`. The page loads that file once and filters it by distance in the browser.

Listings are typically 30–45 minutes old: runs take a minute or two, and Pages caches files for up to about 10 minutes. Registration counts in particular may lag. Running more often than every 15 minutes gains little for those reasons, and adds load on Play Hub. To refresh immediately, run the "Deploy site" workflow from the repository's Actions tab. If a run can't fetch a complete snapshot, it fails without deploying, and the previous version stays live.

A line above the results shows how old the listings are ("Updated 12 minutes ago"). If they're more than 2 hours old, it becomes an orange box and says they may be out of date, so a stalled refresh is visible on the site.

Events are picked by the template Play Hub makes them from (each event's `event_configuration_template`), never by name, since stores name their events however they like. The script reads the template IDs behind Play Hub's own "Drivable Set Championships" quick filter at run time and fetches every one, plus the two known IDs in case the filter changes: `b6f02bc3-b546-4672-94e3-d1e7d5d075a3` for regular Set Championships and `5cefb083-2816-423d-826a-f1657cc7024a` for Local Qualifier (LQ) Set Championships. If the filter ever lists a new template, the run log says so and its events are listed as regular Set Championships. This uses the undocumented Play Hub events endpoint, so it may need updates if Play Hub changes.

Play Hub's result pages aren't in a stable order: paging through a few thousand events returns some twice and skips others (44 of 2,915 upcoming events in December 2026). So both scripts never ask for page 2. They split the date range in half until each piece holds no more than 250 events, the most Play Hub returns on one page, and fetch each piece as a single page.

On Dec 11, 2026, a scan of all upcoming Lorcana events found about 30 named like Set Championships on other templates: practice nights, kids' events and store-run events borrowing the name. They aren't in Play Hub's own filter, so the site leaves them out.

LQ events get `"type": "lq"` in `events.json`; regular events leave `type` out. LQs follow the same dates and rules as other Set Championships, with different prizing, at stores selected to run one. This project is not affiliated with or endorsed by Ravensburger.

### Returning stores

A green note below the results says how many stores in range that ran a Set Championship last set have listed one so far ("Don't see one that works? 38 of 53 stores in range that ran a Set Champ last set (Attack of the Vine!) have listed one so far, so more may be on the way."). It sits there, not above the results, because it helps most once someone has looked through the events. When every store has listed one, or only one weekend of events is left, it leaves out the part about more being on the way. It follows the search area and radius, not the date, type or saved filters, since it counts stores rather than events. A store counts as back if it has listed any Set Championship this set, regular or LQ, matched by Play Hub store ID (`storeId` in `events.json`). Stores whose event is already over still count: the refresh script lists them in `startedStores` in `events.json`, since their events drop out of the upcoming list. A store that moved to a new Play Hub account counts as not back.

Last set's stores are in `last-set.json` (`[storeId, lat, lon]` for each store), which is committed and copied into the site on deploy. A finished set's events don't change, so the 30-minute refresh doesn't fetch them. **When a new set's Set Championships start:** update `PREVIOUS_SET` in `scripts/fetch-last-set.mjs` with the set that just finished (its name and its Set Championship template ID; the script explains how to find the ID), run `node scripts/fetch-last-set.mjs`, and commit `last-set.json`. Until then the note compares the new set with the set before last.

### Refresh timer

GitHub's own schedule (the `cron` lines in `.github/workflows/deploy.yml`) is best effort: on Dec 10, 2026 it ran once in a whole day. So an external timer at [cron-job.org](https://cron-job.org) starts the workflow every 30 minutes through GitHub's API, and the GitHub schedule stays only as a backup. Runs that overlap wait their turn rather than cancel each other.

The timer sends:

- `POST https://api.github.com/repos/setchampfinder/setchampfinder.github.io/actions/workflows/deploy.yml/dispatches`
- Headers: `Authorization: Bearer <token>`, `Accept: application/vnd.github+json`, `X-GitHub-Api-Version: 2022-11-28`
- Body: `{"ref":"main"}`. GitHub answers `204 No Content` when it works.

The token is a fine-grained personal access token whose resource owner is the setchampfinder organization, limited to this repository, with only the **Actions: Read and write** permission. It can start and re-run workflows, but can't read or change code. When it expires, the timer's requests fail with `401`, listings stop refreshing (pushes still refresh them) and the orange note appears; make a new token and paste it into the timer's `Authorization` header.

GitHub turns off scheduled workflows in public repositories after 60 days with no commits. To prevent that, a keepalive job in the same workflow re-enables it every Monday, which restarts the 60-day clock. If listings stop updating anyway, re-enable the workflow from the Actions tab. Failed runs are emailed to the account that last changed the schedule, if GitHub Actions notifications are turned on in your GitHub notification settings.

## Event cards

Each card has a **Play Hub ↗** tag in its top-right corner and an action bar along the bottom with **Directions**, **Calendar** and **Save**. Tapping elsewhere on a card selects it and highlights its pin on the map.

- **The spots badge** shows players registered out of the cap: green, orange when a quarter or fewer spots are left (or 3 or fewer), and red when full. If the store has closed registration on Play Hub with spots left, it's grey with a lock ("Closed · 12 registered"). That comes from `settings.event_lifecycle_status` being `REGISTRATION_CLOSED`, saved as `closed: true` in `events.json`. Some of these stores may take sign-ups another way, so closed events stay in the list.
- **Directions** opens Apple Maps on iPhones and iPads and Google Maps everywhere else, with directions to the venue's coordinates. Map popups have a Directions link too.
- **Calendar** adds the event to the visitor's calendar. On Android it opens a Google Calendar entry, since Android doesn't reliably open calendar files. Everywhere else it links to `cal/<event id>.ics`, which the fetch script writes for every event on each refresh. A real file served as `text/calendar` opens straight into the Calendar app on iPhones, which a file made in the browser doesn't reliably do. Entries run 6 hours (`CALENDAR_HOURS` in `app.js` and the fetch script) and say the end time is approximate, because Play Hub's end times are estimates, always 10 hours after the start. They include the venue's full address and the Play Hub link.
- **Save** keeps the event on this device; the heart button above the list shows only saved events. That Saved view shows every upcoming saved event, whatever the travel radius and filters. Ones beyond the radius say "Outside your 50 mi search", and the map zooms out to fit them all. Changing a weekend, day or type filter goes back to the normal list; changing the radius doesn't. The notes about LQs abroad and returning stores are hidden there, since they're about finding events.

## Filters

The **Filters** button opens a panel with the travel radius, the weekends, and days to skip. A mi / km switch beside the radius sets the unit; it defaults to miles for browsers set to the US or UK and kilometres elsewhere, and is remembered on the device. On computers it opens under the search box; on phones it slides up from the bottom of the screen. Chips under the search box show what's set: tapping one opens or closes the panel, and × removes that filter.

- Set Championships run in a window of a few weeks near the end of each set, on Fridays, Saturdays and Sundays. So dates are filtered by **weekend** (Friday to Sunday) rather than by date range. Players can pick any number of weekends.
- The weekends come from the event data, not a list in the code, so each new set's season appears on its own. A weekend drops off once its last event has started. Events on other days of the week show only under "All dates".
- Each weekend shows how many events it has within the radius, after the other filters, so the number matches what choosing it shows.
- **Skip days** leaves out Fridays, Saturdays or Sundays; at least one day stays on.
- Days are the event's local date, in the venue's time zone.
- **Event type** shows all events, regular Set Championships only, or LQs only, with counts. LQs have a purple label, card edge, date tile and map pin.
- Play Hub marks LQ Set Champs in the US, Canada, Belgium, the Netherlands, Germany, Switzerland and Austria (as of Dec 21, 2026), all with the same template, so they show as LQs wherever they are. When the nearest event is outside the US and no LQs are in range, a purple note above the results says none are marked nearby and links to the **About LQ Set Champs** section above the footer, which explains how the program differs by country (for example the UK, where any Set Championship with more than 10 players registered can count, and France, where stores put "Qualifier" in event names but none use the LQ template). That section has a "Last checked" date: update it with the text when Ravensburger announces more.

## Open spots only

A switch above the results hides events that are full or whose store has closed registration (`closed` in `events.json`), from both the list and the map. The line beside it says how many events that affects in the current search. It starts off, is remembered with the last search, and is carried in links as `open=1`. Saved view ignores it and always shows every saved event, since one that has filled up may be one the player is signed up for. Counts come from the last refresh, so an event that has just filled up can still show for a while.

## Shareable links

The page address holds the current search, for example `?loc=Chicago%2C+IL&lat=41.88&lon=-87.63&r=120&sort=distance&wk=2027-01-08,2027-01-22&skip=fri&type=lq`, so refreshing, bookmarking and copying the address keep it. The address is updated in place, so the back button isn't filled with every change. The **Share** button opens the system share menu on phones and copies the link on computers.

- Coordinates in links are rounded to two decimals (about 1 km), so a "Near me" search never shares a precise location. If "Near me" couldn't name the town, the link leaves the label out and shows "Shared location".
- The Saved view isn't included: saved events are stored on each device only.
- Weekends in links are named by their Friday's date (`wk`), and skipped days as `fri`, `sat` or `sun` (`skip`). `type` is `set` or `lq`, and is left out when showing both. Weekends that have passed are dropped when the page loads.
- Values from a link are checked: invalid ones are ignored, and the radius is clamped to 10–500 miles (15–800 km when the link has `unit=km`). A link's unit is used only if the visitor hasn't picked their own. Before a starting point is chosen, with the default 50 miles and soonest first, the address stays clean.

## First visit and the remembered search

- A first-time visitor starts with an empty search box. The list shows a prompt to enter a town or ZIP code (or use "Near me"), and the map shows the continental US with no pins. Choosing a place adds the pins and zooms the map to fit the starting point and every event found (no closer than about town level; the travel radius if nothing is found). The ◎ button on the map does the same.
- The last search (location, radius, sort, weekends and skipped days) is kept in the browser's local storage on that device, so a returning visitor opens to their own area. Nothing is sent anywhere.
- A link with a search in it wins over the remembered search. Opening someone else's link doesn't replace the remembered search until the visitor changes something themselves.
- A "Near me" search is remembered with coordinates rounded to about 1 km, the same as in links.

## Light and dark mode

- All colours are named theme colours at the top of `styles.css`: light values under `:root`, dark values under `:root[data-theme='dark']`. Change a colour there rather than in individual rules.
- A small script in the `<head>` of `index.html` sets `data-theme` before the page draws, so there's no flash: the visitor's choice if they used the header toggle (kept in local storage as `setchamp-theme`), otherwise the device's light/dark setting. `app.js` handles the toggle and follows the device changing while the page is open.
- In dark mode the map keeps its normal colours, dimmed slightly with a CSS filter (`--map-tiles`) so it isn't glaring; inverting the tiles into a dark map looked muddy. The dark version of the intro illustration is shown.

## Location and map services

- US ZIP codes (`02134` or `02134-1234`) are looked up with the free Zippopotam.us API, which covers every ZIP. If it's unreachable, the page falls back to Photon and takes its US result.
- Other place names use the public Photon geocoder. On its own, Photon matches postcodes in every country (for example, `10001` is also a postcode in Spain), which is why ZIPs go to Zippopotam first.
- While you type (3+ characters), the search box suggests towns, counties and states from Photon, limited to those place types so businesses and street addresses don't crowd the list. Lookups wait for a 250 ms pause in typing and cancel when superseded, to keep the load on Photon's free public service light. A complete ZIP suggests its town via Zippopotam.
- "Near me" uses the browser's location (it asks permission first). The position is rounded to about 100 m and sent to Photon only to name the town. The button is hidden where browsers don't allow location (pages not served over HTTPS or localhost).
- The interactive map uses Leaflet and OpenStreetMap tiles, with attribution on the map.
- Radius filtering uses straight-line distance, not route mileage or driving time.

## Visitor counts

Visits and a few actions are counted with [GoatCounter](https://www.goatcounter.com), which uses no cookies and keeps nothing that identifies a visitor. Counts go to `pfral.goatcounter.com`, set by `GOATCOUNTER_CODE` near the top of `app.js`; emptying it turns counting off. The site never counts from `localhost` or other local addresses.

The page sends counts itself rather than loading GoatCounter's script, because that script also sends the page's query string, which holds the place a visitor searched for (`loc`, `lat`, `lon`). Each count carries only the page path or an action name, a title, the screen width, and for page views the site a visitor came from (such as `https://discord.com/`, never the full page address).

Actions are counted at most once per page view, so each shows how many visits did it:

| Count | When |
|---|---|
| `search` | A place is searched for |
| `near-me` | Near me is used |
| `filters-open` | Filters is opened |
| `lqs-only` | LQs only is picked |
| `map-view` | The map view is opened |
| `save` | An event is saved |
| `share` | Share is used |
| `switch-km` / `switch-mi` | The distance unit is switched |
| `play-hub-event` | An event's Play Hub link is clicked, on a card or map popup |
| `directions` | Directions is used, on a card or map popup |
| `calendar` | Calendar is used |

Ad blockers often block GoatCounter, so the numbers undercount real visits.
