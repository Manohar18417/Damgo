/**
 * CropWise — month planner with live weather and live mandi prices.
 *
 * Data sources (all free, all public, no API key):
 *  - Weather:  Open-Meteo  https://open-meteo.com/  (CC-BY 4.0, no key)
 *  - Prices:   Agmarknet via data.gov.in, served by https://api.dharun.dev/v1/mandi
 *
 * The weather panel refreshes every 10 minutes while the section is open, so a
 * farmer who leaves the page up sees the current reading rather than a stale one.
 */

import {
    CROPS,
    MANDI_STATES,
    MONTHS,
    scoreCrop,
    cropEconomics
} from './crop-planner-data.js';

const WEATHER_API = 'https://api.open-meteo.com/v1/forecast';
const MANDI_API = 'https://api.dharun.dev/v1/mandi';
const REFRESH_MS = 10 * 60 * 1000;

const WEATHER_CODES = {
    0: 'Clear sky', 1: 'Mostly clear', 2: 'Partly cloudy', 3: 'Overcast',
    45: 'Fog', 48: 'Freezing fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle',
    61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 66: 'Freezing rain', 67: 'Freezing rain',
    71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 77: 'Snow grains',
    80: 'Rain showers', 81: 'Rain showers', 82: 'Violent showers',
    85: 'Snow showers', 86: 'Snow showers', 95: 'Thunderstorm', 96: 'Thunderstorm with hail', 99: 'Thunderstorm with hail'
};

const state = {
    month: new Date().getMonth() + 1,
    acres: 1,
    mandiState: 'Telangana',
    weather: null,      // { place, tmax, tmin, tnow, rain7, humidity, wind, days[] }
    weatherAt: 0,
    mandiPrices: null,  // { byCrop: Map, date }
    mandiAt: 0,
    weatherTimer: null,
    ready: false
};

const money = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------------------------------------------------------------- weather */

async function geolocate() {
    const saved = localStorage.getItem('damgoPlannerPlace');
    if (saved) {
        try {
            const p = JSON.parse(saved);
            if (p && p.lat && p.lon && Date.now() - p.at < 7 * 24 * 3600 * 1000) return p;
        } catch { /* ignore a corrupt value */ }
    }

    // Ask the browser first: one permission prompt, then every later visit is instant.
    const fromBrowser = await new Promise((resolve) => {
        if (!navigator.geolocation) return resolve(null);
        const timer = setTimeout(() => resolve(null), 8000);
        navigator.geolocation.getCurrentPosition(
            (pos) => { clearTimeout(timer); resolve({ lat: pos.coords.latitude.toFixed(3), lon: pos.coords.longitude.toFixed(3), label: 'Your location' }); },
            () => { clearTimeout(timer); resolve(null); },
            { timeout: 7000, maximumAge: 30 * 60 * 1000 }
        );
    });
    if (fromBrowser) {
        savePlace(fromBrowser);
        return fromBrowser;
    }

    // Otherwise fall back to a coarse city, using a free reverse-geolocation service.
    try {
        const res = await fetch('https://ipwho.is/', { cache: 'no-store' });
        const data = await res.json();
        if (data && data.success !== false && data.latitude) {
            const place = {
                lat: Number(data.latitude).toFixed(3),
                lon: Number(data.longitude).toFixed(3),
                label: [data.city, data.region].filter(Boolean).join(', ') || 'Approximate location'
            };
            savePlace(place);
            return place;
        }
    } catch { /* fall through to the default */ }

    return { lat: '17.385', lon: '78.487', label: 'Hyderabad' };
}

function savePlace(place) {
    try {
        localStorage.setItem('damgoPlannerPlace', JSON.stringify({ ...place, at: Date.now() }));
    } catch { /* private mode — fine, we just ask again next time */ }
}

