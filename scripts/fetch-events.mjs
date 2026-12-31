// Fetches every upcoming Disney Lorcana Set Championship, regular and Local
// Qualifier (LQ), from Ravensburger Play Hub and writes a compact snapshot for
// the site to read.
//
// Usage: node scripts/fetch-events.mjs [output path]   (default: events.json)
//
// It also writes a calendar file for each event, cal/<event id>.ics, in the same
// folder as the snapshot, for the cards' Calendar button.
//
// Play Hub only allows browsers on its own site to call its API, so the public
// site can't fetch it directly. This runs on a schedule in GitHub Actions instead:
// about 70 to 100 requests every 30 minutes, however many people visit the site.

import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const API_BASE = 'https://api.cloudflare.ravensburgerplay.com/hydraproxy/api/v2';
// Play Hub marks Set Championships by the template each event is made from (an
// event's event_configuration_template), not by its name, which stores choose.
// Template ID for regular Set Championships.
const SET_CHAMP_TEMPLATE_ID = 'b6f02bc3-b546-4672-94e3-d1e7d5d075a3';
// Template ID for Local Qualifier (LQ) Set Championships. LQs follow the same
// dates and rules as other Set Championships, with different prizing, at stores
// selected to run one.
const LQ_TEMPLATE_ID = '5cefb083-2816-423d-826a-f1657cc7024a';
// Play Hub's pages aren't in a stable order, so paging through many events returns
// some twice and skips others (44 of 2,915 were missing in Dec 2026). Instead the
// date range is split in half until each piece fits on one page.
const PAGE_SIZE = 250; // the most Play Hub returns on one page
const RANGE_START = '2023-01-01T00:00:00Z'; // earlier than any set's events
const RANGE_END = '2030-01-01T00:00:00Z'; // later than any listed event
const MAX_REQUESTS = 400; // safety stop, per template
const DELAY_MS = 300; // pause between requests, to go easy on the API

const output = process.argv[2] || 'events.json';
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

// Every template ID behind Play Hub's own "Drivable Set Championships" quick
// filter (on Dec 11, 2026: the regular and LQ templates), plus the two known IDs
// in case the filter is missing, renamed or drops one.
async function getChampionshipTemplateIds() {
  const ids = new Set([SET_CHAMP_TEMPLATE_ID, LQ_TEMPLATE_ID]);
  try {
    const filters = await getJson(API_BASE + '/events/quick-filters/?game_slug=disney-lorcana');
    const config = filters.find((item) => item.name === 'Drivable Set Championships')?.filter_config;
    if (!config) console.warn('Quick filter not found; using the known template IDs.');
    const listed = [...(config?.eventConfigurationTemplateIds || []), config?.eventConfigurationTemplateId].filter(Boolean);
    for (const id of listed) {
      if (!ids.has(id)) console.warn(`The quick filter lists a new template, ${id}; fetching it as regular Set Championships.`);
      ids.add(id);
    }
  } catch (error) {
    console.warn('Could not read quick filters; using the known template IDs.', error.message);
  }
  return [...ids];
}

const templateName = (id) =>
  id === LQ_TEMPLATE_ID ? 'LQ Set Championship' : id === SET_CHAMP_TEMPLATE_ID ? 'Set Championship' : 'Template ' + id;

function startOfTodayUtc() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString();
}

// Keeps only what the page shows. Returns null for events it can't place on a map.
function normalizeEvent(raw) {
  if (raw.event_is_online || raw.is_test_event || raw.is_template) return null;
  const store = raw.store || {};
  const coordinates = raw.coordinates?.coordinates || [];
  const lat = Number(raw.latitude ?? store.latitude ?? coordinates[1]);
  const lon = Number(raw.longitude ?? store.longitude ?? coordinates[0]);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || !raw.start_datetime) return null;

  return {
    id: raw.id,
    storeId: store.id ?? null, // matches stores in last-set.json
    title: raw.name || 'Set Championship',
    venue: store.name || 'Event venue',
    city: [store.city, store.state, store.country].filter(Boolean).join(', '),
    date: raw.start_datetime,
    timezone: raw.timezone || null,
    costCents: Number(raw.cost_in_cents) || 0,
    currency: raw.currency || 'USD',
    registered: raw.registered_user_count ?? raw.starting_player_count ?? 0,
    capacity: raw.capacity || null,
    // Stores can close registration before the event is full. Open events leave it out.
    ...(raw.settings?.event_lifecycle_status === 'REGISTRATION_CLOSED' ? { closed: true } : {}),
    lat: Math.round(lat * 1e5) / 1e5,
    lon: Math.round(lon * 1e5) / 1e5,
    ...(raw.event_configuration_template === LQ_TEMPLATE_ID ? { type: 'lq' } : {}), // regular events leave it out
  };
}

