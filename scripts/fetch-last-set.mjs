// Fetches every store that ran a Set Championship in the previous set and writes
// them to last-set.json, so the site can say how many of those stores have
// listed one for the current set.
//
// Usage: node scripts/fetch-last-set.mjs [output path]   (default: last-set.json)
//
// Run this once when a new set's Set Championships start, after updating
// PREVIOUS_SET below, and commit the file. A finished set's events don't change,
// so the regular 30-minute refresh doesn't fetch them again.

import { writeFile } from 'node:fs/promises';

const API_BASE = 'https://api.cloudflare.ravensburgerplay.com/hydraproxy/api/v2';
// The set whose Set Championships came before the ones the site lists now. Play Hub
// gives each set's Set Championships their own template. To find the ID for a
// finished set, search past events by name (for example "Set Championship" with
// display_statuses=past) and read the event_configuration_template of that set's events.
const PREVIOUS_SET = {
  name: 'Attack of the Vine!',
  templateId: '81cf85bd-5d82-4aa3-9792-a7adbded0cd1',
};
// Play Hub's pages aren't in a stable order, so paging through all of a set's events
// returns some twice and skips others. Instead the time range is split in half until
// each piece fits on one page, and every piece is fetched as a single page.
const PAGE_SIZE = 250; // the most Play Hub returns on one page
const RANGE = ['2023-01-01T00:00:00Z', '2030-01-01T00:00:00Z']; // wide enough for any set
const MAX_REQUESTS = 400; // safety stop
const DELAY_MS = 300; // pause between requests, to go easy on the API

const output = process.argv[2] || 'last-set.json';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function getJson(url) {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url, { headers: { Accept: 'application/json' } });
    if (response.ok) return response.json();
    if (attempt >= 3 || response.status < 500) {
      throw new Error(`Play Hub returned ${response.status} ${response.statusText} for ${url}`);
    }
    await sleep(2000 * attempt);
  }
}

function eventParams(after, before) {
  return new URLSearchParams({
    game_slug: 'disney-lorcana',
    event_configuration_template_id: PREVIOUS_SET.templateId,
    start_date_after: new Date(after).toISOString(),
    start_date_before: new Date(before).toISOString(),
    page_size: String(PAGE_SIZE),
  });
}

async function main() {
  const byId = new Map(); // the date filters include both ends, so pieces can overlap
  const pending = [[Date.parse(RANGE[0]), Date.parse(RANGE[1])]];
  let requests = 0;
  while (pending.length) {
    if (++requests > MAX_REQUESTS) throw new Error('Too many requests; stopping.');
    const [after, before] = pending.pop();
    const data = await getJson(API_BASE + '/events/?' + eventParams(after, before));
    const count = Number(data.count ?? data.total ?? 0);
    if (count > PAGE_SIZE && before - after > 60_000) {
      const middle = Math.floor((after + before) / 2);
      pending.push([middle, before], [after, middle]);
    } else {
      if (count > PAGE_SIZE) throw new Error(`${count} events start in one minute; can't split further.`);
      for (const event of data.results || []) byId.set(event.id, event);
    }
    await sleep(DELAY_MS);
  }
  const raw = [...byId.values()];

  // Check against the set's total from one unfiltered request.
  const totalParams = eventParams(RANGE[0], RANGE[1]);
  totalParams.set('page_size', '1');
  const total = Number((await getJson(API_BASE + '/events/?' + totalParams)).count);
  console.log(`${PREVIOUS_SET.name}: ${raw.length} of ${total} events in ${requests} requests`);
  if (raw.length < total) throw new Error(`Only got ${raw.length} of ${total} events; not writing the file.`);

  // One entry per store: [Play Hub store ID, latitude, longitude].
  const stores = new Map();
  for (const event of raw) {
    const store = event.store || {};
    if (event.event_is_online || event.is_test_event || event.is_template || !store.id) continue;
    const coordinates = event.coordinates?.coordinates || [];
    const lat = Number(event.latitude ?? store.latitude ?? coordinates[1]);
    const lon = Number(event.longitude ?? store.longitude ?? coordinates[0]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    stores.set(store.id, [store.id, Math.round(lat * 1e4) / 1e4, Math.round(lon * 1e4) / 1e4]);
  }
  if (stores.size === 0) throw new Error('No stores found; not writing the file.');

  const file = { set: PREVIOUS_SET.name, generatedAt: new Date().toISOString(), count: stores.size, stores: [...stores.values()] };
  await writeFile(output, JSON.stringify(file));
  console.log(`Wrote ${stores.size} stores to ${output}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