async function loadWeather() {
    const setList = (html) => {
        const list = document.getElementById('cwWeatherList');
        if (list) list.innerHTML = html;
    };
    setList('<li class="cw-wx-loading">Reading the forecast…</li>');

    const place = await geolocate();
    const params = new URLSearchParams({
        latitude: place.lat,
        longitude: place.lon,
        current: 'temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code',
        daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max',
        hourly: 'soil_moisture_3_to_9cm',
        timezone: 'auto',
        forecast_days: '7'
    });

    try {
        const res = await fetch(`${WEATHER_API}?${params}`, { cache: 'no-store' });
        if (!res.ok) throw new Error(`weather ${res.status}`);
        const data = await res.json();

        const days = data.daily.time.map((iso, i) => ({
            iso,
            code: data.daily.weather_code[i],
            tmax: data.daily.temperature_2m_max[i],
            tmin: data.daily.temperature_2m_min[i],
            rain: data.daily.precipitation_sum[i] || 0,
            chance: data.daily.precipitation_probability_max[i],
            wind: data.daily.wind_speed_10m_max[i]
        }));

        // Soil moisture arrives hourly in m³/m³. Convert the next 48 hours to a reading.
        const soil = (data.hourly && data.hourly.soil_moisture_3_to_9cm || []).slice(0, 48).filter((v) => v != null);
        const soilAvg = soil.length ? soil.reduce((a, b) => a + b, 0) / soil.length : null;

        state.weather = {
            place: place.label,
            tnow: data.current.temperature_2m,
            humidity: data.current.relative_humidity_2m,
            wind: data.current.wind_speed_10m,
            code: data.current.weather_code,
            tmax: Math.max(...days.map((d) => d.tmax)),
            tmin: Math.min(...days.map((d) => d.tmin)),
            rain7: days.reduce((a, d) => a + d.rain, 0),
            soil: soilAvg,
            days
        };
        state.weatherAt = Date.now();
        renderWeather();
        renderPlan();
    } catch (err) {
        setList('<li class="cw-wx-loading">Could not load the forecast right now. Check your connection and refresh.</li>');
        const upd = document.getElementById('cwWeatherUpdated');
        if (upd) upd.textContent = 'Weather unavailable';
        console.warn('CropWise weather failed:', err);
    }
}

function renderWeather() {
    const w = state.weather;
    if (!w) return;

    const placeEl = document.getElementById('cwWeatherPlace');
    if (placeEl) placeEl.textContent = w.place;

    const now = document.getElementById('cwWeatherNow');
    if (now) {
        now.innerHTML = `
            <div class="cw-wx-now-main">
                <strong>${Math.round(w.tnow)}°</strong>
                <span>${esc(WEATHER_CODES[w.code] || 'Current weather')}</span>
            </div>
            <ul class="cw-wx-facts">
                <li><i class="fas fa-droplet" aria-hidden="true"></i> ${w.humidity}% humidity</li>
                <li><i class="fas fa-wind" aria-hidden="true"></i> ${Math.round(w.wind)} km/h wind</li>
                <li><i class="fas fa-cloud-rain" aria-hidden="true"></i> ${w.rain7.toFixed(1)} mm in 7 days</li>
                <li><i class="fas fa-temperature-half" aria-hidden="true"></i> ${Math.round(w.tmin)}° – ${Math.round(w.tmax)}° this week</li>
                ${w.soil != null ? `<li><i class="fas fa-seedling" aria-hidden="true"></i> Soil moisture ${(w.soil * 100).toFixed(1)}% (0–9 cm)</li>` : ''}
            </ul>`;
    }

    const list = document.getElementById('cwWeatherList');
    if (list) {
        list.innerHTML = w.days.map((d, i) => {
            const date = new Date(d.iso + 'T12:00:00');
            const label = i === 0 ? 'Today' : date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' });
            const wet = d.rain >= 2;
            return `<li class="cw-wx-day${wet ? ' is-wet' : ''}">
                <span class="cw-wx-day-label">${label}</span>
                <span class="cw-wx-day-icon" title="${esc(WEATHER_CODES[d.code] || '')}"><i class="fas ${weatherIcon(d.code)}" aria-hidden="true"></i></span>
                <span class="cw-wx-day-temp">${Math.round(d.tmin)}° / ${Math.round(d.tmax)}°</span>
                <span class="cw-wx-day-rain">${d.rain > 0 ? d.rain.toFixed(1) + ' mm' : '—'}</span>
                <span class="cw-wx-day-chance">${d.chance != null ? d.chance + '%' : ''}</span>
            </li>`;
        }).join('');
    }

    const upd = document.getElementById('cwWeatherUpdated');
    if (upd) {
        const t = new Date(state.weatherAt);
        upd.textContent = `Updated ${t.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`;
    }
}

