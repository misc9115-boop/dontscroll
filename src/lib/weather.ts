import type { Weather } from "./types";

const CACHE_KEY = "ds.weather";
const CACHE_MS = 30 * 60 * 1000;

function getPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) return reject(new Error("no geolocation"));
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      maximumAge: CACHE_MS,
      timeout: 10_000,
    });
  });
}

/**
 * Current weather from Open-Meteo (free, no key). Location is only sent to
 * Open-Meteo, rounded to ~1 km, and never stored. Returns null if the user
 * declines location access or the request fails.
 */
export async function getWeather(): Promise<Weather | null> {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) ?? "null") as Weather | null;
    if (cached && Date.now() - cached.fetchedAt < CACHE_MS) return cached;
  } catch {
    // ignore bad cache
  }

  try {
    const pos = await getPosition();
    const lat = pos.coords.latitude.toFixed(2);
    const lon = pos.coords.longitude.toFixed(2);
    const res = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,is_day`,
    );
    if (!res.ok) return null;
    const json = await res.json();
    const weather: Weather = {
      temperatureC: json.current.temperature_2m,
      code: json.current.weather_code,
      isDay: json.current.is_day === 1,
      fetchedAt: Date.now(),
    };
    localStorage.setItem(CACHE_KEY, JSON.stringify(weather));
    return weather;
  } catch {
    return null;
  }
}

export function describeWeather(code: number): { label: string; icon: string } {
  if (code === 0) return { label: "Clear", icon: "☀️" };
  if (code <= 2) return { label: "Partly cloudy", icon: "⛅" };
  if (code === 3) return { label: "Cloudy", icon: "☁️" };
  if (code === 45 || code === 48) return { label: "Foggy", icon: "🌫️" };
  if (code >= 51 && code <= 57) return { label: "Drizzle", icon: "🌦️" };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { label: "Rain", icon: "🌧️" };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { label: "Snow", icon: "❄️" };
  if (code >= 95) return { label: "Storms", icon: "⛈️" };
  return { label: "—", icon: "🌡️" };
}

/** US locales get Fahrenheit. */
export function formatTemp(c: number): string {
  const useF = typeof navigator !== "undefined" && /^en-US|^en-LR|^my/.test(navigator.language);
  return useF ? `${Math.round((c * 9) / 5 + 32)}°F` : `${Math.round(c)}°C`;
}
