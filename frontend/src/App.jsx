import { useCallback, useEffect, useState } from 'react';

const API = import.meta.env.VITE_API_URL || '';

function statusClass(status = '') {
  return status.toLowerCase().replaceAll(' ', '-');
}

function BusCard({ bus }) {
  const occupancy = bus.occupancy;
  return (
    <article className="bus-card">
      <div className="card-heading">
        <div>
          <p className="eyebrow">BUS ID</p>
          <h2>{bus.busId}</h2>
        </div>
        <span className={`status ${statusClass(occupancy?.status)}`}>
          {occupancy?.status || 'Occupancy unavailable'}
        </span>
      </div>
      <p className="trip">Trip <strong>{bus.tripId}</strong></p>
      <div className="seat-counts">
        <div><strong>{occupancy?.occupiedSeats ?? '—'}</strong><span>Occupied</span></div>
        <div><strong>{occupancy?.availableSeats ?? '—'}</strong><span>Available</span></div>
        <div><strong>{occupancy?.totalSeats ?? '—'}</strong><span>Total seats</span></div>
      </div>
      <div className="progress-label"><span>Occupancy</span><strong>{occupancy ? `${occupancy.occupancyPercent}%` : '—'}</strong></div>
      <div className="progress"><span style={{ width: `${Math.min(100, occupancy?.occupancyPercent || 0)}%` }} /></div>
      <div className="location">
        <span className={`dot ${bus.gps ? 'online' : ''}`} />
        <span>{bus.gps ? `${bus.gps.latitude.toFixed(4)}, ${bus.gps.longitude.toFixed(4)}` : 'GPS unavailable'}</span>
        <span className="source">{bus.occupancySource === 'BOOKING_FALLBACK' ? 'Booking fallback' : bus.gpsSource === 'SAMPLE_DATA' ? 'Sample GPS' : bus.gpsSource === 'GPS_UPDATE' ? 'GPS update received' : 'Waiting for data'}</span>
      </div>
    </article>
  );
}

export default function App() {
  const [buses, setBuses] = useState([]);
  const [error, setError] = useState('');
  const [updated, setUpdated] = useState(null);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(`${API}/api/buses`);
      if (!response.ok) throw new Error(`Backend returned ${response.status}`);
      setBuses(await response.json());
      setUpdated(new Date());
      setError('');
    } catch {
      setError('Could not connect to the backend. Start the Node server on port 4000.');
    }
  }, []);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 20000);
    return () => clearInterval(timer);
  }, [refresh]);

  return (
    <main className="page">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="CoU Bus home"><span className="brand-mark">C</span><span>CoU <b>Transit</b></span></a>
        <span className="live-pill"><i /> LIVE BUS VIEW</span>
      </header>
      <section className="intro" id="top">
        <p className="eyebrow">COMILLA UNIVERSITY · BUS TRACKER</p>
        <h1>Know before<br />you <em>ride.</em></h1>
        <p className="subhead">Live bus locations and seat availability, all in one place.</p>
        <div className="refresh-row"><span className="refresh-dot" /> Auto-refreshes every 20 seconds{updated && <span> · Updated {updated.toLocaleTimeString()}</span>}</div>
      </section>
      {error && <div className="error" role="alert">{error}</div>}
      {!error && buses.length === 0 && <p className="empty">Loading bus information…</p>}
      <section className="bus-grid" aria-label="Bus occupancy list">
        {buses.map((bus) => <BusCard key={`${bus.busId}-${bus.tripId}`} bus={bus} />)}
      </section>
      <footer>GPS can be unavailable during a trip. When it is, occupancy uses booking data.</footer>
    </main>
  );
}
