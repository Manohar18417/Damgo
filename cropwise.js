/**
 * CropWise — soil-first crop recommendation on live data.
 *
 * Nothing on this screen is invented:
 *  - the place is searched live (Open-Meteo geocoding),
 *  - the weather is live at that point (Open-Meteo forecast),
 *  - the price is today's mandi rate (Agmarknet via dharun.dev).
 * Only the cost of cultivation is a government average, and it is labelled so.
 */
import { CROPS, cropEconomics } from './crop-planner-data.js';

const GEO_API = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_API = 'https://api.open-meteo.com/v1/forecast';
const MANDI_API = 'https://api.dharun.dev/v1/mandi';

const STORE_KEY = 'damgoCropWiseV1';
const PRICE_CACHE_KEY = 'damgoCropWisePricesV2';
const PRICE_CACHE_MAX_AGE = 24 * 60 * 60 * 1000;

/* --------------------------------------------------------------- data bits */

/** Which soils each crop can actually grow in. */
const SOILS = {
    'green-gram': ['black', 'red', 'loamy', 'sandy', 'clay'],
    sesame: ['sandy', 'red', 'loamy'],
    maize: ['sandy', 'loamy', 'clay', 'red', 'black'],
    cotton: ['black', 'red', 'loamy'],
    paddy: ['clay', 'silt', 'loamy'],
    'red-gram': ['black', 'red', 'loamy'],
    groundnut: ['sandy', 'red', 'loamy'],
    sorghum: ['black', 'red', 'loamy', 'sandy'],
    'bengal-gram': ['black', 'loamy', 'clay'],
    'green-chilli': ['loamy', 'red', 'black', 'sandy'],
    tomato: ['loamy', 'red', 'silt', 'sandy'],
    onion: ['loamy', 'sandy', 'silt', 'black'],
    banana: ['loamy', 'silt', 'clay']
};

const SOIL_LABEL = {
    black: 'black soil', red: 'red soil', sandy: 'sandy soil', loamy: 'loamy soil',
    clay: 'clay soil', silt: 'silt soil', chalky: 'chalky soil'
};

const SEASON_MONTHS = { kharif: [6, 7, 8, 9], rabi: [10, 11, 12, 1], zaid: [2, 3, 4, 5] };
const SEASON_LABEL = { kharif: 'Kharif', rabi: 'Rabi', zaid: 'Zaid' };

/** Crops that cannot run on rain alone need more water than 600 mm. */
const RAIN_ONLY_LIMIT = 600;

/**
 * The crop list only knows five practical soil groups. The field guide below
 * still explains all seven Indian soil types, and chalky is treated as the
 * dry, lime-rich soil it behaves like.
 */
const GUIDE_TO_CROPWISE_SOIL = { black: 'black', red: 'red', sandy: 'sandy', loamy: 'loamy', clay: 'clay', silt: 'silt', chalky: 'sandy' };

const SOIL_GUIDE = [
    {
        id: 'black', name: 'Black soil', local: 'నల్ల రేగడి · काली मिट्टी', swatch: '#3b3a36',
        where: 'Maharashtra, Madhya Pradesh, Gujarat, Telangana, Rayalaseema, Vidarbha',
        feel: 'Dark, sticky when wet, cracks wide open when dry.',
        holds: 'Holds water and nutrients very well',
        watch: 'Heavy — drain it in the rains. Plough when it is dry, never when wet.',
        crops: 'Cotton, soybean, jowar, chana, tur, wheat'
    },
    {
        id: 'red', name: 'Red soil', local: 'ఎర్ర నేల · लाल मिट्टी', swatch: '#a44b34',
        where: 'Andhra Pradesh, Telangana, Tamil Nadu, Karnataka, Odisha, Jharkhand',
        feel: 'Reddish or brown, light and crumbly, warms up fast.',
        holds: 'Drains fast, low in nitrogen and phosphorus',
        watch: 'Needs compost and a pulse crop every year to keep it fertile.',
        crops: 'Groundnut, red gram, millets, green gram, tobacco, chilli'
    },
    {
        id: 'sandy', name: 'Sandy soil', local: 'ఇసుక నేల · रेतीली मिट्टी', swatch: '#d9b87f',
        where: 'Coastal Andhra, Tamil Nadu coast, Rajasthan, Gujarat coast',
        feel: 'Gritty, runs through your fingers, water disappears quickly.',
        holds: 'Drains very fast, holds almost no nutrients',
        watch: 'Water little and often. Add farmyard manure every season.',
        crops: 'Groundnut, green gram, sesame, pearl millet, watermelon'
    },
    {
        id: 'loamy', name: 'Loamy soil', local: 'లోమీ నేల · दोमट मिट्टी', swatch: '#6b5334',
        where: 'Indo-Gangetic plains, delta areas, most irrigated belts',
        feel: 'Dark and crumbly, holds together when squeezed but breaks apart easily.',
        holds: 'Best of both — water and air, rich in humus',
        watch: 'Almost every crop grows well. Keep adding organic matter.',
        crops: 'Paddy, wheat, maize, sugarcane, vegetables'
    },
    {
        id: 'clay', name: 'Clay soil', local: 'బంక నేల · चिकनी मिट्टी', swatch: '#7d6a58',
        where: 'River deltas, Krishna and Godavari banks, low-lying paddy lands',
        feel: 'Sticky, rolls into a ball, water stands on top after rain.',
        holds: 'Holds water for days, poor drainage',
        watch: 'Never plough wet clay. Make bunds and drainage channels.',
        crops: 'Paddy, banana, sugarcane, jute'
    },
    {
        id: 'silt', name: 'Silt soil', local: 'ఒండ్రు నేల · गाद मिट्टी', swatch: '#a89478',
        where: 'Flood plains, river beds, canal command areas',
        feel: 'Smooth and floury when dry, slippery when wet.',
        holds: 'Retains moisture well, very fertile',
        watch: 'Can pack hard and crust after rain — break the crust before sowing.',
        crops: 'Paddy, wheat, banana, vegetables, maize'
    },
    {
        id: 'chalky', name: 'Chalky soil', local: 'సున్నపు నేల · चूना मिट्टी', swatch: '#e2ddcd',
        where: 'Kutch, Rajasthan, parts of Karnataka',
        feel: 'Pale, stony, whitish lumps, drains in seconds.',
        holds: 'Drains fast, raises soil pH, locks up iron and zinc',
        watch: 'Add plenty of compost and green manure. Watch for yellowing leaves.',
        crops: 'Millets, barley, mustard, pulses'
    }
];