function weatherIcon(code) {
    if (code === 0) return 'fa-sun';
    if (code === 1 || code === 2) return 'fa-cloud-sun';
    if (code === 3) return 'fa-cloud';
    if (code === 45 || code === 48) return 'fa-smog';
    if (code >= 51 && code <= 67) return 'fa-cloud-rain';
    if (code >= 71 && code <= 86) return 'fa-snowflake';
    if (code >= 95) return 'fa-cloud-bolt';
    return 'fa-cloud';
}

/* ------------------------------------------------------------------ mandi */

/**
 * Crop ids mapped to the words Agmarknet uses, so a live price can be matched.
 * The first pattern that hits wins; order matters (green chilli before chilli).
 */
const PRICE_MATCHERS = [
    { id: 'green-chilli', test: /chilli|chili|mirchi/i, prefer: /green/i },
    { id: 'paddy', test: /^(paddy|rice)/i },
    { id: 'cotton', test: /cotton/i },
    { id: 'maize', test: /maize/i },
    { id: 'red-gram', test: /^(red gram|arhar|tur\b|toor)/i },
    { id: 'green-gram', test: /^(green gram|moong|mung)/i },
    { id: 'groundnut', test: /groundnut/i },
    { id: 'sorghum', test: /^(jowar|sorghum)/i },
    { id: 'bengal-gram', test: /^(bengal gram|chickpea|gram\b|chana)/i },
    { id: 'sesame', test: /sesame|gingelly|til/i },
    { id: 'tomato', test: /tomato/i },
    { id: 'onion', test: /^onion/i, prefer: /^onion/i },
    { id: 'banana', test: /banana/i }
];

const PRICE_CACHE_KEY = 'damgoPlannerPricesV1';
const PRICE_CACHE_MAX_AGE = 24 * 3600 * 1000;

/** Last good prices for this state, so an outage does not blank the page. */
function readPriceCache() {
    try {
        const raw = localStorage.getItem(PRICE_CACHE_KEY);
        if (!raw) return null;
        const saved = JSON.parse(raw);
        if (!saved || !saved.prices || !saved.at) return null;
        if (Date.now() - saved.at > PRICE_CACHE_MAX_AGE) return null;
        return saved;
    } catch {
        return null;
    }
}

