const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const EVENTS_FILE = path.join(__dirname, 'events.json');
const PORT = process.env.PORT || 3000;

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// Ensure events.json exists
if (!fs.existsSync(EVENTS_FILE)) {
  fs.writeFileSync(EVENTS_FILE, JSON.stringify([] , null, 2));
}

function readEvents() {
  try {
    const raw = fs.readFileSync(EVENTS_FILE, 'utf8');
    return JSON.parse(raw || '[]');
  } catch (err) {
    console.error('Error reading events file:', err);
    return [];
  }
}

function writeEvents(events) {
  fs.writeFileSync(EVENTS_FILE, JSON.stringify(events, null, 2));
}

// Basic validation for incoming events
function validateEvent(evt) {
  if (!evt || typeof evt !== 'object') return false;
  if (!evt.eventName || typeof evt.eventName !== 'string') return false;
  if (!evt.userId || typeof evt.userId !== 'string') return false;
  if (!evt.platform || typeof evt.platform !== 'string') return false;
  // timestamp optional; will be set server-side if missing
  return true;
}

// POST /track - receive event
app.post('/track', (req, res) => {
  const evt = req.body;
  if (!validateEvent(evt)) {
    return res.status(400).json({ error: 'Invalid event structure. Required: eventName (string), userId (string), platform (string).' });
  }

  const events = readEvents();
  const enriched = {
    eventName: evt.eventName,
    userId: evt.userId,
    platform: evt.platform,
    properties: evt.properties || {},
    timestamp: evt.timestamp ? Number(evt.timestamp) : Date.now()
  };
  events.push(enriched);
  writeEvents(events);
  return res.json({ status: 'ok', savedEvent: enriched });
});

// GET /events - get raw events
app.get('/events', (req, res) => {
  const events = readEvents();
  res.json({ count: events.length, events });
});

// GET /stats - aggregated summary
app.get('/stats', (req, res) => {
  const events = readEvents();
  const totalEvents = events.length;

  const uniqueUsers = new Set();
  const eventsByPlatform = {}; // web/mobile/other
  const eventsCount = {}; // eventName -> count

  events.forEach(e => {
    uniqueUsers.add(e.userId);
    const p = e.platform || 'unknown';
    eventsByPlatform[p] = (eventsByPlatform[p] || 0) + 1;

    const name = e.eventName || 'unknown';
    eventsCount[name] = (eventsCount[name] || 0) + 1;
  });

  // top events (sorted)
  const topEvents = Object.entries(eventsCount)
    .sort((a,b)=> b[1]-a[1])
    .slice(0,10)
    .map(([name, count]) => ({ eventName: name, count }));

  res.json({
    totalEvents,
    uniqueUsers: uniqueUsers.size,
    eventsByPlatform,
    topEvents
  });
});

// GET /export - CSV download of events
app.get('/export', (req, res) => {
  const events = readEvents();
  const header = ['timestamp','userId','platform','eventName','propertiesJSON'];
  const rows = events.map(e => [
    new Date(Number(e.timestamp)).toISOString(),
    `"${String(e.userId).replace(/"/g,'""')}"`,
    `"${String(e.platform).replace(/"/g,'""')}"`,
    `"${String(e.eventName).replace(/"/g,'""')}"`,
    `"${JSON.stringify(e.properties || {}).replace(/"/g,'""')}"`
  ].join(','));

  const csv = [header.join(','), ...rows].join('\n');
  res.setHeader('Content-disposition', 'attachment; filename=events.csv');
  res.set('Content-Type', 'text/csv');
  res.send(csv);
});

// health
app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.listen(PORT, () => {
  console.log(`Analytics engine listening on http://localhost:${PORT}`);
});
