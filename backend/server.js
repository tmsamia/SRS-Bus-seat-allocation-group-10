import { createServer } from 'node:http';

const PORT = Number(process.env.PORT || 4000);
const GPS_MAX_AGE_MS = Number(process.env.GPS_MAX_AGE_SECONDS || 90) * 1000;
const allowedOrigins = new Set(['http://localhost:5173', 'http://127.0.0.1:5173']);

const keyOf = (busId, tripId) => `${busId.trim()}::${tripId.trim()}`;
const gpsByTrip = new Map();
const occupancyByTrip = new Map();

// Dummy records let the frontend run before the CoU tracker and other groups' APIs are ready.
const now = new Date().toISOString();
gpsByTrip.set(keyOf('COU-101', 'TRIP-AM-01'), {
  busId: 'COU-101', tripId: 'TRIP-AM-01', latitude: 23.4607, longitude: 91.1809,
  recordedAt: now, sampleData: true,
});
occupancyByTrip.set(keyOf('COU-101', 'TRIP-AM-01'), {
  live: { totalSeats: 40, occupiedSeats: 18, availableSeats: 22, occupancyPercent: 45, status: 'Available' },
  booking: { totalSeats: 40, occupiedSeats: 24, availableSeats: 16, occupancyPercent: 60, status: 'Available' },
});
occupancyByTrip.set(keyOf('COU-102', 'TRIP-AM-01'), {
  booking: { totalSeats: 40, occupiedSeats: 34, availableSeats: 6, occupancyPercent: 85, status: 'Nearly Full' },
});

function sendJson(response, status, data) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(data));
}

function validateId(value, field) {
  if (typeof value !== 'string' || !value.trim() || value.length > 100) {
    throw new Error(`${field} must be a non-empty string (max 100 characters)`);
  }
  return value.trim();
}

function validateOccupancy(record) {
  const fields = ['totalSeats', 'occupiedSeats', 'availableSeats', 'occupancyPercent'];
  for (const field of fields) {
    if (typeof record[field] !== 'number' || !Number.isFinite(record[field])) {
      throw new Error(`${field} must be a finite number`);
    }
  }
  if (!Number.isInteger(record.totalSeats) || !Number.isInteger(record.occupiedSeats)
      || !Number.isInteger(record.availableSeats) || record.totalSeats < 0
      || record.occupiedSeats < 0 || record.availableSeats < 0
      || record.occupiedSeats + record.availableSeats !== record.totalSeats) {
    throw new Error('Seat counts are inconsistent');
  }
  if (record.occupancyPercent < 0 || record.occupancyPercent > 100) {
    throw new Error('occupancyPercent must be between 0 and 100');
  }
  if (typeof record.status !== 'string' || !record.status.trim()) {
    throw new Error('status is required');
  }
  return {
    totalSeats: record.totalSeats,
    occupiedSeats: record.occupiedSeats,
    availableSeats: record.availableSeats,
    occupancyPercent: record.occupancyPercent,
    status: record.status.trim(),
  };
}

function makeLiveView(busId, tripId) {
  const key = keyOf(busId, tripId);
  const gps = gpsByTrip.get(key);
  const gpsIsFresh = gps && Date.now() - Date.parse(gps.recordedAt) <= GPS_MAX_AGE_MS
    && Date.parse(gps.recordedAt) <= Date.now();
  const occupancySet = occupancyByTrip.get(key);
  const occupancySource = gpsIsFresh ? 'LIVE_TRACKER' : 'BOOKING_FALLBACK';
  return {
    busId,
    tripId,
    gps: gpsIsFresh ? gps : null,
    gpsSource: gpsIsFresh ? (gps.sampleData ? 'SAMPLE_DATA' : 'GPS_UPDATE') : 'UNAVAILABLE',
    occupancy: occupancySet?.[gpsIsFresh ? 'live' : 'booking'] ?? null,
    occupancySource: occupancySet?.[gpsIsFresh ? 'live' : 'booking'] ? occupancySource : 'UNAVAILABLE',
    updatedAt: new Date().toISOString(),
  };
}

