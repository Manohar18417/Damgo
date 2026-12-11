/**
 * Sowing Planner — pick a month and a state, get the single best crop with a
 * profit estimate and a weather report written for that crop.
 *
 * Data sources (all free, public, no API key):
 *  - Weather: Open-Meteo  https://open-meteo.com/
 *  - Prices:  Agmarknet via data.gov.in, served by https://api.dharun.dev/v1/mandi
 */

import {
    CROPS,
    MONTHS,
    STATES,
    scoreCrop,
    cropEconomics,
    harvestWindow
} from './crop-planner-data.js';

const WEATHER_API = 'https://api.open-meteo.com/v1/forecast';
const MANDI_API = 'https://api.dharun.dev/v1/mandi';
const REFRESH_MS = 10 * 60 * 1000;
const PRICE_CACHE_KEY = 'damgoPlannerPricesV2';
const PRICE_CACHE_MAX_AGE = 24 * 3600 * 1000;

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
    region: 'Telangana',
    usingDevice: false,
    deviceCoords: null,
    weather: null,
    weatherAt: 0,
    weatherKey: '',
    prices: null,        // { map: Map<id, price>, date }
    pricesAt: 0,
    showAll: false,
    ready: false,
    timer: null
};

const money = (n) => {
    const v = Math.round(n);
    return (v < 0 ? '−₹' : '₹') + Math.abs(v).toLocaleString('en-IN');
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** 2026-12-11 -> "11 Dec 2026". A farmer should never read a machine date. */
const niceDate = (iso) => {
    const d = new Date(`${iso}T12:00:00`);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

/* ---------------------------------------------------------------- weather */

function regionCoords() {
    if (state.usingDevice && state.deviceCoords) return state.deviceCoords;
    const found = STATES.find((s) => s.name === state.region);
    if (found) return { lat: found.lat, lon: found.lon, label: `${found.city}, ${found.name}` };
    return { lat: 20.30, lon: 85.82, label: 'Bhubaneswar, Odisha' };
}

async function loadWeather() {
    const place = regionCoords();
    const key = `${place.lat},${place.lon}`;
    if (state.weather && state.weatherKey === key && Date.now() - state.weatherAt < REFRESH_MS) {
        render();
        return;
    }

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

        const soil = (data.hourly?.soil_moisture_3_to_9cm || []).slice(0, 48).filter((v) => v != null);

        state.weather = {
            place: place.label,
            tnow: data.current.temperature_2m,
            humidity: data.current.relative_humidity_2m,
            wind: data.current.wind_speed_10m,
            code: data.current.weather_code,
            tmax: Math.max(...days.map((d) => d.tmax)),
            tmin: Math.min(...days.map((d) => d.tmin)),
            rain7: days.reduce((a, d) => a + d.rain, 0),
            soil: soil.length ? soil.reduce((a, b) => a + b, 0) / soil.length : null,
            days
        };
        state.weatherAt = Date.now();
        state.weatherKey = key;
    } catch (err) {
        state.weather = null;
        console.warn('Planner weather failed:', err);
    }
    render();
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

/** Crop ids mapped to the words Agmarknet uses. Order matters. */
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

function readPriceCache() {
    try {
        const raw = localStorage.getItem(PRICE_CACHE_KEY);
        if (!raw) return {};
        const saved = JSON.parse(raw);
        return saved && typeof saved === 'object' ? saved : {};
    } catch {
        return {};
    }
}

async function fetchMandiRows() {
    // No date: the feed returns the latest published day. Keep limit at 1000 or
    // below — the API silently returns nothing above it.
    const params = new URLSearchParams({ state: state.region, limit: '1000' });
    const res = await fetch(`${MANDI_API}?${params}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`mandi ${res.status}`);
    const payload = await res.json();
    return Array.isArray(payload.data) ? payload.data : [];
}

async function loadPrices() {
    const region = state.region;
    const cache = readPriceCache()[region];

    // Show cached prices straight away so a slow or broken feed never blanks the page.
    if (cache && Date.now() - cache.at < PRICE_CACHE_MAX_AGE) {
        state.prices = { map: new Map(cache.prices), date: cache.date };
        render();
    }

    try {
        let rows;
        try {
            rows = await fetchMandiRows();
        } catch {
            await new Promise((r) => setTimeout(r, 1200));
            rows = await fetchMandiRows();
        }
        if (state.region !== region) return; // the farmer moved on while we waited

        const buckets = new Map();
        for (const row of rows) {
            if (!row || !row.commodity || !row.modal_price) continue;
            const match = PRICE_MATCHERS.find((m) => m.test.test(row.commodity));
            if (!match) continue;
            if (!match.prefer || match.prefer.test(row.variety || row.commodity)) {
                if (!buckets.has(match.id)) buckets.set(match.id, []);
                buckets.get(match.id).push(row.modal_price);
            }
        }

        const map = new Map();
        for (const [id, list] of buckets) {
            list.sort((a, b) => a - b);
            map.set(id, list[Math.floor(list.length / 2)]);   // median, ignores one odd market
        }

        const date = rows[0] ? rows[0].date : new Date().toISOString().slice(0, 10);
        state.prices = { map, date };
        state.pricesAt = Date.now();

        if (map.size) {
            const all = readPriceCache();
            all[region] = { prices: [...map], date, at: state.pricesAt };
            localStorage.setItem(PRICE_CACHE_KEY, JSON.stringify(all));
        }
    } catch (err) {
        console.warn('Planner prices failed:', err);
    }
    render();
}

/**
 * Which price to do the profit maths with. One day's mandi price can spike far
 * above what a farmer will really get, so an outlier is shown as context but is
 * never used to promise a profit.
 */
function priceFor(crop) {
    const live = state.prices?.map.get(crop.id) ?? null;
    if (!live) return { value: crop.price, live: null, used: 'planning' };
    const ratio = live / crop.price;
    if (ratio > 1.6 || ratio < 0.6) {
        return { value: crop.price, live, used: 'planning', outlier: true };
    }
    return { value: live, live, used: 'mandi' };
}

/* ------------------------------------------------------------------- plan */

function rank(month) {
    return CROPS.map((crop) => {
        const pricing = priceFor(crop);
        const econ = cropEconomics(crop, state.acres, pricing.value);
        const { score, reasons } = scoreCrop(crop, month, state.weather);
        return { crop, pricing, econ, score, reasons, inWindow: crop.sow.includes(month) };
    }).sort((a, b) => {
        if (a.inWindow !== b.inWindow) return a.inWindow ? -1 : 1;
        if (a.inWindow) return b.econ.goodProfit - a.econ.goodProfit;
        if (b.score !== a.score) return b.score - a.score;
        return b.econ.goodProfit - a.econ.goodProfit;
    });
}

/** Weather advice written for one crop, in words a farmer can act on. */
function adviceFor(crop, w, month) {
    const out = [];
    const inWindow = crop.sow.includes(month);
    const next3 = w.days.slice(0, 3);
    const rain3 = next3.reduce((a, d) => a + d.rain, 0);
    const chance3 = Math.max(...next3.map((d) => d.chance || 0));
    const wind3 = Math.max(...next3.map((d) => d.wind || 0));

    if (inWindow) {
        out.push(rain3 >= 15
            ? { icon: 'fa-cloud-showers-heavy', tone: 'warn', head: 'Hold the sowing', text: `${rain3.toFixed(0)} mm of rain is expected in the next 3 days. Wait for it to pass so the seed is not washed out.` }
            : { icon: 'fa-seedling', tone: 'good', head: 'Clear window to sow', text: `Only ${rain3.toFixed(0)} mm of rain in the next 3 days — good conditions to prepare the field and sow.` });
    } else {
        out.push({ icon: 'fa-calendar-xmark', tone: 'info', head: 'Not a sowing week', text: `${crop.name} is sown in ${crop.sow.map((m) => MONTHS[m - 1].slice(0, 3)).join(', ')}. Use this week to prepare the field, arrange seed and check water.` });
    }

    if (crop.waterMm >= 1000) {
        out.push(w.rain7 < 20
            ? { icon: 'fa-droplet', tone: 'warn', head: 'Arrange water first', text: `${crop.name} needs about ${crop.waterMm} mm of water but only ${w.rain7.toFixed(0)} mm of rain is forecast this week. Do not sow without assured irrigation.` }
            : { icon: 'fa-droplet', tone: 'good', head: 'Rain helps this crop', text: `${w.rain7.toFixed(0)} mm of rain is forecast this week, which covers part of the ${crop.waterMm} mm this crop needs.` });
    } else if (crop.waterMm <= 350) {
        out.push({ icon: 'fa-droplet', tone: 'good', head: 'Low water crop', text: `${w.rain7.toFixed(0)} mm of rain this week is enough; this crop needs only about ${crop.waterMm} mm in total.` });
    } else {
        out.push(w.rain7 < 10
            ? { icon: 'fa-droplet', tone: 'warn', head: 'Plan an irrigation', text: `Only ${w.rain7.toFixed(0)} mm of rain is forecast. This crop needs about ${crop.waterMm} mm, so plan irrigation every 7–10 days.` }
            : { icon: 'fa-droplet', tone: 'good', head: 'Water is on track', text: `${w.rain7.toFixed(0)} mm of rain is forecast this week — close to what this crop needs.` });
    }

    if (chance3 >= 60 || wind3 > 20) {
        out.push({ icon: 'fa-spray-can', tone: 'warn', head: 'Do not spray', text: `Rain chance is ${chance3}% and wind up to ${Math.round(wind3)} km/h in the next 3 days. Spray would wash off or drift — wait.` });
    } else {
        out.push({ icon: 'fa-spray-can', tone: 'good', head: 'Spraying is safe', text: `Rain chance stays under ${chance3}% and wind under ${Math.round(wind3)} km/h — spray in the early morning or evening.` });
    }

    if (w.tmax >= 38) {
        out.push({ icon: 'fa-temperature-high', tone: 'warn', head: 'Heat stress', text: `Days reach ${Math.round(w.tmax)}°C. Water in the evening and use mulch to keep the soil cool.` });
    } else if (w.tmin <= 8) {
        out.push({ icon: 'fa-snowflake', tone: 'warn', head: 'Cold nights', text: `Nights near ${Math.round(w.tmin)}°C slow growth and can damage flowers. A light evening irrigation helps.` });
    }

    if (w.soil != null && w.soil < 0.10) {
        out.push({ icon: 'fa-water', tone: 'warn', head: 'Dry soil', text: `Soil moisture is only ${(w.soil * 100).toFixed(1)}% in the top 9 cm — the seed bed is dry, so water before sowing.` });
    }

    return out.slice(0, 4);
}

/* ----------------------------------------------------------------- render */

function render() {
    const host = document.getElementById('cwResult');
    if (!host) return;

    const month = state.month;
    const monthName = MONTHS[month - 1];
    const ranked = rank(month);
    const best = ranked[0];

    const label = document.getElementById('cwAnswer');
    if (label) {
        label.innerHTML = `Best crop to sow in <strong>${monthName}</strong> for <strong>${esc(state.region)}</strong>`;
    }

    const altTitle = document.getElementById('cwAltTitle');
    if (altTitle) altTitle.textContent = `Other crops for ${monthName}`;

    if (!best) {
        host.innerHTML = '<p class="cw-loading">No crop data available.</p>';
        return;
    }

    host.innerHTML = renderBest(best, month, ranked) + renderWeatherPanel(best);
    renderAlternatives(ranked);
}

const tagReal = (date) => `<span class="cw-tag cw-tag-real" title="Live figure from today"><i class="fas fa-circle" aria-hidden="true"></i> real${date ? ' · ' + esc(niceDate(date)) : ''}</span>`;
const tagEst = `<span class="cw-tag cw-tag-est" title="Government average, not your field">estimate</span>`;

function renderBest(best, month, ranked) {
    const { crop, econ, score, reasons, pricing, inWindow } = best;
    const harvest = harvestWindow(crop, month);
    const acresLabel = state.acres === 1 ? '1 acre' : `${state.acres} acres`;

    // What the crop would earn at today's real mandi rate, shown next to the
    // safe figure so nothing real is hidden from the farmer.
    const liveEcon = pricing.live ? cropEconomics(crop, state.acres, pricing.live) : null;
    const showLiveProfit = liveEcon && pricing.live !== econ.pricePerQuintal;

    const mspLine = crop.msp
        ? `<li><span>MSP 2025–26</span><strong>${money(crop.msp)}<small>/qtl</small></strong>${tagReal()}</li>`
        : '<li><span>MSP</span><strong>None for this crop</strong></li>';

    const samePrice = pricing.live && pricing.live === econ.pricePerQuintal;

    const liveLine = pricing.live
        ? `<li><span>Today’s mandi rate</span><strong>${money(pricing.live)}<small>/qtl</small></strong>${tagReal(state.prices?.date)}</li>`
        : '';

    // When today's rate is inside the normal range it is both the live price and
    // the price we plan on, so show it once rather than twice under two labels.
    const planLine = samePrice
        ? ''
        : `<li><span>${pricing.live ? 'We plan profit on' : 'Price we use'}</span><strong>${money(econ.pricePerQuintal)}<small>/qtl</small></strong>${tagEst}</li>`;

    const liveProfit = showLiveProfit
        ? `<p class="cw-profit-live">
                At today’s rate of ${money(pricing.live)}/qtl: <strong>${money(liveEcon.goodProfit)}</strong>
                <span class="cw-tag cw-tag-real">real price</span>
            </p>`
        : '';

    const why = reasons.slice(0, 2).map((r) => ({ tone: r.tone, text: r.text }));
    // A farmer wants to know why this one and not the others, so say it plainly.
    const sowing = ranked.filter((r) => r.inWindow);
    if (inWindow && sowing.length > 1) {
        const others = sowing[0].econ.goodProfit > 0;
        why.push({
            tone: 'good',
            text: others
                ? `Highest profit of the ${sowing.length} crops you can sow in ${MONTHS[month - 1]}: ${money(econ.goodProfit)} on ${acresLabel}.`
                : `One of ${sowing.length} crops you can sow in ${MONTHS[month - 1]}.`
        });
    }
    const topReasons = why.slice(0, 3).map((r) => `<li class="cw-why-${r.tone}">${esc(r.text)}</li>`).join('');

    const priceSrc = state.prices
        ? `Mandi prices: ${esc(state.region)}, ${esc(niceDate(state.prices.date))} · <a href="https://www.data.gov.in/resource/current-daily-price-various-commodities-various-markets-mandi" target="_blank" rel="noopener noreferrer">Agmarknet</a>`
        : 'The mandi feed is unavailable right now, so this uses the normal planning price.';

    return `
    <article class="cw-hero">
        <div class="cw-hero-left">
            <span class="cw-hero-tag">${inWindow
                ? '<i class="fas fa-star" aria-hidden="true"></i> Best match this month'
                : '<i class="fas fa-clock" aria-hidden="true"></i> Next best option'}</span>
            <h2 class="cw-hero-name"><span aria-hidden="true">${crop.emoji}</span> ${esc(crop.name)}</h2>
            <p class="cw-hero-local">${esc(crop.local)}</p>

            <ul class="cw-hero-why">${topReasons}</ul>

            <ul class="cw-hero-facts">
                <li><span>Sow in</span><strong>${crop.sow.map((m) => MONTHS[m - 1]).join(', ')}</strong></li>
                <li><span>Harvest</span><strong>${harvest.range}</strong></li>
                <li><span>Crop period</span><strong>${esc(crop.duration)}</strong></li>
                <li><span>Water needed</span><strong>${crop.waterMm} mm${crop.waterMm >= 1000 ? ' (high)' : crop.waterMm <= 350 ? ' (low)' : ''}</strong></li>
                <li><span>Soil</span><strong>${esc(crop.soil)}</strong></li>
                <li><span>Match score</span><strong>${score} / 100</strong></li>
            </ul>

            <details class="cw-hero-more">
                <summary>Risks to watch, a farming tip, and the cost split</summary>
                <ul class="cw-risk-list">
                    <li><strong>Watch for</strong> ${crop.risks.map(esc).join('; ')}</li>
                    <li><strong>Tip</strong> ${esc(crop.tip)}</li>
                </ul>
                <table class="cw-cost-table">
                    <caption>Cost per acre</caption>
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
        </div>

        <div class="cw-hero-right">
            <div class="cw-profit-card">
                <p class="cw-profit-label">Profit you can plan on · ${acresLabel}</p>
                <p class="cw-profit-big">${money(econ.goodProfit)}</p>
                <p class="cw-profit-sub">at ${money(econ.pricePerQuintal)}/qtl in a good year · ${econ.goodMargin}% margin</p>
                <p class="cw-profit-poor">In a poor year: <strong>${money(econ.poorProfit)}</strong> (${econ.poorMargin}%)</p>
                ${liveProfit}
            </div>

            <ul class="cw-money-list">
                ${liveLine}
                ${planLine}
                ${mspLine}
                <li><span>Cost to grow</span><strong>${money(econ.cost)}</strong>${tagEst}</li>
                <li><span>Sale value, good year</span><strong>${money(econ.goodRevenue)}</strong></li>
                <li><span>Sale value, poor year</span><strong>${money(econ.poorRevenue)}</strong></li>
            </ul>

            <ul class="cw-legend">
                <li><span class="cw-tag cw-tag-real">real</span> today’s government market data</li>
                <li><span class="cw-tag cw-tag-est">estimate</span> old government average, not your field</li>
            </ul>
            <p class="cw-note cw-note-src">${priceSrc}</p>
            <p class="cw-note"><i class="fas fa-circle-info" aria-hidden="true"></i> You harvest in ${harvest.range}. The price that day will be different from today’s — that is why we plan on the average, not on a good day.</p>
        </div>
    </article>`;
}

function renderWeatherPanel(best) {
    const w = state.weather;
    const crop = best.crop;

    if (!w) {
        return `
        <article class="cw-weather" id="cwWeatherPanel">
            <div class="cw-weather-head">
                <h3><i class="fas fa-cloud-sun" aria-hidden="true"></i> Weather for your ${esc(crop.name)}</h3>
                <button type="button" class="cw-weather-refresh" data-cw-weather-refresh><i class="fas fa-rotate" aria-hidden="true"></i> Try again</button>
            </div>
            <p class="cw-loading">Could not load the forecast. Check your connection and try again.</p>
        </article>`;
    }

    const advice = adviceFor(crop, w, state.month);
    const days = w.days.slice(0, 5).map((d, i) => {
        const date = new Date(`${d.iso}T12:00:00`);
        const dayLabel = i === 0 ? 'Today' : date.toLocaleDateString('en-IN', { weekday: 'short' });
        return `<li class="cw-day${d.rain >= 2 ? ' is-wet' : ''}">
            <span class="cw-day-name">${dayLabel}</span>
            <i class="fas ${weatherIcon(d.code)} cw-day-icon" title="${esc(WEATHER_CODES[d.code] || '')}" aria-hidden="true"></i>
            <span class="cw-day-temp">${Math.round(d.tmax)}°<small>/${Math.round(d.tmin)}°</small></span>
            <span class="cw-day-rain">${d.rain >= 0.1 ? d.rain.toFixed(1) + ' mm' : 'no rain'}</span>
        </li>`;
    }).join('');

    const updated = new Date(state.weatherAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

    return `
    <article class="cw-weather" id="cwWeatherPanel">
        <div class="cw-weather-head">
            <div>
                <h3><i class="fas fa-cloud-sun" aria-hidden="true"></i> Weather for your ${esc(crop.name)}</h3>
                <p class="cw-weather-place"><i class="fas fa-location-dot" aria-hidden="true"></i> ${esc(w.place)} · updated ${updated}</p>
            </div>
            <button type="button" class="cw-weather-refresh" data-cw-weather-refresh><i class="fas fa-rotate" aria-hidden="true"></i> Refresh</button>
        </div>

        <div class="cw-weather-body">
            <div class="cw-now">
                <p class="cw-now-temp">${Math.round(w.tnow)}°<span>${esc(WEATHER_CODES[w.code] || '')}</span></p>
                <ul class="cw-now-facts">
                    <li><i class="fas fa-droplet" aria-hidden="true"></i> ${w.humidity}% humidity</li>
                    <li><i class="fas fa-cloud-rain" aria-hidden="true"></i> ${w.rain7.toFixed(1)} mm in 7 days</li>
                    <li><i class="fas fa-temperature-half" aria-hidden="true"></i> ${Math.round(w.tmin)}° to ${Math.round(w.tmax)}°</li>
                    ${w.soil != null ? `<li><i class="fas fa-seedling" aria-hidden="true"></i> Soil moisture ${(w.soil * 100).toFixed(1)}%</li>` : ''}
                </ul>
            </div>
            <ul class="cw-days">${days}</ul>
        </div>

        <ul class="cw-advice">
            ${advice.map((a) => `
                <li class="cw-advice-${a.tone}">
                    <i class="fas ${a.icon}" aria-hidden="true"></i>
                    <div><strong>${esc(a.head)}</strong><p>${esc(a.text)}</p></div>
                </li>`).join('')}
        </ul>

        <p class="cw-weather-src">Forecast from <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a> for ${esc(w.place)}</p>
    </article>`;
}

function renderAlternatives(ranked) {
    const list = document.getElementById('cwAltList');
    const toggle = document.getElementById('cwAltToggle');
    if (!list) return;

    const others = ranked.slice(1);
    const shown = state.showAll ? others : others.slice(0, 3);

    // Money is shown only for crops that can actually go in the ground this
    // month. Listing a bigger profit against a crop that cannot be sown now is
    // exactly what made the old version confusing.
    list.innerHTML = shown.map(({ crop, econ, inWindow }) => `
        <li class="cw-alt-item${inWindow ? ' is-in-season' : ''}">
            <span class="cw-alt-emoji" aria-hidden="true">${crop.emoji}</span>
            <div class="cw-alt-main">
                <strong>${esc(crop.name)}</strong>
                <small>${inWindow
                    ? `You can sow it now · harvest ${harvestWindow(crop, state.month).range}`
                    : `Not this month · sow in ${crop.sow.map((m) => MONTHS[m - 1].slice(0, 3)).join(', ')}`}</small>
            </div>
            ${inWindow
                ? `<div class="cw-alt-money">
                <strong>${money(econ.goodProfit)}</strong>
                <small>good year · net</small>
            </div>`
                : '<div class="cw-alt-money cw-alt-later"><i class="fas fa-clock" aria-hidden="true"></i></div>'}
        </li>`).join('');

    if (toggle) {
        toggle.hidden = others.length <= 3;
        toggle.textContent = state.showAll ? 'Show fewer crops' : `Show all ${others.length} other crops`;
    }
}

/* ------------------------------------------------------------------ setup */

function bind() {
    const monthSelect = document.getElementById('cwMonth');
    if (monthSelect && !monthSelect.options.length) {
        monthSelect.innerHTML = MONTHS.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('');
        monthSelect.value = String(state.month);
        monthSelect.addEventListener('change', () => {
            state.month = Number(monthSelect.value);
            state.showAll = false;
            render();
        });
    }

    const stateSelect = document.getElementById('cwState');
    if (stateSelect && !stateSelect.options.length) {
        stateSelect.innerHTML = STATES.map((s) => `<option value="${s.name}">${s.name}</option>`).join('')
            + '<option value="__device">Use my location</option>';
        stateSelect.value = state.region;
        stateSelect.addEventListener('change', async () => {
            if (stateSelect.value === '__device') {
                const got = await locate();
                if (!got) {
                    stateSelect.value = state.region;
                    return;
                }
                state.usingDevice = true;
            } else {
                state.region = stateSelect.value;
                state.usingDevice = false;
            }
            state.showAll = false;
            render();
            await Promise.all([loadWeather(), loadPrices()]);
        });
    }

    const acresInput = document.getElementById('cwAcres');
    if (acresInput) {
        acresInput.value = String(state.acres);
        const update = () => {
            const v = parseFloat(acresInput.value);
            state.acres = Number.isFinite(v) && v > 0 ? Math.min(v, 1000) : 1;
            render();
        };
        acresInput.addEventListener('input', update);
        document.querySelectorAll('[data-cw-acre]').forEach((btn) => {
            btn.addEventListener('click', () => {
                acresInput.value = btn.dataset.cwAcre;
                update();
            });
        });
    }

    const toggle = document.getElementById('cwAltToggle');
    if (toggle) {
        toggle.addEventListener('click', () => {
            state.showAll = !state.showAll;
            render();
        });
    }

    // The weather panel is rebuilt with each crop, so its button is delegated.
    document.addEventListener('click', (e) => {
        if (e.target.closest && e.target.closest('[data-cw-weather-refresh]')) {
            state.weatherAt = 0;
            loadWeather();
        }
    });
}

async function locate() {
    const pos = await new Promise((resolve) => {
        if (!navigator.geolocation) return resolve(null);
        const timer = setTimeout(() => resolve(null), 8000);
        navigator.geolocation.getCurrentPosition(
            (p) => { clearTimeout(timer); resolve(p); },
            () => { clearTimeout(timer); resolve(null); },
            { timeout: 7000, maximumAge: 30 * 60 * 1000 }
        );
    });
    if (!pos) return false;
    state.deviceCoords = {
        lat: pos.coords.latitude.toFixed(3),
        lon: pos.coords.longitude.toFixed(3),
        label: 'Your location'
    };
    return true;
}

export async function initCropPlanner() {
    if (!state.ready) {
        bind();
        state.ready = true;
    }
    render();

    if (!state.weather || Date.now() - state.weatherAt > REFRESH_MS) loadWeather();

    if (!state.prices || Date.now() - state.pricesAt > REFRESH_MS) loadPrices();
    else render();

    if (!state.timer) {
        state.timer = setInterval(() => {
            if (document.visibilityState === 'visible' && document.getElementById('cwResult')) {
                state.weatherAt = 0;
                loadWeather();
                if (Date.now() - state.pricesAt > REFRESH_MS) loadPrices();
            }
        }, REFRESH_MS);
    }
}

window.initCropPlanner = initCropPlanner;
