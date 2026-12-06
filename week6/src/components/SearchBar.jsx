import { useEffect, useRef, useState } from 'react';
import { searchPlaces } from '../api/weather.js';

export const placeLabel = p => [p.name, p.state, p.country].filter(Boolean).join(', ');

export default function SearchBar({ onSelect, onLocate, locating }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const requestId = useRef(0);

  // Wait 350 ms after typing stops, then look up matching places
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setResults([]); setMessage(''); return undefined; }
    const id = ++requestId.current;
    const timer = setTimeout(() => {
      searchPlaces(term)
        .then(rows => {
          if (id !== requestId.current) return; // a newer search replaced this one
          setResults(rows);
          setMessage(rows.length ? '' : 'No places found.');
        })
        .catch(() => id === requestId.current && (setResults([]), setMessage('Search is unavailable right now.')));
    }, 350);
    return () => clearTimeout(timer);
  }, [q]);

  function choose(place) {
    onSelect(place);
    setQ('');
    setResults([]);
    setOpen(false);
  }

  return (
    <div className="search-wrap">
      <form className="search" role="search" onSubmit={e => { e.preventDefault(); if (results[0]) choose(results[0]); }}>
        <input
          value={q}
          onChange={e => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={e => e.key === 'Escape' && setOpen(false)}
          placeholder="Search for a city"
          aria-label="Search for a city"
          autoComplete="off"
          role="combobox"
          aria-expanded={open && results.length > 0}
        />
        <button className="btn">Search</button>
        <button type="button" className="btn ghost" onClick={onLocate} disabled={locating}>
          {locating ? 'Locating...' : 'Use my location'}
        </button>
      </form>

      {open && (results.length > 0 || message) && (
        <ul className="suggestions" role="listbox">
          {results.map(p => (
            <li key={`${p.lat},${p.lon}`} role="option">
              <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => choose(p)}>{placeLabel(p)}</button>
            </li>
          ))}
          {message && <li className="muted pad">{message}</li>}
        </ul>
      )}
    </div>
  );
}
