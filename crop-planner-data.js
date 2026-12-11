/**
 * CropWise planning data.
 *
 * Every number is either an official figure or an openly stated assumption:
 *  - `cost`  Cost of cultivation per acre (CACP studies, C2 method) for
 *            irrigated conditions, rounded.
 *  - `msp`   Minimum Support Price 2025-26, rupees per quintal. `null` where the
 *            crop has no MSP (vegetables, banana).
 *  - `yield` Typical irrigated yield, quintals per acre, as a good year and a
 *            poor year so the farmer sees a range.
 *  - `price` Planning price per quintal, replaced by the live mandi rate when
 *            the feed has that crop.
 */

export const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
];

/**
 * Where to ask for weather. A state is far too big for one weather reading, so
 * each state carries a representative point and the farmer's own location is
 * used instead whenever the browser allows it.
 */
export const STATES = [
    { name: 'Andhra Pradesh', lat: 15.91, lon: 79.74, city: 'Ongole' },
    { name: 'Telangana', lat: 17.39, lon: 78.49, city: 'Hyderabad' },
    { name: 'Karnataka', lat: 15.85, lon: 74.50, city: 'Belagavi' },
    { name: 'Tamil Nadu', lat: 11.00, lon: 77.00, city: 'Coimbatore' },
    { name: 'Maharashtra', lat: 19.10, lon: 74.75, city: 'Ahmednagar' },
    { name: 'Madhya Pradesh', lat: 23.26, lon: 77.41, city: 'Bhopal' },
    { name: 'Gujarat', lat: 22.31, lon: 72.62, city: 'Anand' },
    { name: 'Rajasthan', lat: 26.91, lon: 75.79, city: 'Jaipur' },
    { name: 'Punjab', lat: 30.90, lon: 75.86, city: 'Ludhiana' },
    { name: 'Haryana', lat: 29.06, lon: 76.09, city: 'Rohtak' },
    { name: 'Uttar Pradesh', lat: 26.45, lon: 80.33, city: 'Kanpur' },
    { name: 'Bihar', lat: 25.60, lon: 85.12, city: 'Patna' },
    { name: 'West Bengal', lat: 23.23, lon: 87.86, city: 'Bardhaman' },
    { name: 'Odisha', lat: 20.30, lon: 85.82, city: 'Bhubaneswar' },
    { name: 'Chhattisgarh', lat: 21.25, lon: 81.63, city: 'Raipur' },
    { name: 'Kerala', lat: 10.53, lon: 76.21, city: 'Thrissur' },
    { name: 'Assam', lat: 26.14, lon: 91.74, city: 'Guwahati' },
    { name: 'Jharkhand', lat: 23.36, lon: 85.33, city: 'Ranchi' }
];