const WATER_GUIDE = [
    {
        id: 'rainfall', name: 'Rain only', icon: 'fa-cloud-showers-heavy',
        best: 'Crops that need up to 600 mm of water',
        crops: ['Millets', 'Pulses', 'Groundnut', 'Sesame', 'Cotton'],
        plan: 'In Andhra and Telangana 80% of rain falls between June and September. Sow with the first good rain and use a straw mulch to keep moisture.',
        watch: 'One long dry spell in flowering can cut the yield in half. Keep a small open well or farm pond as backup.'
    },
    {
        id: 'irrigation', name: 'Irrigation', icon: 'fa-faucet-drip',
        best: 'Every crop, including paddy, banana and vegetables',
        crops: ['Paddy', 'Banana', 'Sugarcane', 'Chilli', 'Tomato'],
        plan: 'Drip or sprinkler saves 30–50% of water against flood irrigation. Water at early morning; measure how much you give.',
        watch: 'Do not water every day. Check the soil 5 cm deep first — if it is damp, wait.'
    },
    {
        id: 'both', name: 'Both', icon: 'fa-water',
        best: 'Crops that need some rain plus one or two waterings',
        crops: ['Maize', 'Cotton', 'Red gram', 'Chilli', 'Onion'],
        plan: 'Use the rain for the early weeks and irrigate only in the dry weeks — at flowering and at pod or grain filling.',
        watch: 'Do not irrigate right before heavy rain. Waterlogging after a good shower is a common way to lose a crop.'
    }
];

const IRRIGATION_WAY = {
    paddy: 'Keep the field flooded 2–5 cm',
    banana: 'Drip or basin, every 3–5 days',
    maize: 'Furrow or drip at knee height and tasselling',
    cotton: 'Drip; water at squaring and boll formation',
    'red-gram': 'Light irrigations at flowering and pod filling',
    groundnut: 'Sprinkler at pegging and pod filling',
    sorghum: 'One or two light waterings if the rain stops',
    'bengal-gram': 'One light watering at flowering',
    'green-chilli': 'Drip; avoid wetting the leaves',
    onion: 'Drip or furrow; stop water 10 days before harvest',
    tomato: 'Drip with mulch, every 2–3 days',
    'green-gram': 'Mostly rain-fed; one watering if flowering turns dry',
    sesame: 'Rarely irrigated; one watering at flowering'
};

const BUDGETS = {
    low: { min: 10000, max: 50000, label: '₹10,000 – ₹50,000' },
    medium: { min: 50000, max: 100000, label: '₹50,000 – ₹1,00,000' },
    high: { min: 100000, max: 200000, label: '₹1,00,000 – ₹2,00,000' },
    premium: { min: 200000, max: null, label: 'Above ₹2,00,000' }
};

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

const state = {
    place: null,          // { name, district, stateName, lat, lon }
    weather: null,
    weatherAt: 0,
    prices: null,         // { map: Map, date }
    pricesAt: 0,
    loadingPlace: false,
    timer: null,
    seq: 0,
    ready: false
};

/* ----------------------------------------------------------------- helpers */

const $ = (id) => document.getElementById(id);

function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, (ch) => (
        { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
    ));
}

function money(value) {
    const n = Math.round(Number(value) || 0);
    return '₹' + n.toLocaleString('en-IN');
}