async function readJson(request) {
  let body = '';
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 1_000_000) throw new Error('Request body is too large');
  }
  try {
    return JSON.parse(body);
  } catch {
    throw new Error('Request body must be valid JSON');
  }
}

const server = createServer(async (request, response) => {
  const origin = request.headers.origin;
  if (allowedOrigins.has(origin)) {
    response.setHeader('Access-Control-Allow-Origin', origin);
    response.setHeader('Vary', 'Origin');
  }
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (request.method === 'OPTIONS') {
    response.writeHead(204).end();
    return;
  }

  const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
  try {
    if (request.method === 'GET' && url.pathname === '/api/health') {
      sendJson(response, 200, { status: 'ok' });
      return;
    }

    if (request.method === 'GET' && url.pathname === '/api/buses') {
      const views = [...new Set([...gpsByTrip.keys(), ...occupancyByTrip.keys()])]
        .map((key) => key.split('::'))
        .map(([busId, tripId]) => makeLiveView(busId, tripId));
      sendJson(response, 200, views);
      return;
    }

    if (request.method === 'GET' && url.pathname.startsWith('/api/buses/')) {
      const parts = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
      if (parts.length !== 5 || parts[0] !== 'api' || parts[1] !== 'buses' || parts[3] !== 'trips') {
        sendJson(response, 404, { error: 'Route not found' });
        return;
      }
      const busId = validateId(parts[2], 'busId');
      const tripId = validateId(parts[4], 'tripId');
      sendJson(response, 200, makeLiveView(busId, tripId));
      return;
    }

    if (request.method === 'POST' && url.pathname === '/api/gps') {
      const body = await readJson(request);
      const busId = validateId(body.busId, 'busId');
      const tripId = validateId(body.tripId, 'tripId');
      if (typeof body.latitude !== 'number' || !Number.isFinite(body.latitude)
          || body.latitude < -90 || body.latitude > 90) {
        throw new Error('latitude must be a number between -90 and 90');
      }
      if (typeof body.longitude !== 'number' || !Number.isFinite(body.longitude)
          || body.longitude < -180 || body.longitude > 180) {
        throw new Error('longitude must be a number between -180 and 180');
      }
      const recordedAt = body.recordedAt === undefined ? new Date().toISOString() : body.recordedAt;
      if (typeof recordedAt !== 'string' || !Number.isFinite(Date.parse(recordedAt))) {
        throw new Error('recordedAt must be a valid date-time string');
      }
      const key = keyOf(busId, tripId);
      const previous = gpsByTrip.get(key);
      if (!previous || Date.parse(recordedAt) > Date.parse(previous.recordedAt)) {
        gpsByTrip.set(key, {
          busId, tripId, latitude: body.latitude, longitude: body.longitude, recordedAt,
          sampleData: body.source === 'sample',
        });
      }
      sendJson(response, 202, { accepted: true, view: makeLiveView(busId, tripId) });
      return;
    }

    if (request.method === 'POST' && url.pathname === '/api/occupancy') {
      const body = await readJson(request);
      const busId = validateId(body.busId, 'busId');
      const tripId = validateId(body.tripId, 'tripId');
      if (!['live', 'booking'].includes(body.source)) {
        throw new Error('source must be "live" or "booking"');
      }
      const record = validateOccupancy(body);
      const key = keyOf(busId, tripId);
      const previous = occupancyByTrip.get(key) || {};
      occupancyByTrip.set(key, { ...previous, [body.source]: record });
      sendJson(response, 202, { accepted: true, view: makeLiveView(busId, tripId) });
      return;
    }

    sendJson(response, 404, { error: 'Route not found' });
  } catch (error) {
    sendJson(response, 400, { error: error.message || 'Invalid request' });
  }
});

server.listen(PORT, '127.0.0.1', () => console.log(`CoU GPS backend listening on http://localhost:${PORT}`));
