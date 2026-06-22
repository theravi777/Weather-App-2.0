/* =========================================
   Taza Tareen Mausam — script.js
   ========================================= */

const API_KEY = "bd5e378503939ddaee76f12ad7a97608";

// ── DOM Helper ──────────────────────────────────────────────────────────────
const $ = id => document.getElementById(id);

// ── UI State ─────────────────────────────────────────────────────────────────
function showError(msg) {
  const el = $('errorMsg');
  el.textContent = msg;
  el.style.display = 'block';
}

function hideError() {
  $('errorMsg').style.display = 'none';
}

function showLoader(visible) {
  $('loader').style.display = visible ? 'block' : 'none';
}

function showCard(visible) {
  $('weatherCard').style.display = visible ? 'block' : 'none';
  if (visible) {
    // Re-trigger slide-up animation
    $('weatherCard').style.animation = 'none';
    void $('weatherCard').offsetWidth;
    $('weatherCard').style.animation = '';
  }
}

// ── Weather Emoji Map ─────────────────────────────────────────────────────────
function getWeatherEmoji(id) {
  if (id >= 200 && id < 300) return '⛈️';   // Thunderstorm
  if (id >= 300 && id < 400) return '🌦️';   // Drizzle
  if (id >= 500 && id < 600) return '🌧️';   // Rain
  if (id >= 600 && id < 700) return '❄️';   // Snow
  if (id >= 700 && id < 800) return '🌫️';   // Atmosphere (fog, mist…)
  if (id === 800)             return '☀️';   // Clear sky
  if (id === 801)             return '🌤️';   // Few clouds
  if (id === 802)             return '⛅';   // Scattered clouds
  if (id >= 803)             return '☁️';   // Broken / overcast clouds
  return '🌡️';
}

// ── Dynamic Sky Background ────────────────────────────────────────────────────
function setSkyTheme(conditionId, isDay) {
  let top, mid, bot;

  if (!isDay) {
    // Night — deep dark navy
    top = '#030812'; mid = '#050d24'; bot = '#091430';
  } else if (conditionId === 800) {
    // Clear day — rich blue sky
    top = '#0a1628'; mid = '#0d3a7a'; bot = '#1a7ec8';
  } else if (conditionId < 300 || (conditionId >= 500 && conditionId < 700)) {
    // Storm / Rain / Snow — dark moody
    top = '#111218'; mid = '#1a1f38'; bot = '#2a3050';
  } else {
    // Cloudy / other — medium blue
    top = '#0d1522'; mid = '#102a5e'; bot = '#1a5c9a';
  }

  document.body.style.background =
    `linear-gradient(160deg, ${top} 0%, ${mid} 50%, ${bot} 100%)`;
}

// ── Time Helpers ──────────────────────────────────────────────────────────────
function formatTime(unixTimestamp, timezoneOffsetSeconds) {
  const date = new Date((unixTimestamp + timezoneOffsetSeconds) * 1000);
  let hours   = date.getUTCHours();
  let minutes = date.getUTCMinutes();
  const ampm  = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${hours}:${String(minutes).padStart(2, '0')} ${ampm}`;
}

function formatLocalTime(timezoneOffsetSeconds) {
  const nowUnix = Math.floor(Date.now() / 1000);
  const date    = new Date((nowUnix + timezoneOffsetSeconds) * 1000);
  const days    = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  let hours     = date.getUTCHours();
  let minutes   = date.getUTCMinutes();
  const ampm    = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${days[date.getUTCDay()]}, ${String(hours).padStart(2,'0')}:${String(minutes).padStart(2,'0')} ${ampm}`;
}

// ── Main Fetch Function ───────────────────────────────────────────────────────
async function fetchWeather() {
  const city = $('cityInput').value.trim();

  if (!city) {
    showError('Please enter a city name! · शहर का नाम डालें।');
    return;
  }

  hideError();
  showLoader(true);
  showCard(false);

  try {
    const url = `https://api.openweathermap.org/data/2.5/weather`
      + `?q=${encodeURIComponent(city)}`
      + `&appid=${API_KEY}`
      + `&units=metric`
      + `&lang=en`;

    const response = await fetch(url);

    if (!response.ok) {
      const errData = await response.json();
      if (response.status === 404) {
        throw new Error('City not found. Please check the name. · शहर नहीं मिला।');
      }
      if (response.status === 401) {
        throw new Error('API key error. Please contact the developer.');
      }
      throw new Error(errData.message || 'Something went wrong. · कुछ गड़बड़ हुई।');
    }

    const data = await response.json();

    // ── Populate UI ──
    const condId  = data.weather[0].id;
    const nowUnix = Math.floor(Date.now() / 1000);
    const isDay   = nowUnix > data.sys.sunrise && nowUnix < data.sys.sunset;

    $('cityName').textContent    = data.name;
    $('cityCountry').textContent = `${data.sys.country} · ${data.coord.lat.toFixed(2)}°N, ${data.coord.lon.toFixed(2)}°E`;
    $('localTime').innerHTML     = `Local Time<br>${formatLocalTime(data.timezone)}`;
    $('weatherIcon').textContent = getWeatherEmoji(condId);
    $('tempValue').textContent   = Math.round(data.main.temp);
    $('weatherDesc').textContent = data.weather[0].description;
    $('feelsLike').textContent   = `Feels like · महसूस: ${Math.round(data.main.feels_like)}°C`;
    $('humidity').textContent    = `${data.main.humidity}%`;
    $('windSpeed').textContent   = `${(data.wind.speed * 3.6).toFixed(1)} km/h`;
    $('visibility').textContent  = data.visibility ? `${(data.visibility / 1000).toFixed(1)} km` : '—';
    $('tempMin').textContent     = `${Math.round(data.main.temp_min)}°C`;
    $('tempMax').textContent     = `${Math.round(data.main.temp_max)}°C`;
    $('pressure').textContent    = `${data.main.pressure} hPa`;
    $('sunrise').textContent     = formatTime(data.sys.sunrise, data.timezone);
    $('sunset').textContent      = formatTime(data.sys.sunset,  data.timezone);

    setSkyTheme(condId, isDay);
    showCard(true);

  } catch (error) {
    showError(error.message || 'Server not responding. Check your internet. · इंटरनेट जांचें।');
  } finally {
    showLoader(false);
  }
}

// ── Event Listeners ───────────────────────────────────────────────────────────
$('cityInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') fetchWeather();
});

// Auto-load Patna on page open
window.addEventListener('load', () => {
  $('cityInput').value = 'Patna';
  fetchWeather();
});