function todayMonth() {
    return new Date().getMonth() + 1;
}

function seasonForMonth(month) {
    if (SEASON_MONTHS.kharif.includes(month)) return 'kharif';
    if (SEASON_MONTHS.rabi.includes(month)) return 'rabi';
    return 'zaid';
}

function niceDate(iso) {
    const d = new Date(iso + 'T00:00:00');
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function clockText(ms) {
    return new Date(ms).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

function describeWeather(code) {
    if (code === 0) return { text: 'Clear sky', icon: 'fa-sun', tone: 'sun' };
    if (code <= 2) return { text: 'Partly cloudy', icon: 'fa-cloud-sun', tone: 'sun' };
    if (code === 3) return { text: 'Cloudy', icon: 'fa-cloud', tone: 'cloud' };
    if (code === 45 || code === 48) return { text: 'Fog', icon: 'fa-smog', tone: 'cloud' };
    if (code >= 51 && code <= 57) return { text: 'Light drizzle', icon: 'fa-cloud-rain', tone: 'rain' };
    if (code >= 61 && code <= 67) return { text: 'Rain', icon: 'fa-cloud-showers-heavy', tone: 'rain' };
    if (code >= 71 && code <= 77) return { text: 'Snow', icon: 'fa-snowflake', tone: 'cloud' };
    if (code >= 80 && code <= 82) return { text: 'Rain showers', icon: 'fa-cloud-showers-heavy', tone: 'rain' };
    if (code >= 95) return { text: 'Thunderstorm', icon: 'fa-bolt', tone: 'rain' };
    return { text: 'Fair', icon: 'fa-cloud-sun', tone: 'sun' };
}

/* ------------------------------------------------------------- live fetches */

async function geocode(query) {
    const params = new URLSearchParams({ name: query, count: '5', language: 'en', format: 'json' });
    const res = await fetch(`${GEO_API}?${params}`);
    if (!res.ok) throw new Error('place ' + res.status);
    const payload = await res.json();
    const hits = Array.isArray(payload.results) ? payload.results : [];
    const india = hits.find((hit) => hit.country_code === 'IN') || null;
    return { place: india, anyHit: hits[0] || null };
}

async function fetchWeather(lat, lon) {
    const params = new URLSearchParams({
        latitude: String(lat),
        longitude: String(lon),
        current: 'temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m',
        daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max',
        hourly: 'soil_moisture_3_to_9cm',
        timezone: 'auto',
        forecast_days: '7'
    });
    const res = await fetch(`${WEATHER_API}?${params}`);
    if (!res.ok) throw new Error('weather ' + res.status);
    const data = await res.json();
    const daily = data.daily || {};
    const rain = (daily.precipitation_sum || []).map(Number);
    const current = data.current || {};
    const hourly = data.hourly?.soil_moisture_3_to_9cm || [];
    const soil = hourly.filter((v) => typeof v === 'number' && Number.isFinite(v)).pop();

    return {
        temp: Number(current.temperature_2m),
        humidity: Number(current.relative_humidity_2m),
        wind: Number(current.wind_speed_10m),
        code: Number(current.weather_code),
        tmax: Math.max(...(daily.temperature_2m_max || []).map(Number)),
        tmin: Math.min(...(daily.temperature_2m_min || []).map(Number)),
        rain7: rain.reduce((sum, v) => sum + (Number.isFinite(v) ? v : 0), 0),
        rain3: rain.slice(0, 3).reduce((sum, v) => sum + (Number.isFinite(v) ? v : 0), 0),
        soil: typeof soil === 'number' ? soil : null,
        days: (daily.time || []).map((day, i) => ({
            date: day,
            max: Number(daily.temperature_2m_max?.[i]),
            min: Number(daily.temperature_2m_min?.[i]),
            code: Number(daily.weather_code?.[i]),
            rain: Number(daily.precipitation_sum?.[i]),
            chance: Number(daily.precipitation_probability_max?.[i] ?? 0)
        }))
    };
}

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

async function fetchPrices(stateName) {
    const cached = readPriceCache()[stateName];
    if (cached && Date.now() - cached.at < PRICE_CACHE_MAX_AGE) {
        return { map: new Map(cached.prices), date: cached.date, cached: true };
    }

    const params = new URLSearchParams({ state: stateName, limit: '1000' });
    const res = await fetch(`${MANDI_API}?${params}`, { cache: 'no-store' });
    if (!res.ok) throw new Error('mandi ' + res.status);
    const payload = await res.json();
    const rows = Array.isArray(payload.data) ? payload.data : [];
    if (!rows.length) throw new Error('no rows');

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
        map.set(id, list[Math.floor(list.length / 2)]); // median = typical rate
    }

    const date = rows[0]?.date || new Date().toISOString().slice(0, 10);
    if (map.size) {
        const all = readPriceCache();
        all[stateName] = { prices: [...map], date, at: Date.now() };
        try { localStorage.setItem(PRICE_CACHE_KEY, JSON.stringify(all)); } catch { /* ignore */ }
    }
    return { map, date };
}

/* ------------------------------------------------------------------ ranking */

function waterFits(crop, waterSource) {
    if (waterSource === 'irrigation' || waterSource === 'both') return true;
    return crop.waterMm <= RAIN_ONLY_LIMIT;
}

/** The day's mandi rate, only if it is sane for this crop. */
function priceFor(crop) {
    const live = state.prices?.map.get(crop.id) ?? null;
    if (!live) return { value: crop.price, live: null, used: 'planning' };
    const ratio = live / crop.price;
    if (ratio > 1.6 || ratio < 0.6) return { value: crop.price, live, used: 'planning', outlier: true };
    return { value: live, live, used: 'mandi' };
}

function reasonsFor(crop, soil, season, waterSource, weather) {
    const list = [];
    list.push({ tone: 'good', text: `${crop.name} grows well in ${SOIL_LABEL[soil]}, which is what you selected.` });
    list.push({ tone: 'good', text: `It is sown in ${SEASON_LABEL[season]} — ${crop.duration} to harvest.` });

    if (weather) {
        const soilMoisture = weather.soil != null ? weather.soil * 100 : null;
        if (crop.waterMm >= 1000) {
            list.push({ tone: weather.rain7 < 15 ? 'warn' : 'good', text: weather.rain7 < 15
                ? 'It needs a lot of water. Only go ahead if your borewell or canal is reliable.'
                : `${weather.rain7.toFixed(0)} mm of rain is forecast this week, which helps this water-hungry crop.` });
        } else if (crop.waterMm <= 350) {
            list.push({ tone: 'good', text: 'It is a low-water crop, so a dry week will not hurt it.' });
        } else {
            list.push({ tone: 'good', text: `It needs about ${crop.waterMm} mm of water in total — plan irrigation around it.` });
        }
        if (weather.tmax >= 40) list.push({ tone: 'warn', text: `${weather.tmax.toFixed(0)}°C is forecast this week. Water early morning and late evening.` });
        if (weather.tmin <= 8) list.push({ tone: 'warn', text: `${weather.tmin.toFixed(0)}°C nights are forecast. Cold slows germination — sow a few days later.` });
        if (soilMoisture != null && soilMoisture < 10) list.push({ tone: 'warn', text: `Soil moisture is only ${soilMoisture.toFixed(1)}% — water the field before sowing.` });
    }

    if (waterSource === 'rainfall' && crop.waterMm > 400) {
        list.push({ tone: 'warn', text: 'You chose rain only. This crop may need one or two emergency waterings.' });
    }

    return list.slice(0, 4);
}

function rank() {
    const soil = $('soilType')?.value || '';
    const season = $('season')?.value || '';
    const waterSource = $('waterSource')?.value || '';
    const acres = Math.max(0.1, Number($('farmSize')?.value) || 1);
    const budgetKey = $('budget')?.value || '';
    const budget = BUDGETS[budgetKey] || null;

    if (!soil || !season || !waterSource || !state.place) return null;

    const months = SEASON_MONTHS[season];

    const base = CROPS.filter((crop) => (SOILS[crop.id] || []).includes(soil));

    let pool = base.filter((crop) => crop.sow.some((m) => months.includes(m)) && waterFits(crop, waterSource));
    let relaxed = null;
    if (!pool.length) {
        pool = base.filter((crop) => waterFits(crop, waterSource));
        relaxed = 'season';
    }
    if (!pool.length) {
        pool = base;
        relaxed = 'season+water';
    }

    const items = pool.map((crop) => {
        const pricing = priceFor(crop);
        const econ = cropEconomics(crop, acres, pricing.value);
        const overBudget = budget && budget.max !== null && econ.cost > budget.max;
        const reasons = reasonsFor(crop, soil, season, waterSource, state.weather);
        return { crop, pricing, econ, overBudget, reasons, perAcre: econ.goodProfit / acres };
    });

    const allOverBudget = items.length > 0 && items.every((item) => item.overBudget);

    items.sort((a, b) => {
        // Nothing is affordable: lead with the cheapest so the farmer sees the
        // smallest gap to close, not the biggest profit they cannot reach.
        if (allOverBudget) return a.econ.cost - b.econ.cost;
        if (a.overBudget !== b.overBudget) return a.overBudget ? 1 : -1;
        return b.perAcre - a.perAcre;
    });

    return { items, relaxed, allOverBudget, acres, budget, budgetKey, soil, season, waterSource };
}

/* ------------------------------------------------------------------- render */

function renderWeather() {
    const box = $('cw2Weather');
    if (!box) return;

    if (!state.place) {
        box.className = 'cw2-live-card cw2-live-empty';
        box.innerHTML = '<i class="fas fa-location-dot" aria-hidden="true"></i>'
            + '<p>Type your village above. We read the live weather at your farm and today\'s mandi prices, then tell you the one crop that fits.</p>';
        return;
    }

    const w = state.weather;
    const where = [state.place.name, state.place.district, state.place.stateName].filter(Boolean).join(', ');

    if (!w) {
        box.className = 'cw2-live-card cw2-live-empty';
        box.innerHTML = `<i class="fas fa-spinner fa-spin" aria-hidden="true"></i><p>Reading live weather for ${esc(where)}…</p>`;
        return;
    }

    const now = describeWeather(w.code);
    const days = w.days.slice(1, 5).map((day) => {
        const d = describeWeather(day.code);
        const label = new Date(day.date + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short' });
        return `<li class="cw2-day">
            <span class="cw2-day-name">${esc(label)}</span>
            <i class="fas ${d.icon}" aria-hidden="true"></i>
            <strong>${Math.round(day.max)}°<span>/${Math.round(day.min)}°</span></strong>
            <small>${day.rain > 0 ? day.rain.toFixed(0) + ' mm' : 'no rain'}</small>
        </li>`;
    }).join('');

    box.className = 'cw2-live-card';
    box.innerHTML = `
        <div class="cw2-live-head">
            <div>
                <p class="cw2-live-eyebrow"><i class="fas fa-location-dot" aria-hidden="true"></i> Live weather at your farm</p>
                <h3>${esc(where)}</h3>
            </div>
            <span class="cw2-tag cw2-tag-real">REAL · ${esc(clockText(state.weatherAt))}</span>
        </div>
        <div class="cw2-live-body">
            <div class="cw2-now">
                <div class="cw2-now-temp"><i class="fas ${now.icon}" aria-hidden="true"></i>${Math.round(w.temp)}°</div>
                <p>${esc(now.text)}</p>
                <div class="cw2-now-chips">
                    <span><i class="fas fa-droplet" aria-hidden="true"></i> ${Math.round(w.humidity)}% humidity</span>
                    <span><i class="fas fa-cloud-rain" aria-hidden="true"></i> ${w.rain3.toFixed(1)} mm in 3 days</span>
                    <span><i class="fas fa-wind" aria-hidden="true"></i> ${Math.round(w.wind)} km/h</span>
                    ${w.soil != null ? `<span><i class="fas fa-seedling" aria-hidden="true"></i> soil moisture ${(w.soil * 100).toFixed(1)}%</span>` : ''}
                </div>
            </div>
            <ul class="cw2-days">${days}</ul>
        </div>
        <p class="cw2-live-foot">Forecast from <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> for ${esc(where)}.</p>`;
}

function renderBest(result) {
    const box = $('cw2Best');
    if (!box) return;

    if (!state.place) { box.innerHTML = ''; return; }

    const soil = $('soilType')?.value;
    const season = $('season')?.value;
    const water = $('waterSource')?.value;
    const acres = Number($('farmSize')?.value) || 1;

    if (!soil || !season || !water) {
        box.innerHTML = `<div class="cw2-ask">
            <h3>Two more answers needed</h3>
            <p>Pick your ${!soil ? 'soil type' : !season ? 'season' : 'water source'} on the left and the crop appears here.</p>
        </div>`;
        return;
    }

    if (!result || !result.items.length) {
        box.innerHTML = `<div class="cw2-ask"><h3>No crop fits these answers</h3>
            <p>Try another soil type, or change the season. Nothing in our list grows in ${esc(SOIL_LABEL[soil] || soil)} during ${esc(SEASON_LABEL[season] || season)} with that water source.</p></div>`;
        return;
    }

    const best = result.items[0];
    const crop = best.crop;
    const econ = best.econ;
    const pricing = best.pricing;
    const acresText = acres === 1 ? '1 acre' : `${acres} acres`;
    const liveLine = pricing.used === 'mandi'
        ? `at today's ${money(pricing.value)}/qtl`
        : `at a planning price of ${money(pricing.value)}/qtl`;

    const liveRow = pricing.live
        ? `<div class="cw2-money-row cw2-row-live">
                <span>Today's mandi rate <em>${esc(state.place.stateName || '')}</em></span>
                <strong>${money(pricing.live)}<small>/qtl</small></strong>
                <span class="cw2-tag cw2-tag-real">REAL · ${esc(niceDate(state.prices?.date || ''))}</span>
            </div>`
        : `<div class="cw2-money-row">
                <span>Today's mandi rate</span>
                <strong class="cw2-muted">not listed</strong>
                <span class="cw2-tag cw2-tag-off">NO DATA</span>
            </div>`;

    box.innerHTML = `
        <article class="cw2-hero">
            <div class="cw2-hero-glow" aria-hidden="true"></div>
            <div class="cw2-hero-top">
                <span class="cw2-ribbon"><i class="fas fa-star" aria-hidden="true"></i> Best crop for your farm</span>
                <span class="cw2-hero-place"><i class="fas fa-map-marker-alt" aria-hidden="true"></i> ${esc(state.place.name || '')}</span>
            </div>
            <div class="cw2-hero-main">
                <div class="cw2-hero-crop">
                    <div class="cw2-crop-badge">${crop.emoji}</div>
                    <div>
                        <h2>${esc(crop.name)}</h2>
                        <p class="cw2-crop-local">${esc(crop.local)}</p>
                    </div>
                </div>
                <div class="cw2-hero-profit">
                    <span>Profit you can plan on · ${esc(acresText)}</span>
                    <strong>${money(econ.goodProfit)}</strong>
                    <small>${esc(liveLine)}</small>
                </div>
            </div>
            <ul class="cw2-reasons">
                ${best.reasons.map((r) => `<li class="cw2-reason is-${r.tone}">
                    <i class="fas ${r.tone === 'warn' ? 'fa-triangle-exclamation' : 'fa-circle-check'}" aria-hidden="true"></i>
                    <span>${esc(r.text)}</span></li>`).join('')}
            </ul>
            <div class="cw2-hero-facts">
                <div><span>Harvest in</span><strong>${esc(crop.duration)}</strong></div>
                <div><span>Water needed</span><strong>${crop.waterMm} mm</strong></div>
                <div><span>Best soil</span><strong>${esc(crop.soil.split(';')[0])}</strong></div>
                <div><span>You will spend</span><strong>${money(econ.cost)}<em class="cw2-inline-tag">ESTIMATE</em></strong></div>
            </div>
            ${best.overBudget ? `<p class="cw2-warn"><i class="fas fa-triangle-exclamation" aria-hidden="true"></i> ${result.allOverBudget
                ? `No crop in this soil and season fits ${esc(result.budget?.label || 'your budget')}. This is the cheapest one — about ${money(econ.cost)} for ${esc(acresText)}.`
                : `This costs about ${money(econ.cost)} for ${esc(acresText)} — more than your chosen budget of ${esc(result.budget?.label || '')}.`}</p>` : ''}
        </article>

        <section class="cw2-money">
            <div class="cw2-money-head">
                <h3>The money, honestly</h3>
                <p>Green means today's real government market data. Yellow means an estimate you should not treat as a promise.</p>
            </div>
            ${liveRow}
            <div class="cw2-money-row">
                <span>We plan profit on</span>
                <strong>${money(pricing.value)}<small>/qtl</small></strong>
                <span class="cw2-tag cw2-tag-est">ESTIMATE</span>
            </div>
            <div class="cw2-money-row">
                <span>MSP</span>
                <strong>${crop.msp ? money(crop.msp) + '<small>/qtl</small>' : '<span class="cw2-muted">not notified</span>'}</strong>
                <span class="cw2-tag cw2-tag-gov">GOVT</span>
            </div>
            <div class="cw2-money-row">
                <span>Cost to grow ${esc(acresText)}</span>
                <strong>${money(econ.cost)}</strong>
                <span class="cw2-tag cw2-tag-est">ESTIMATE</span>
            </div>
            <div class="cw2-money-row">
                <span>Sale value in a good year</span>
                <strong>${money(econ.goodRevenue)}</strong>
                <span class="cw2-tag cw2-tag-est">ESTIMATE</span>
            </div>
            <div class="cw2-money-row">
                <span>Sale value in a poor year</span>
                <strong>${money(econ.poorRevenue)}</strong>
                <span class="cw2-tag cw2-tag-est">ESTIMATE</span>
            </div>
            <p class="cw2-money-note">In a poor year you would still make about <strong>${money(econ.poorProfit)}</strong>. Prices move — check the mandi on the day you sell.</p>
        </section>`;
}

function renderAlts(result) {
    const box = $('cw2Alts');
    if (!box) return;

    if (!result || result.items.length < 2) { box.innerHTML = ''; return; }

    const rest = result.items.slice(1, 4);
    const acres = result.acres;
    box.innerHTML = `
        <section class="cw2-alts">
            <h3>Other crops that fit your farm</h3>
            <div class="cw2-alt-grid">
                ${rest.map((item) => `
                    <article class="cw2-alt">
                        <div class="cw2-alt-head">
                            <span class="cw2-alt-emoji">${item.crop.emoji}</span>
                            <h4>${esc(item.crop.name)}</h4>
                        </div>
                        <p>${money(item.econ.goodProfit)} profit on ${esc(acres === 1 ? '1 acre' : acres + ' acres')}</p>
                        <small>${esc(item.crop.duration)} · ${item.crop.waterMm} mm water</small>
                    </article>`).join('')}
            </div>
            ${result.relaxed ? `<p class="cw2-note"><i class="fas fa-circle-info" aria-hidden="true"></i> No crop is sown in ${esc(SEASON_LABEL[result.season] || result.season)} in this soil, so these are the closest fits.</p>` : ''}
        </section>`;
}

function renderBudgetHint(result) {
    const hint = $('budgetHint');
    if (!hint) return;

    const budget = $('budget')?.value;
    if (!result || !budget || !result.items.length) { hint.textContent = ''; hint.className = 'cw2-hint cw2-hint-line'; return; }

    const acres = result.acres;
    const cheapest = result.items.reduce((a, b) => (a.econ.cost <= b.econ.cost ? a : b));
    const cap = BUDGETS[budget]?.max;

    if (cap !== null && cheapest.econ.cost > cap) {
        hint.className = 'cw2-hint cw2-hint-line is-warn';
        hint.textContent = `Even the cheapest fit, ${cheapest.crop.name}, needs about ${money(cheapest.econ.cost)} for ${acres} acres — above your budget.`;
    } else {
        hint.className = 'cw2-hint cw2-hint-line';
        hint.textContent = `${cheapest.crop.name} is the cheapest fit: about ${money(cheapest.econ.cost)} for ${acres === 1 ? '1 acre' : acres + ' acres'}.`;
    }
}

function render() {
    const result = rank();
    renderWeather();
    renderBest(result);
    renderAlts(result);
    renderBudgetHint(result);
}

/* -------------------------------------------------------------- live wiring */

function saveInputs() {
    try {
        localStorage.setItem(STORE_KEY, JSON.stringify({
            location: $('farmLocation')?.value || '',
            soil: $('soilType')?.value || '',
            size: $('farmSize')?.value || '',
            season: $('season')?.value || '',
            water: $('waterSource')?.value || '',
            budget: $('budget')?.value || '',
            place: state.place
        }));
    } catch { /* ignore */ }
}

function restoreInputs() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
        if (!saved) return false;
        if (saved.location) $('farmLocation').value = saved.location;
        if (saved.soil) $('soilType').value = saved.soil;
        if (saved.size) $('farmSize').value = saved.size;
        if (saved.season) $('season').value = saved.season;
        if (saved.water) $('waterSource').value = saved.water;
        if (saved.budget) $('budget').value = saved.budget;
        if (saved.place) state.place = saved.place;
        return Boolean(saved.place);
    } catch {
        return false;
    }
}

