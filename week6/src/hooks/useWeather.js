import { useCallback, useEffect, useState } from 'react';
import { getWeather, friendlyError } from '../api/weather.js';

// Loads weather whenever the place changes. reload() fetches again.
export function useWeather(place, enabled = true) {
  const [state, setState] = useState({ status: 'loading', data: null, error: '' });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!enabled || !place) return undefined;
    let active = true; // ignore answers that arrive after the place changed
    setState(s => ({ ...s, status: 'loading', error: '' }));
    getWeather(place)
      .then(data => active && setState({ status: 'ready', data, error: '' }))
      .catch(err => active && setState(s => ({ ...s, status: 'error', error: friendlyError(err) })));
    return () => { active = false; };
  }, [place, enabled, tick]);

  const reload = useCallback(() => setTick(t => t + 1), []);
  return { ...state, reload };
}
