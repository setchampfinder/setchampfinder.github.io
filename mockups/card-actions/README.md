# Directions and Add to calendar on event cards

Paused Dec 21, 2026. Mockups only: none of this is built. Most visitors are on phones, so the question was how to fit both buttons on the card.

- `now.png`: the card today
- `a.png`: **Action bar.** Directions, Calendar and Save in a row along the bottom of every card. The heart moves into the row. About 46px taller per card. Claude's recommendation.
- `b.png`: **Button pills.** Slightly shorter than A, but crowded.
- `c.png`: **Show on tap.** Cards stay as they are; tapping one opens A's action bar on it. Shortest list, but less discoverable.

No layout has been chosen yet.

## Planned behaviour

- Directions opens Apple Maps on iPhones and Google Maps elsewhere. It should also go in the map popup.
- Calendar downloads an .ics file with the venue, the start time in the event's time zone, and the Play Hub link.
- Play Hub keeps its tag in the card's top-right corner.

## Seeing the mockups again

Serve the site locally, search for a place, set `window.__variant` to `'a'`, `'b'` or `'c'` in the browser console, then paste in `mockup.js`. It only restyles the cards on screen; the buttons do nothing.