async function loadPlace(query) {
    const hint = $('cw2PlaceHint');
    const seq = ++state.seq;

    if (!query || query.trim().length < 2) {
        state.place = null;
        if (hint) { hint.textContent = ''; hint.className = 'cw2-hint'; }
        render();
        return;
    }

    state.loadingPlace = true;
    if (hint) { hint.textContent = 'Looking up your village…'; hint.className = 'cw2-hint'; }

    try {
        const { place, anyHit } = await geocode(query.trim());
        if (seq !== state.seq) return;

        if (!place) {
            state.place = null;
            if (hint) {
                hint.textContent = anyHit
                    ? `Found ${anyHit.name} in ${anyHit.country || 'another country'} — DAMGO covers India only.`
                    : 'We could not find that place. Try the district name, e.g. "Guntur".';
                hint.className = 'cw2-hint is-warn';
            }
            render();
            return;
        }

        state.place = {
            name: place.name,
            district: place.admin2 || '',
            stateName: place.admin1 || '',
            lat: place.latitude,
            lon: place.longitude
        };

        if (hint) {
            hint.textContent = `Found: ${[place.name, place.admin2, place.admin1].filter(Boolean).join(', ')}`;
            hint.className = 'cw2-hint is-ok';
        }

        if (!$('season')?.value) {
            const auto = seasonForMonth(todayMonth());
            $('season').value = auto;
        }

        saveInputs();
        render();
        await loadLive();
    } catch (err) {
        if (seq !== state.seq) return;
        console.warn('CropWise place lookup failed:', err);
        if (hint) { hint.textContent = 'Could not reach the place service. Check your internet and type the name again.'; hint.className = 'cw2-hint is-warn'; }
    } finally {
        state.loadingPlace = false;
    }
}