async function fetchMandiRows() {
    // No date parameter: the feed then returns the latest published day,
    // which matters early in the morning before markets report.
    // Keep limit at 1000 or below — the API returns nothing above it.
    const params = new URLSearchParams({
        state: state.mandiState,
        limit: '1000'
    });
    const res = await fetch(`${MANDI_API}?${params}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`mandi ${res.status}`);
    const payload = await res.json();
    return Array.isArray(payload.data) ? payload.data : [];
}

async function loadMandiPrices() {
    // Show the cached prices immediately, then try to refresh them.
    const cached = readPriceCache();
    if (cached && cached.state === state.mandiState && !state.mandiPrices) {
        state.mandiPrices = {
            prices: new Map(cached.prices),
            date: cached.date,
            count: cached.count
        };
        state.mandiAt = cached.at;
        renderPlan();
    }

    try {
        let rows;
        try {
            rows = await fetchMandiRows();
        } catch (first) {
            // The feed is occasionally unreachable for a few seconds; one retry
            // is enough to ride that out without hammering it.
            await new Promise((r) => setTimeout(r, 1200));
            rows = await fetchMandiRows();
        }

        // Median modal price per crop, which ignores one odd market's outlier.
        const byCrop = new Map();
        for (const row of rows) {
            if (!row || !row.commodity || !row.modal_price) continue;
            const match = PRICE_MATCHERS.find((m) => m.test.test(row.commodity));
            if (!match) continue;
            if (!match.prefer || match.prefer.test(row.variety || row.commodity)) {
                if (!byCrop.has(match.id)) byCrop.set(match.id, []);
                byCrop.get(match.id).push(row.modal_price);
            }
        }
        const prices = new Map();
        for (const [id, list] of byCrop) {
            list.sort((a, b) => a - b);
            prices.set(id, list[Math.floor(list.length / 2)]);
        }

        const date = rows[0] ? rows[0].date : new Date().toISOString().slice(0, 10);
        state.mandiPrices = { prices, date, count: rows.length };
        state.mandiAt = Date.now();

        if (prices.size) {
            try {
                localStorage.setItem(PRICE_CACHE_KEY, JSON.stringify({
                    state: state.mandiState,
                    date,
                    count: rows.length,
                    prices: [...prices],
                    at: state.mandiAt
                }));
            } catch { /* private mode or full storage — the page still works */ }
        }
    } catch (err) {
        // Keep any prices already on screen (live or cached) rather than
        // replacing real data with nothing because of a network blip.
        if (!state.mandiPrices) state.mandiPrices = null;
        console.warn('CropWise mandi prices failed:', err);
    }
    renderPlan();
}

/* ------------------------------------------------------------------- plan */

function renderPlan() {
    const grid = document.getElementById('cwPlanGrid');
    if (!grid) return;

    const month = state.month;
    const acres = Math.max(0.1, state.acres || 1);

    // A fetch that succeeded in this visit is "fresh"; anything older is shown
    // as the last published rate so nobody mistakes stale data for today's.
    const priceFresh = state.mandiPrices && Date.now() - state.mandiAt < 30 * 60 * 1000;

    const scored = CROPS.map((crop) => {
        const priceLive = state.mandiPrices ? state.mandiPrices.prices.get(crop.id) : null;
        const economics = cropEconomics(crop, acres, priceLive);
        const { score, reasons } = scoreCrop(crop, month, state.weather);
        return { crop, priceLive, economics, score, reasons };
    }).sort((a, b) => {
        // Crops you can sow this month come first, best profit within that group.
        const sowA = a.crop.sow.includes(month) ? 1 : 0;
        const sowB = b.crop.sow.includes(month) ? 1 : 0;
        if (sowA !== sowB) return sowB - sowA;
        if (sowA === 1) return b.economics.goodProfit - a.economics.goodProfit;
        // Out of season, rank by how close the sowing window is. Ranking these by
        // profit alone would float a 12-month crop like banana to the top, which
        // makes no sense for someone sowing this month.
        if (b.score !== a.score) return b.score - a.score;
        return b.economics.goodProfit - a.economics.goodProfit;
    });

    const sowing = scored.filter((s) => s.crop.sow.includes(month));
    const summary = document.getElementById('cwMonthSummary');
    if (summary) {
        summary.textContent = sowing.length
            ? `${sowing.length} of ${CROPS.length} crops can be sown in ${MONTHS[month - 1]}. Ranked by net profit per ${acres === 1 ? 'acre' : acres + ' acres'}, using a good season.`
            : `No crop on this list is normally sown in ${MONTHS[month - 1]}. Below are the next windows and their economics.`;
    }

    grid.innerHTML = scored.map(({ crop, priceLive, economics, score, reasons }, i) => {
        const inWindow = crop.sow.includes(month);
        const sourceLabel = priceLive
            ? `${priceFresh ? 'Mandi rate' : 'Last published rate'} · ${esc(state.mandiPrices.date)}`
            : `Planning estimate · not live`;
        return `
        <article class="cw-crop-card${inWindow ? ' is-in-season' : ''}">
            <header class="cw-crop-head">
                <div>
                    <span class="cw-crop-rank">#${i + 1}${inWindow ? ' · sow now' : ''}</span>
                    <h3>${esc(crop.name)}</h3>
                    <p class="cw-crop-local" lang="te">${esc(crop.local)}</p>
                </div>
                <div class="cw-crop-score" aria-label="Suitability ${score} out of 100">
                    <span>${score}</span><small>/100</small>
                </div>
            </header>

            <dl class="cw-crop-facts">
                <div><dt>Sow</dt><dd>${crop.sow.map((m) => MONTHS[m - 1].slice(0, 3)).join(', ')}</dd></div>
                <div><dt>Harvest</dt><dd>${crop.harvest.map((m) => MONTHS[m - 1].slice(0, 3)).join(', ')}</dd></div>
                <div><dt>Duration</dt><dd>${esc(crop.duration)}</dd></div>
            </dl>

            <div class="cw-crop-money">
                <div class="cw-money-row">
                    <span>Price used</span>
                    <strong>${money(economics.pricePerQuintal)}<small>/quintal</small></strong>
                    <em class="${priceLive ? 'is-live' : ''}">${sourceLabel}</em>
                </div>
                ${crop.msp ? `<div class="cw-money-row cw-money-msp"><span>MSP 2025–26</span><strong>${money(crop.msp)}<small>/quintal</small></strong><em>${economics.pricePerQuintal >= crop.msp ? 'above MSP' : 'below MSP'}</em></div>` : `<div class="cw-money-row cw-money-msp"><span>MSP</span><strong>None</strong><em>market price only</em></div>`}
                <div class="cw-money-row"><span>Cost to grow</span><strong>${money(economics.cost)}</strong><em>per ${acres === 1 ? 'acre' : acres + ' acres'}</em></div>
                <div class="cw-money-row cw-money-good"><span>Good year profit</span><strong>${money(economics.goodProfit)}</strong><em>${economics.goodMargin}% margin</em></div>
                <div class="cw-money-row cw-money-poor"><span>Poor year profit</span><strong>${money(economics.poorProfit)}</strong><em>${economics.poorMargin}% margin</em></div>
            </div>

            <div class="cw-crop-bar" aria-hidden="true">
                <span class="cw-bar-cost" style="width:${Math.min(100, (economics.cost / Math.max(1, economics.goodRevenue)) * 100)}%"></span>
            </div>
            <p class="cw-crop-bar-key">Grey is what the crop costs; green is what is left. Revenue in a good year: ${money(economics.goodRevenue)}.</p>

            <ul class="cw-crop-why">
                ${reasons.map((r) => `<li>${esc(r)}</li>`).join('')}
            </ul>

            <details class="cw-crop-more">
                <summary>Water, soil, risks and cost split</summary>
                <ul class="cw-crop-detail">
                    <li><strong>Water</strong> ${esc(crop.water)}</li>
                    <li><strong>Soil</strong> ${esc(crop.soil)}</li>
                    <li><strong>Watch for</strong> ${crop.risks.map(esc).join('; ')}</li>
                    <li><strong>Tip</strong> ${esc(crop.tip)}</li>
                </ul>
                <table class="cw-cost-table">
                    <caption>Where the money goes, per acre</caption>
                    <tbody>
                        <tr><th>Seed</th><td>${money(crop.costs.seed)}</td></tr>
                        <tr><th>Fertiliser</th><td>${money(crop.costs.fertiliser)}</td></tr>
                        <tr><th>Pesticide</th><td>${money(crop.costs.pesticide)}</td></tr>
                        <tr><th>Labour</th><td>${money(crop.costs.labour)}</td></tr>
                        <tr><th>Machinery</th><td>${money(crop.costs.machinery)}</td></tr>
                        <tr><th>Other</th><td>${money(crop.costs.other)}</td></tr>
                        <tr class="cw-cost-total"><th>Total</th><td>${money(crop.cost)}</td></tr>
                    </tbody>
                </table>
            </details>
        </article>`;
    }).join('');

    const priceNote = document.getElementById('cwPriceNote');
    if (priceNote) {
        if (state.mandiPrices && state.mandiPrices.prices.size) {
            const which = priceFresh ? 'the latest published' : 'the last published';
            priceNote.innerHTML = `<i class="fas fa-circle-check" aria-hidden="true"></i> Prices marked “Mandi rate” are ${which} median modal price for <strong>${esc(state.mandiState)}</strong> on ${esc(state.mandiPrices.date)}, matched on ${state.mandiPrices.prices.size} crops. Others are planning estimates. Source: Agmarknet via <a href="https://www.data.gov.in/resource/current-daily-price-various-commodities-various-markets-mandi" target="_blank" rel="noopener noreferrer">data.gov.in</a>.
                That is today's rate — a crop you harvest in several months will sell at whatever the market pays then, so treat it as a guide, not a promise.`;
        } else {
            priceNote.innerHTML = `<i class="fas fa-circle-info" aria-hidden="true"></i> The mandi price feed could not be reached for ${esc(state.mandiState)} just now, so every price below is a planning estimate. Try another state or refresh in a few minutes.`;
        }
    }
}