/** Sowing windows as inclusive month numbers. */
export const CROPS = [
    {
        id: 'green-gram',
        name: 'Green gram (moong)',
        local: 'పెసలు · मूंग',
        emoji: '🫘',
        sow: [1, 2, 3],
        harvest: [4, 5],
        durationDays: 65,
        duration: '60–70 days',
        waterMm: 250,
        water: 'Low — 20–30 cm, fits after paddy',
        soil: 'Loam; fixes nitrogen for the next crop',
        yield: { good: 4.5, poor: 2.5 },
        cost: 14000,
        price: 7300,
        msp: 8768,
        costs: { seed: 1500, fertiliser: 1500, pesticide: 1500, labour: 4000, machinery: 2500, other: 3000 },
        risks: ['Mung bean yellow mosaic virus (spread by whitefly)', 'Pod borer', 'Powdery mildew in humid weather'],
        tip: 'A short crop that adds nitrogen to your soil — a good pick when you have water in February and May.'
    },
    {
        id: 'sesame',
        name: 'Sesame (til)',
        local: 'నువ్వులు · तिल',
        emoji: '🌾',
        sow: [6, 7, 2, 3],
        harvest: [9, 10, 5],
        durationDays: 85,
        duration: '80–95 days',
        waterMm: 250,
        water: 'Low — 20–30 cm',
        soil: 'Well-drained sandy loam',
        yield: { good: 3, poor: 1.8 },
        cost: 12000,
        price: 9500,
        msp: 9846,
        costs: { seed: 700, fertiliser: 1800, pesticide: 1200, labour: 3500, machinery: 1800, other: 3000 },
        risks: ['Phyllody (spread by leafhopper)', 'Capsule borer', 'Shattering if harvest is late'],
        tip: 'Harvest as the lower capsules turn yellow — sesame shatters and the seed is lost on the ground.'
    },
    {
        id: 'maize',
        name: 'Maize',
        local: 'మొక్కజొన్న · मक्का',
        emoji: '🌽',
        sow: [5, 6, 7, 10, 11],
        harvest: [9, 10, 2, 3],
        durationDays: 105,
        duration: '95–115 days',
        waterMm: 500,
        water: 'Medium — 50–70 cm',
        soil: 'Well-drained loam; hates waterlogging',
        yield: { good: 30, poor: 20 },
        cost: 32000,
        price: 2050,
        msp: 2400,
        costs: { seed: 3200, fertiliser: 7500, pesticide: 2800, labour: 8000, machinery: 5500, other: 5000 },
        risks: ['Fall armyworm — start scouting from day 10', 'Waterlogging in heavy rain', 'Price falls in a bumper harvest'],
        tip: 'Sow as early as your water allows; early-sown maize escapes most armyworm damage.'
    },
    {
        id: 'cotton',
        name: 'Cotton',
        local: 'పత్తి · कपास',
        emoji: '☁️',
        sow: [5, 6, 7],
        harvest: [10, 11, 12, 1],
        durationDays: 180,
        duration: '160–200 days',
        waterMm: 700,
        water: 'Medium — 60–80 cm, tolerates dry spells',
        soil: 'Black cotton soil or deep loam',
        yield: { good: 8, poor: 4.5 },
        cost: 48000,
        price: 7200,
        msp: 7710,
        costs: { seed: 3500, fertiliser: 9000, pesticide: 11000, labour: 12000, machinery: 6000, other: 6500 },
        risks: ['Pink bollworm — the biggest yield killer', 'Sucking pests: thrips, jassids', 'Late rain spoiling the pick'],
        tip: 'Pick on time and keep the first pick clean; dirty cotton loses its grade at the market.'
    },
    {
        id: 'paddy',
        name: 'Paddy (rice)',
        local: 'వరి · धान',
        emoji: '🌾',
        sow: [6, 7],
        harvest: [10, 11],
        durationDays: 128,
        duration: '120–135 days',
        waterMm: 1300,
        water: 'High — 120–150 cm, needs assured water',
        soil: 'Clay or clay loam that holds water',
        yield: { good: 24, poor: 16 },
        cost: 42000,
        price: 2320,
        msp: 2369,
        costs: { seed: 1800, fertiliser: 8200, pesticide: 3500, labour: 14000, machinery: 7000, other: 7500 },
        risks: ['Blast and sheath blight in humid weeks', 'Stem borer', 'Water shortage if the monsoon fails'],
        tip: 'Transplant 20–25 day old seedlings and keep 2–3 cm of water until panicle initiation.'
    },
    {
        id: 'red-gram',
        name: 'Red gram (tur)',
        local: 'కందులు · अरहर',
        emoji: '🌱',
        sow: [6, 7],
        harvest: [12, 1],
        durationDays: 165,
        duration: '150–180 days',
        waterMm: 500,
        water: 'Low to medium — 40–60 cm, mostly rain-fed',
        soil: 'Well-drained loam or black soil',
        yield: { good: 6, poor: 3.5 },
        cost: 26000,
        price: 7200,
        msp: 8000,
        costs: { seed: 1800, fertiliser: 4000, pesticide: 4500, labour: 7000, machinery: 4000, other: 4700 },
        risks: ['Pod borer (Helicoverpa) — can take a third of the crop', 'Wilt in poorly drained fields', 'Occupies the field a long time'],
        tip: 'Use a light trap and spray only when the pest crosses the economic threshold.'
    },
    {
        id: 'groundnut',
        name: 'Groundnut',
        local: 'వేరుశనగ · मूंगफली',
        emoji: '🥜',
        sow: [6, 7, 11, 12],
        harvest: [10, 11, 3, 4],
        durationDays: 110,
        duration: '100–120 days',
        waterMm: 550,
        water: 'Medium — 50–60 cm',
        soil: 'Sandy loam to red loam',
        yield: { good: 12, poor: 7 },
        cost: 34000,
        price: 6500,
        msp: 7263,
        costs: { seed: 5500, fertiliser: 6000, pesticide: 3000, labour: 9000, machinery: 4500, other: 6000 },
        risks: ['Leaf spot and rust', 'White grub', 'Aflatoxin if pods dry poorly'],
        tip: 'Dry pods below 8% moisture and store on a raised platform; muddy pods get rejected.'
    },
    {
        id: 'sorghum',
        name: 'Jowar (sorghum)',
        local: 'జొన్న · ज्वार',
        emoji: '🌾',
        sow: [6, 9, 10],
        harvest: [10, 1, 2],
        durationDays: 110,
        duration: '100–120 days',
        waterMm: 350,
        water: 'Low — 30–40 cm, works in rain-fed fields',
        soil: 'Red or black soil; tolerates shallow soils',
        yield: { good: 12, poor: 7 },
        cost: 18000,
        price: 3400,
        msp: 3660,
        costs: { seed: 900, fertiliser: 3500, pesticide: 1500, labour: 5000, machinery: 2500, other: 4600 },
        risks: ['Shoot fly in the first weeks', 'Bird damage near harvest', 'Stem borer'],
        tip: 'Rabi jowar gets a premium for grain and fodder; dry the fodder well and sell it as a second income.'
    },
    {
        id: 'bengal-gram',
        name: 'Bengal gram (chana)',
        local: 'శనగ · चना',
        emoji: '🫘',
        sow: [10, 11],
        harvest: [2, 3],
        durationDays: 105,
        duration: '100–110 days',
        waterMm: 300,
        water: 'Low — 25–35 cm, one or two irrigations',
        soil: 'Medium to heavy black soil',
        yield: { good: 7, poor: 4 },
        cost: 20000,
        price: 5600,
        msp: 5875,
        costs: { seed: 2600, fertiliser: 3200, pesticide: 2400, labour: 5000, machinery: 3000, other: 3800 },
        risks: ['Pod borer in warm spells', 'Wilt', 'Heat at pod filling cuts the yield'],
        tip: 'Sow early in October where possible; late-sown chana loses heavily to March heat.'
    },
    {
        id: 'green-chilli',
        name: 'Green chilli',
        local: 'మిరపకాయ · हरी मिर्च',
        emoji: '🌶️',
        sow: [6, 7, 9, 10],
        harvest: [9, 10, 12, 1, 2],
        durationDays: 165,
        duration: '150–180 days (picking from ~day 70)',
        waterMm: 650,
        water: 'Medium, but steady — drip is best',
        soil: 'Well-drained red loam',
        yield: { good: 40, poor: 25 },
        cost: 55000,
        price: 6000,
        msp: null,
        costs: { seed: 6000, fertiliser: 10000, pesticide: 12000, labour: 14000, machinery: 5000, other: 8000 },
        risks: ['Thrips, mites and whitefly carry viruses', 'Anthracnose in wet weather', 'Prices crash when everyone picks at once'],
        tip: 'No MSP here — watch the daily mandi rate and pick in small lots so you can sell on a good day.'
    },
    {
        id: 'tomato',
        name: 'Tomato',
        local: 'టమాటా · टमाटर',
        emoji: '🍅',
        sow: [6, 7, 9, 10, 11],
        harvest: [9, 10, 12, 1, 2, 3],
        durationDays: 120,
        duration: '110–130 days (picking from ~day 70)',
        waterMm: 600,
        water: 'Medium to high — drip or careful furrow',
        soil: 'Well-drained sandy loam',
        yield: { good: 120, poor: 70 },
        cost: 60000,
        price: 1500,
        msp: null,
        costs: { seed: 5000, fertiliser: 11000, pesticide: 12000, labour: 16000, machinery: 5000, other: 11000 },
        risks: ['Leaf curl virus (whitefly)', 'Early blight and late blight', 'Extreme price swings — ₹5 to ₹80 a kg'],
        tip: 'Sow in 3 batches 15 days apart to spread the price risk.'
    },
    {
        id: 'onion',
        name: 'Onion',
        local: 'ఉల్లిపాయ · प्याज',
        emoji: '🧅',
        sow: [10, 11, 12],
        harvest: [2, 3, 4],
        durationDays: 120,
        duration: '110–130 days',
        waterMm: 450,
        water: 'Medium — stop watering 10 days before harvest',
        soil: 'Well-drained loam, rich in organic matter',
        yield: { good: 100, poor: 60 },
        cost: 50000,
        price: 1800,
        msp: null,
        costs: { seed: 5000, fertiliser: 9000, pesticide: 8000, labour: 14000, machinery: 5000, other: 9000 },
        risks: ['Thrips', 'Purple blotch', 'Rot in storage if bulbs are harvested wet'],
        tip: 'Cure bulbs in shade for 3–4 weeks and build a ventilated store to hold for better prices.'
    },
    {
        id: 'banana',
        name: 'Banana',
        local: 'అరటి · केला',
        emoji: '🍌',
        sow: [6, 7, 9, 10],
        harvest: [2, 3, 4, 5],
        durationDays: 360,
        duration: '11–13 months to harvest',
        waterMm: 1600,
        water: 'High — drip with fertigation pays for itself',
        soil: 'Deep, rich alluvial or red loam',
        yield: { good: 160, poor: 110 },
        cost: 85000,
        price: 1400,
        msp: null,
        costs: { seed: 30000, fertiliser: 15000, pesticide: 6000, labour: 14000, machinery: 5000, other: 15000 },
        risks: ['Panama wilt and bunchy top', 'Bunch weight loss if nutrition is off', 'Wind damage to tall plants'],
        tip: 'A 12-month commitment — plan your cash for a full year with no income from this plot.'
    }
];