async function loadLive() {
    if (!state.place) return;
    const place = state.place;

    state.weather = null;
    render();

    try {
        const weather = await fetchWeather(place.lat, place.lon);
        if (state.place !== place) return;
        state.weather = weather;
        state.weatherAt = Date.now();
    } catch (err) {
        console.warn('CropWise weather failed:', err);
    }

    if (state.place.stateName) {
        try {
            const prices = await fetchPrices(state.place.stateName);
            if (state.place !== place) return;
            state.prices = prices;
            state.pricesAt = Date.now();
        } catch (err) {
            console.warn('CropWise prices failed:', err);
        }
    }

    render();
}

function initCropWise() {
    const form = $('advisoryForm');
    if (!form || state.ready) { if (state.ready) render(); return; }
    state.ready = true;

    const hadSaved = restoreInputs();

    form.addEventListener('submit', function (event) {
        event.preventDefault();
        saveInputs();
        if (!state.place && $('farmLocation')?.value) loadPlace($('farmLocation').value);
        else { loadLive(); render(); }
    });

    let placeTimer = null;
    $('farmLocation')?.addEventListener('input', function () {
        clearTimeout(placeTimer);
        const value = this.value;
        placeTimer = setTimeout(() => loadPlace(value), 700);
    });

    ['soilType', 'season', 'waterSource', 'budget'].forEach((id) => {
        $(id)?.addEventListener('change', function () { saveInputs(); render(); });
    });

    $('farmSize')?.addEventListener('input', function () { saveInputs(); render(); });

    if (!hadSaved) {
        const savedSeason = seasonForMonth(todayMonth());
        if ($('season') && !$('season').value) $('season').value = savedSeason;
    }

    render();
    if (hadSaved && state.place) loadLive();
}