/* ------------------------------------------------------------------ setup */

function bindControls() {
    const monthSelect = document.getElementById('cwMonth');
    if (monthSelect) {
        monthSelect.innerHTML = MONTHS.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('');
        monthSelect.value = String(state.month);
        monthSelect.addEventListener('change', () => {
            state.month = Number(monthSelect.value);
            renderPlan();
        });
    }

    const acresInput = document.getElementById('cwAcres');
    if (acresInput) {
        acresInput.value = String(state.acres);
        const onAcreChange = () => {
            const v = parseFloat(acresInput.value);
            state.acres = Number.isFinite(v) && v > 0 ? Math.min(v, 1000) : 1;
            renderPlan();
        };
        acresInput.addEventListener('input', onAcreChange);
        document.querySelectorAll('[data-cw-acre]').forEach((btn) => {
            btn.addEventListener('click', () => {
                acresInput.value = btn.dataset.cwAcre;
                onAcreChange();
            });
        });
    }

    const stateSelect = document.getElementById('cwMandiState');
    if (stateSelect && !stateSelect.options.length) {
        stateSelect.innerHTML = MANDI_STATES.map((s) => `<option>${s}</option>`).join('');
        stateSelect.value = state.mandiState;
        stateSelect.addEventListener('change', async () => {
            state.mandiState = stateSelect.value;
            const grid = document.getElementById('cwPlanGrid');
            if (grid) grid.classList.add('is-loading');
            await loadMandiPrices();
            if (grid) grid.classList.remove('is-loading');
        });
    }

    const refresh = document.getElementById('cwWeatherRefresh');
    if (refresh) refresh.addEventListener('click', () => loadWeather());
}

/**
 * Called by showSection() every time the section opens. Weather is refreshed
 * when it is older than ten minutes, never on every click.
 */
export async function initCropPlanner() {
    if (!state.ready) {
        bindControls();
        state.ready = true;
    }
    renderPlan();

    const stale = !state.weather || Date.now() - state.weatherAt > REFRESH_MS;
    if (stale) loadWeather();

    if (!state.mandiPrices || Date.now() - state.mandiAt > REFRESH_MS) {
        loadMandiPrices();
    } else {
        renderPlan();
    }

    if (!state.weatherTimer) {
        state.weatherTimer = setInterval(() => {
            if (document.visibilityState === 'visible') loadWeather();
        }, REFRESH_MS);
    }
}

window.initCropPlanner = initCropPlanner;