/** When the crop would come off the field, counting from the chosen month. */
export function harvestWindow(crop, month) {
    const end = new Date(2024, month - 1 + 1, 15);
    end.setDate(end.getDate() + crop.durationDays);
    const start = new Date(end);
    start.setDate(start.getDate() - 14);
    const startMonth = MONTHS[start.getMonth()];
    const endMonth = MONTHS[end.getMonth()];
    return {
        from: startMonth,
        to: endMonth,
        // null when the crop comes off inside one month, so the page can print
        // "February" instead of the meaningless "February – February".
        range: startMonth === endMonth ? startMonth : `${startMonth} – ${endMonth}`,
        monthNumber: end.getMonth() + 1
    };
}

/**
 * Score a crop for a month plus the weather actually forecast.
 * Returns 0-100 and plain reasons, so a number never appears without a "why".
 */
export function scoreCrop(crop, month, weather) {
    const reasons = [];
    let score = 0;

    if (crop.sow.includes(month)) {
        score += 45;
        reasons.push({ tone: 'good', text: `This is a sowing month for ${crop.name}.` });
    } else {
        const nearest = crop.sow
            .map((m) => ({ m, gap: Math.min((m - month + 12) % 12, (month - m + 12) % 12) }))
            .sort((a, b) => a.gap - b.gap)[0];
        score += Math.max(0, 30 - nearest.gap * 10);
        reasons.push({
            tone: nearest.gap <= 2 ? 'warn' : 'bad',
            text: `Not a sowing month. The closest window opens in ${MONTHS[nearest.m - 1]}.`
        });
    }

    // Margin of a good year, capped so tomato and banana cannot dominate on size alone.
    const good = crop.yield.good * crop.price;
    score += Math.min(25, Math.round((good / 700000) * 25));

    if (weather) {
        const need = crop.waterMm;
        const soilMoisture = weather.soil != null ? weather.soil * 100 : null;

        if (need >= 1000) {
            if (weather.rain7 < 15 && (soilMoisture == null || soilMoisture < 15)) {
                score -= 12;
                reasons.push({ tone: 'bad', text: 'Needs a lot of water, but almost no rain is forecast — only sow this with assured irrigation.' });
            } else if (weather.rain7 >= 40) {
                score += 6;
                reasons.push({ tone: 'good', text: `${weather.rain7.toFixed(0)} mm of rain is forecast this week — that suits this water-hungry crop.` });
            }
        } else if (need <= 350) {
            if (weather.rain7 > 120) {
                score -= 8;
                reasons.push({ tone: 'warn', text: 'Heavy rain is forecast — this crop prefers drier weeks and can rot in a wet spell.' });
            } else if (weather.rain7 < 10 && soilMoisture != null && soilMoisture >= 20) {
                score += 5;
                reasons.push({ tone: 'good', text: 'No rain forecast and the soil still holds moisture — good for a low-water crop.' });
            }
        }

        if (weather.tmax >= 40) {
            score -= 8;
            reasons.push({ tone: 'warn', text: `${weather.tmax.toFixed(0)}°C is forecast — a heat wave week. Young plants will need shade or extra watering.` });
        }
        if (weather.tmin <= 8) {
            score -= 6;
            reasons.push({ tone: 'warn', text: `${weather.tmin.toFixed(0)}°C nights are forecast — cold slows germination; sow a little later or cover the nursery.` });
        }
        if (weather.rain7 >= 25 && weather.rain7 <= 120 && need > 350 && need < 1000) {
            score += 5;
            reasons.push({ tone: 'good', text: `${weather.rain7.toFixed(0)} mm of rain forecast suits a medium-water crop.` });
        }
    }

    return { score: Math.max(0, Math.min(100, Math.round(score))), reasons };
}

/** Profit maths in one place so the numbers on the page never drift apart. */
export function cropEconomics(crop, acreage, priceOverride) {
    const price = priceOverride || crop.price;
    const good = Math.round(crop.yield.good * price * acreage);
    const poor = Math.round(crop.yield.poor * price * acreage);
    const cost = crop.cost * acreage;
    return {
        pricePerQuintal: price,
        goodRevenue: good,
        poorRevenue: poor,
        cost,
        goodProfit: good - cost,
        poorProfit: poor - cost,
        goodMargin: Math.round(((good - cost) / good) * 100),
        poorMargin: Math.round(((poor - cost) / poor) * 100)
    };
}
