import { useCallback, useEffect, useState } from 'react';

const API = import.meta.env.VITE_API_URL || '';
const FILTERS = ['ALL', 'Available', 'Nearly Full', 'Full'];

function statusClass(status = '') {
  return status.toLowerCase().replaceAll(' ', '-');
}

function BusCard({ bus }) {
  const occupancy = bus.occupancy ?? null;
  const percentage = occupancy?.occupancyPercent ?? 0;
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
        <div><strong>{occupancy?.totalSeats ?? '—'}</strong><span>Total seats</span></div>
        <div><strong>{occupancy?.occupiedSeats ?? '—'}</strong><span>Occupied</span></div>
        <div><strong>{occupancy?.availableSeats ?? '—'}</strong><span>Available</span></div>
      </div>
      <div className="progress-label"><span>Occupancy</span><strong>{occupancy ? `${percentage}%` : '—'}</strong></div>
      <div
        className={`progress ${statusClass(occupancy?.status)}`}
        role={occupancy ? 'progressbar' : undefined}
        aria-label={`${bus.busId} seat occupancy`}
        aria-valuemin="0"
        aria-valuemax="100"
        aria-valuenow={occupancy ? Math.min(100, percentage) : undefined}
      >
        <span style={{ width: `${Math.min(100, percentage)}%` }} />
      </div>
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
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const response = await fetch(`${API}/api/buses`);
      if (!response.ok) throw new Error(`Backend returned ${response.status}`);
      const payload = await response.json();
      if (!Array.isArray(payload)) throw new Error('Backend returned invalid bus data');
      setBuses(payload);
      setUpdated(new Date());
      setError('');
    } catch (requestError) {
      setError(requestError instanceof Error
        ? `Unable to load bus data: ${requestError.message}`
        : 'Could not connect to the Node backend on port 4000.');
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 20000);
    return () => clearInterval(timer);
  }, [refresh]);

  const counts = buses.reduce((summary, bus) => {
    summary.total += 1;
    if (bus.occupancy?.status === 'Available') summary.available += 1;
    if (bus.occupancy?.status === 'Nearly Full') summary.nearlyFull += 1;
    if (bus.occupancy?.status === 'Full') summary.full += 1;
    return summary;
  }, { total: 0, available: 0, nearlyFull: 0, full: 0 });

  const filteredBuses = buses.filter((bus) => {
    const matchesStatus = statusFilter === 'ALL' || bus.occupancy?.status === statusFilter;
    const searchText = [bus.busId, bus.tripId, bus.route, bus.busName]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return matchesStatus && searchText.includes(query.trim().toLowerCase());
  });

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
        <div className="intro-actions">
          <div className="refresh-row"><span className="refresh-dot" /> Auto-refreshes every 20 seconds{updated && <span> · Updated {updated.toLocaleTimeString()}</span>}</div>
          <button className="refresh-button" type="button" onClick={refresh} disabled={isRefreshing}>
            {isRefreshing ? 'Refreshing…' : 'Refresh now'}
          </button>
        </div>
      </section>
      <section className="summary-grid" aria-label="Fleet summary">
        <article className="summary-card"><span>Total buses</span><strong>{counts.total}</strong></article>
        <article className="summary-card available"><span>Available</span><strong>{counts.available}</strong></article>
        <article className="summary-card nearly-full"><span>Nearly full</span><strong>{counts.nearlyFull}</strong></article>
        <article className="summary-card full"><span>Full</span><strong>{counts.full}</strong></article>
      </section>
      <section className="dashboard-controls" aria-label="Search and filter buses">
        <label className="search-field">
          <span className="sr-only">Search buses</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search bus ID or trip..."
          />
        </label>
        <div className="filter-group" role="group" aria-label="Filter by occupancy">
          {FILTERS.map((filter) => (
            <button
              key={filter}
              className={`filter-button ${statusFilter === filter ? 'active' : ''}`}
              type="button"
              aria-pressed={statusFilter === filter}
              onClick={() => setStatusFilter(filter)}
            >
              {filter === 'ALL' ? 'All buses' : filter}
            </button>
          ))}
        </div>
      </section>
      {error && <div className="error" role="alert">{error}</div>}
      {!error && buses.length === 0 && <p className="empty">{updated ? 'No bus data is available right now.' : 'Loading bus information…'}</p>}
      {buses.length > 0 && filteredBuses.length === 0 && (
        <p className="empty">No buses match your search or occupancy filter.</p>
      )}
      <section className="bus-grid" aria-label="Bus occupancy list" aria-live="polite">
        {filteredBuses.map((bus) => <BusCard key={`${bus.busId}-${bus.tripId}`} bus={bus} />)}
      </section>
      <footer>GPS can be unavailable during a trip. When it is, occupancy uses booking data.</footer>
    </main>
  );
}
