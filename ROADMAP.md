# Roadmap

Planned improvements to Set Champ Finder, most important first within each section. Move items between sections to change priorities. When something ships, tick it and move it to **Done** with the date.

## Up next

_Nothing picked yet._

## Before promoting the site

_Nothing left._

## Later

- [ ] **Group the list by date.** Headings like "This Saturday, Dec 13" to make the list easier to scan.
- [ ] **Group map pins when zoomed out** (marker clustering), for wide searches around big cities.
- [ ] **Better support outside the US.** ZIP lookup is US-only: check that Canadian and UK postcodes (like "M5V 2T6", "SW1A 1AA") find the right place.
- [ ] **Searchable roster for each event.** See who's registered, and search by player name. First check whether Play Hub makes registration lists available, and whether showing players' names on another site is appropriate.
- [ ] **Mark new events** added since the player's last visit.
- [ ] **Driving time instead of straight-line distance.** Needs a routing service; only if players ask for it.

## Done

- [x] **Saved events stay visible outside the radius** — Jan 2, 2027. The Saved view shows every upcoming saved event, whatever the radius and filters, in date order. Far ones say "Outside your 50 mi search", and the map zooms out to fit them. Chosen from two mockups.
- [x] **Final intro illustration** — Jan 2, 2027. Kept the road trip drawing (`art/intro-many-stops.svg`). Alternates stay in `art/alternates/`.
- [x] **Preview card for shared links and a tab icon** — Jan 1, 2027. Links shared in Discord, iMessage or Facebook show a title, description and picture with sample events. The browser tab and phone home screen show the diamond logo.
- [x] **Less above the results** — Jan 1, 2027. The returning stores note moved below the event list and opens with "Don't see one that works?", and the "Updated" note is one plain line instead of a box. The first event sits about 130 pixels higher on phones. The orange out-of-date warning and the purple LQ note stay above the results.
- [x] **Open spots only** — Jan 1, 2027. A switch above the results hides full events and ones with registration closed, from the list and the map, and says how many that is. Chosen from three mockups. Off to start with, remembered on the device and carried in links (`open=1`). Saved view ignores it, so saved events never vanish when they fill up.
- [x] **Returning stores count keeps finished events** — Dec 31, 2026. The count only looked at upcoming events, so stores would have dropped out as their Set Champs were played (35 of 53 around Northwood, NH would have read 0 of 53 by Jan 25). The refresh now also records stores whose event has already started.
- [x] **Closed registration shown on cards** — Dec 26, 2026. A player reported an LQ in Ocala, FL showing "12 / 32 spots" when the store had closed registration on Play Hub. On Dec 23, 245 of 3,065 upcoming events looked open here but weren't. Their badge is now grey with a lock: "Closed · 12 registered". Full events stay red.
- [x] **Directions and Add to calendar** — Dec 23, 2026. An action bar along the bottom of each card with Directions, Calendar and Save (the heart moved into the bar and reads "Saved" when on), chosen from three phone mockups. Directions opens Apple Maps on iPhones and iPads and Google Maps elsewhere, and map popups have a Directions link. Calendar opens a Google Calendar entry on Android and the event's .ics file elsewhere; the fetch script writes one per event into `cal/`. Entries run 6 hours, since Play Hub's end times are estimates.
- [x] **LQs outside the US** — Dec 21, 2026. Canadian LQs started appearing on Play Hub around Dec 15, using the same template as US ones, so the site already showed them (including Winnipeg and Dauphin). Of 381 LQs: US 266, Belgium 36, Canada 26, Netherlands 24, Germany 22, Switzerland 6, Austria 1. The note above the results and the About LQ Set Champs section no longer say LQs are marked only in the US. Event names aren't reliable: about 40 French events say "Qualifier" but use the regular template, as does one in Halifax.
- [x] **No more missing events** — Dec 17, 2026. Play Hub's result pages aren't in a stable order, so paging through them skipped some events and returned others twice. The site was missing 36–44 public Set Champs out of about 2,900, and `last-set.json` was missing 100 of last set's 3,727 stores. Both fetch scripts now split the date range until each piece fits on one page (see README, Event data).
- [x] **Visitor counts** — Dec 13, 2026. GoatCounter at pfral.goatcounter.com counts page views plus searches, Near me, Filters, LQs only, the map view, saves, shares, mi/km switches and opening an event on Play Hub, each at most once per visit. No cookies, and no searched places are sent (the site sends counts itself instead of using GoatCounter's script). See README, Visitor counts.
- [x] **Returning stores** — Dec 12, 2026. A green note above the results with a calendar-check icon: "15 of 24 stores in range that ran a Set Champ last set (Attack of the Vine!) have listed one so far. Plus 2 stores that didn’t run one last set." Worldwide on Dec 12, 61% of last set's stores had listed one. Last set's stores live in the committed `last-set.json`; update it with `scripts/fetch-last-set.mjs` when each new set's Set Champs start.
- [x] **LQ note for players outside the US** — Dec 12, 2026. Play Hub marks LQ Set Champs only in the US (all 235 LQs in the data are US events); in the UK, any Set Championship with more than 10 players registered reportedly counts toward a Local Qualifier invite, and other countries have no details yet. A purple note above the results explains this when the nearest event is outside the US and no LQs are in range, and an "About LQ Set Champs" section above the footer covers each country with a "Last checked" date. Update that section as Ravensburger announces more.
- [x] **Miles or kilometres** — Dec 12, 2026. A mi / km switch beside the travel radius in Filters. The default follows the browser's region (miles in the US and UK, km elsewhere), the choice is remembered on the device, and share links carry it (`&unit=km`) unless the visitor has picked their own. In km the radius runs 15–800 in steps of 5, and the chip, results line, card distances, map popups and share text all follow the unit.
- [x] **Clearer event cards** — Dec 12, 2026. The date tile shows the weekday (SAT 9 JAN). The spots count ("12 / 40 spots") is a coloured badge: green, orange when a quarter or fewer spots are left (or 3 or fewer), red when full. A small "Play Hub ↗" tag replaces the bare arrow, and it and the heart have larger tap areas. Larger card text and a shorter intro on phones, a darker keyboard focus outline, and a shorter freshness note. Find events now closes the filter panel.
- [x] **Reliable refresh and a stale-data warning** — Dec 11, 2026. GitHub's own 30-minute schedule ran once in a day, so listings went 7 hours stale and new events (like an LQ in Nashua, NH) were missing. An external timer at cron-job.org now starts the refresh every 30 minutes, with GitHub's schedule kept as a backup. The note above the results shows how old the listings are and turns orange past 2 hours.
- [x] **Set Champs picked by every template in Play Hub's filter** — Dec 11, 2026. The fetch already picked events by template, not name; it now uses every template ID behind Play Hub's "Drivable Set Championships" filter instead of only the first, with the two known IDs as a fallback. A scan of all upcoming events found no official Set Champs on other templates.
- [x] **LQ Set Championships** — Dec 10, 2026. Local Qualifier Set Champs are fetched alongside regular ones (Play Hub template `5cefb083-2816-423d-826a-f1657cc7024a`, read from each event's `event_configuration_template`). They have a purple label, card edge, date tile and map pin, and an Event type filter (All / Set Champs / LQs only, with counts) that works in links and the remembered search. Possible follow-up: show LQ prize details if Play Hub provides them.
- [x] **Dark mode** — Dec 10, 2026. Kept the Forest colours (after comparing three palettes) and added a dark version. It follows the device's light/dark setting, and a sun/moon button in the header overrides it, remembered on the device. The map keeps its normal colours, dimmed slightly, and the intro illustration has a dark version. All colours now live in named theme colours at the top of `styles.css`.
- [x] **Larger, clearer text on phones** — Dec 10, 2026. No text below 11px (it went down to 8px), darker grey text throughout, and card titles, venues and details wrap on phones and tablets instead of being cut off. The phone toolbar fits on one line and the map popup fits the screen.
- [x] **No default city, and remember the last search** — Dec 10, 2026. First visits start with an empty search box, a prompt, and a zoomed-out US map with no pins; returning visitors open to their last search, stored only on their device.

- [x] **Filters panel with weekend and skip-day filters** — Dec 10, 2026. One Filters button holds the travel radius, weekend buttons (several can be picked, built from the event data) and Skip days; chips under the search box show what's set and open or close the panel. A bottom sheet on phones. Larger, darker text in the search area.

- [x] **Shareable links and Share button** — Dec 10, 2026
- [x] **Keep the scheduled data refresh from switching itself off** (weekly keepalive) — Dec 9, 2026. Failed-run emails depend on GitHub notification settings.
- [x] **Town suggestions while typing in the location box** — Dec 9, 2026
- [x] **"Near me" location button and ZIP code search fix** — Dec 9, 2026
- [x] **Event list refreshed every 30 minutes**, published as a snapshot so the site can be public — Dec 9, 2026
- [x] **Event times shown in the venue's time zone**
- [x] **Saved events** (♡ and the Saved toggle)