// Every event made from one template that starts in a date range: upcoming ones only,
// or, with a null status, whatever their status (finished ones included).
async function fetchTemplate(templateId, name, rangeStart, rangeEnd, status = 'upcoming') {
  const params = (after, before) =>
    new URLSearchParams({
      game_slug: 'disney-lorcana',
      ...(status ? { display_statuses: status } : {}),
      start_date_after: new Date(after).toISOString(),
      start_date_before: new Date(before).toISOString(),
      event_configuration_template_id: templateId,
      page_size: String(PAGE_SIZE),
    });

  const byId = new Map(); // the date filters include both ends, so pieces can overlap
  const pending = [[Date.parse(rangeStart), Date.parse(rangeEnd)]];
  let total = null;
  let requests = 0;
  while (pending.length) {
    if (++requests > MAX_REQUESTS) throw new Error(`Too many requests for ${name} events; not writing a snapshot.`);
    const [after, before] = pending.pop();
    const data = await getJson(API_BASE + '/events/?' + params(after, before));
    const count = Number(data.count ?? data.total ?? 0);
    total ??= count; // the first request covers the whole range
    if (count > PAGE_SIZE && before - after > 60_000) {
      const middle = Math.floor((after + before) / 2);
      pending.push([middle, before], [after, middle]);
    } else {
      if (count > PAGE_SIZE) throw new Error(`${count} ${name} events start in one minute; can't split further.`);
      for (const event of data.results || []) byId.set(event.id, event);
    }
    await sleep(DELAY_MS);
  }
  const raw = [...byId.values()];
  console.log(`${name}: ${raw.length} / ${total} events in ${requests} requests`);
  // Refuse to publish a badly short snapshot; the last good one stays live.
  if (raw.length < total * 0.9) throw new Error(`Only got ${raw.length} of ${total} ${name} events; not writing a snapshot.`);
  return raw;
}

// ---------------------------------------------------------------------------
// Calendar files
// ---------------------------------------------------------------------------
// One .ics file per event. Served as plain files, they open straight into the
// Calendar app on iPhones, which a file made in the browser doesn't reliably do.

const PLAY_HUB_EVENTS = 'https://tcg.ravensburgerplay.com/events/';
// Play Hub's end times are estimates (always 10 hours after the start), so calendar
// entries use a typical Set Championship length instead, and say it's approximate.
const CALENDAR_HOURS = 6;

const icsDate = (date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const icsText = (text) => String(text).replace(/[\\;,]/g, (c) => '\\' + c).replace(/\r?\n/g, '\\n');

// Lines longer than 75 bytes are folded onto continuation lines, as the format requires.
function foldLine(line) {
  const parts = [];
  let current = '';
  for (const char of line) {
    const limit = parts.length ? 74 : 75; // continuation lines start with a space
    if (Buffer.byteLength(current + char) > limit) {
      parts.push(current);
      current = '';
    }
    current += char;
  }
  parts.push(current);
  return parts.join('\r\n ');
}

function calendarFile(raw, event) {
  const start = new Date(raw.start_datetime);
  const end = new Date(start.getTime() + CALENDAR_HOURS * 3600 * 1000);
  const address = String(raw.event_address_override || raw.full_address || '').split(/\s*\n\s*/).filter(Boolean).join(', ');
  const url = PLAY_HUB_EVENTS + event.id;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Set Champ Finder//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    'UID:playhub-' + event.id + '@set-champ-finder',
    'DTSTAMP:' + icsDate(new Date()),
    'DTSTART:' + icsDate(start),
    'DTEND:' + icsDate(end),
    'SUMMARY:' + icsText(event.title),
    'LOCATION:' + icsText([event.venue, address || event.city].join(', ')),
    'GEO:' + event.lat + ';' + event.lon,
    'DESCRIPTION:' + icsText(
      (event.type === 'lq' ? 'Local Qualifier Set Championship' : 'Set Championship') + ' at ' + event.venue + '.\n' +
      'The end time is approximate. Check the details and register on Play Hub: ' + url
    ),
    'URL:' + url,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map(foldLine).join('\r\n') + '\r\n';
}

async function writeCalendarFiles(folder, raw, events) {
  const rawById = new Map(raw.map((item) => [item.id, item]));
  await rm(folder, { recursive: true, force: true }); // drop files for events that are gone
  await mkdir(folder, { recursive: true });
  await Promise.all(events.map((event) => writeFile(join(folder, event.id + '.ics'), calendarFile(rawById.get(event.id), event))));
  console.log(`Wrote ${events.length} calendar files to ${folder}`);
}

// Stores whose Set Championship this set has already started or finished, one entry
// each: [Play Hub store ID, latitude, longitude]. Those events leave the upcoming list,
// but the page still counts their stores as having listed one.
function startedStores(raw) {
  const stores = new Map();
  for (const event of raw.map(normalizeEvent)) {
    if (event?.storeId) stores.set(event.storeId, [event.storeId, event.lat, event.lon]);
  }
  return [...stores.values()];
}

async function main() {
  const raw = [];
  const started = [];
  const now = new Date().toISOString();
  for (const id of await getChampionshipTemplateIds()) {
    raw.push(...(await fetchTemplate(id, templateName(id), startOfTodayUtc(), RANGE_END)));
    started.push(...(await fetchTemplate(id, templateName(id) + ' (already started)', RANGE_START, now, null)));
  }

  const seen = new Set();
  const events = raw
    .map(normalizeEvent)
    .filter((event) => event && !seen.has(event.id) && seen.add(event.id))
    .sort((a, b) => a.date.localeCompare(b.date));

  if (events.length === 0) throw new Error('Play Hub returned no events; not writing a snapshot.');

  const snapshot = {
    generatedAt: new Date().toISOString(),
    source: 'Ravensburger Play Hub',
    count: events.length,
    events,
    startedStores: startedStores(started),
  };
  await writeFile(output, JSON.stringify(snapshot));
  console.log(`Wrote ${events.length} events and ${snapshot.startedStores.length} stores with a started event to ${output}`);
  await writeCalendarFiles(join(dirname(output), 'cal'), raw, events);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