/* ------------------------------------------------------------- field guide */

let guideReady = false;

function renderGuide() {
    const soilGrid = $('cw2SoilGrid');
    const waterGrid = $('cw2WaterGrid');
    const cropWater = $('cw2CropWater');
    if (!soilGrid || !waterGrid || !cropWater) return;

    soilGrid.innerHTML = SOIL_GUIDE.map((soil) => `
        <article class="cw2-soil" data-soil-option="${soil.id}">
            <header>
                <span class="cw2-soil-swatch" style="background:${soil.swatch}" aria-hidden="true"></span>
                <div>
                    <h4>${esc(soil.name)}</h4>
                    <p class="cw2-soil-local">${esc(soil.local)}</p>
                </div>
            </header>
            <dl>
                <dt>Where you find it</dt><dd>${esc(soil.where)}</dd>
                <dt>How it feels</dt><dd>${esc(soil.feel)}</dd>
                <dt>What it does</dt><dd>${esc(soil.holds)}</dd>
                <dt>Watch out</dt><dd>${esc(soil.watch)}</dd>
            </dl>
            <p class="cw2-soil-crops"><i class="fas fa-seedling" aria-hidden="true"></i> ${esc(soil.crops)}</p>
        </article>`).join('');

    waterGrid.innerHTML = WATER_GUIDE.map((water) => `
        <article class="cw2-water" data-water-option="${water.id}">
            <header>
                <span class="cw2-water-icon"><i class="fas ${water.icon}" aria-hidden="true"></i></span>
                <h4>${esc(water.name)}</h4>
            </header>
            <p class="cw2-water-best">${esc(water.best)}</p>
            <ul class="cw2-chips">${water.crops.map((crop) => `<li>${esc(crop)}</li>`).join('')}</ul>
            <p>${esc(water.plan)}</p>
            <p class="cw2-water-watch"><i class="fas fa-triangle-exclamation" aria-hidden="true"></i> ${esc(water.watch)}</p>
            <label class="cw2-water-pick">
                <span class="sr-only">Set water source to ${esc(water.name)}</span>
                <button type="button" class="cw2-pick" data-pick-water="${water.id}">Use ${esc(water.name.toLowerCase())}</button>
            </label>
        </article>`).join('');

    cropWater.innerHTML = CROPS.map((crop) => `
        <tr>
            <td><span class="cw2-table-crop">${crop.emoji} ${esc(crop.name)}</span></td>
            <td>${crop.waterMm} mm <small>(${Math.round(crop.waterMm / 10)} cm)</small></td>
            <td>${esc(IRRIGATION_WAY[crop.id] || crop.water.split('—')[0])}</td>
            <td>${esc((crop.risks || [])[0] || '—')}</td>
        </tr>`).join('');

    soilGrid.addEventListener('click', function (event) {
        const card = event.target.closest('[data-soil-option]');
        if (!card) return;
        const select = $('soilType');
        if (!select) return;
        select.value = GUIDE_TO_CROPWISE_SOIL[card.dataset.soilOption] || '';
        select.dispatchEvent(new Event('change', { bubbles: true }));
        setSoilChoice(card.dataset.soilOption);
        document.querySelector('.cw2-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    waterGrid.addEventListener('click', function (event) {
        const button = event.target.closest('[data-pick-water]');
        if (!button) return;
        const select = $('waterSource');
        if (!select) return;
        select.value = button.dataset.pickWater;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        document.querySelector('.cw2-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
}

/** Highlight the soil card that matches the dropdown (chalky maps to sandy). */
function setSoilChoice(soilId) {
    document.querySelectorAll('[data-soil-option]').forEach((card) => {
        card.classList.toggle('is-on', card.dataset.soilOption === soilId);
    });
}

function initSoilGuide() {
    if (guideReady) return;
    if (!$('cw2Guide')) return;
    guideReady = true;
    renderGuide();
    setSoilChoice($('soilType')?.value === 'sandy' ? '' : $('soilType')?.value);
    $('soilType')?.addEventListener('change', function () { setSoilChoice(this.value); });
}

window.initCropWise = initCropWise;
window.initSoilGuide = initSoilGuide;

export { initCropWise, initSoilGuide };
