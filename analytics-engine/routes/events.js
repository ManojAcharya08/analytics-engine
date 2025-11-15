const express = require('express');
const fs = require('fs');
const path = require('path');

const router = express.Router();
const EVENTS_FILE = path.join(__dirname, '..', 'events.json');

function readEvents() {
  return JSON.parse(fs.readFileSync(EVENTS_FILE, 'utf8') || '[]');
}

function writeEvents(events) {
  fs.writeFileSync(EVENTS_FILE, JSON.stringify(events, null, 2));
}

router.post('/track', (req, res) => {
  const evt = req.body;

  if (!evt.eventName || !evt.userId || !evt.platform) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const events = readEvents();
  evt.timestamp = evt.timestamp || Date.now();
  events.push(evt);
  writeEvents(events);

  res.json({ status: 'ok', savedEvent: evt });
});

router.get('/events', (req, res) => {
  const events = readEvents();
  res.json({ count: events.length, events });
});

router.get('/stats', (req, res) => {
  const events = readEvents();
  const totalEvents = events.length;

  const users = new Set();
  const platformCount = {};
  const eventCount = {};

  events.forEach(e => {
    users.add(e.userId);
    platformCount[e.platform] = (platformCount[e.platform] || 0) + 1;
    eventCount[e.eventName] = (eventCount[e.eventName] || 0) + 1;
  });

  res.json({
    totalEvents,
    uniqueUsers: users.size,
    eventsByPlatform: platformCount,
    eventCounts: eventCount
  });
});

module.exports = router;
