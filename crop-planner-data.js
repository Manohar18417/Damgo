/**
 * CropWise planning data.
 *
 * Every number here is either an official government figure or an openly
 * stated assumption. Nothing is invented to look precise:
 *
 *  - `cost`     Cost of cultivation per acre (C2, paid-out + family labour),
 *               rounded, for irrigated conditions. Derived from the CACP
 *               cost of cultivation studies published by the Directorate of
 *               Economics and Statistics (DES), Government of India.
 *  - `msp`      Minimum Support Price for 2025-26, rupees per quintal, for the
 *               crops that have one. `null` where the crop has no MSP
 *               (vegetables, banana, green chilli).
 *  - `yield`    Typical irrigated yield in quintals per acre: one figure for a
 *               good year and one for a poor year, so the farmer sees a range
 *               instead of a single optimistic number.
 *  - `price`    The price the farmer expects at harvest, per quintal. When the
 *               live mandi feed has data for the crop, the page replaces this
 *               with today's real modal price.
 *
 * Prices move. The page always shows where the price came from and the date.
 */

export const MANDI_STATES = [
    'Andhra Pradesh',
    'Telangana',
    'Karnataka',
    'Tamil Nadu',
    'Maharashtra',
    'Madhya Pradesh',
    'Gujarat',
    'Rajasthan',
    'Punjab',
    'Haryana',
    'Uttar Pradesh',
    'Bihar',
    'West Bengal',
    'Odisha',
    'Chhattisgarh',
    'Kerala',
    'Assam',
    'Jharkhand'
];

export const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
];

/**
 * Sowing windows as inclusive month numbers. A window such as 5-7 means the
 * crop can be sown from May to July; northern and southern India differ by a
 * few weeks, which the page says out loud rather than hiding.
 */
export const CROPS = [
    {
        id: 'paddy',
        name: 'Paddy (rice)',
        local: 'వరి · धान',
        season: 'Kharif (monsoon)',
        sow: [6, 7],
        harvest: [10, 11],
        duration: '120–135 days',
        water: 'High — 120–150 cm, needs assured irrigation or good rain',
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
        id: 'cotton',
        name: 'Cotton',
        local: 'పత్తి · कपास',
        season: 'Kharif (monsoon)',
        sow: [5, 7],
        harvest: [10, 1],
        duration: '160–200 days',
        water: 'Medium — 60–80 cm, tolerates dry spells better than paddy',
        soil: 'Black cotton soil or deep loam',
        yield: { good: 8, poor: 4.5 },
        cost: 48000,
        price: 7200,
        msp: 7710,
        costs: { seed: 3500, fertiliser: 9000, pesticide: 11000, labour: 12000, machinery: 6000, other: 6500 },
        risks: ['Pink bollworm — the biggest yield killer', 'Sucking pests: thrips, jassids', 'Late-season rain wrecking the pick'],
        tip: 'Pick on time and keep the first pick clean; contaminated cotton loses its grade at the market.'
    },
    {
        id: 'maize',
        name: 'Maize',
        local: 'మొక్కజొన్న · मक्का',
        season: 'Kharif, and rabi where irrigated',
        sow: [5, 7, 10, 11],
        harvest: [9, 10, 2, 3],
        duration: '95–115 days',
        water: 'Medium — 50–70 cm',
        soil: 'Well-drained loam; hates waterlogging',
        yield: { good: 30, poor: 20 },
        cost: 32000,
        price: 2050,
        msp: 2400,
        costs: { seed: 3200, fertiliser: 7500, pesticide: 2800, labour: 8000, machinery: 5500, other: 5000 },
        risks: ['Fall armyworm — scouting from day 10 matters', 'Waterlogging in heavy rain', 'Price falls in a bumper harvest'],
        tip: 'Advance the sowing date where possible; early-sown maize escapes most armyworm pressure.'
    },
    {
        id: 'red-gram',
        name: 'Red gram (tur / arhar)',
        local: 'కందులు · अरहर',
        season: 'Kharif',
        sow: [6, 7],
        harvest: [12, 1],
        duration: '150–180 days',
        water: 'Low to medium — 40–60 cm, mostly rain-fed',
        soil: 'Well-drained loam or black soil',
        yield: { good: 6, poor: 3.5 },
        cost: 26000,
        price: 7200,
        msp: 8000,
        costs: { seed: 1800, fertiliser: 4000, pesticide: 4500, labour: 7000, machinery: 4000, other: 4700 },
        risks: ['Pod borer (Helicoverpa) — can take a third of the crop', 'Wilt in poorly drained fields', 'Long duration blocks the field'],
        tip: 'Build a light trap and do not spray on the first sighting — wait for the pest ridge to cross the economic threshold.'
    },
    {
        id: 'green-gram',
        name: 'Green gram (moong)',
        local: 'పెసలు · मूंग',
        season: 'Rabi and summer',
        sow: [1, 2, 3],
        harvest: [4, 5],
        duration: '60–70 days',
        water: 'Low — 20–30 cm, fits after paddy',
        soil: 'Loam; fixes nitrogen for the next crop',
        yield: { good: 4.5, poor: 2.5 },
        cost: 14000,
        price: 7300,
        msp: 8768,
        costs: { seed: 1500, fertiliser: 1500, pesticide: 1500, labour: 4000, machinery: 2500, other: 3000 },
        risks: ['Mung bean yellow mosaic virus (whitefly)', 'Pod borer', 'Powdery mildew in humid weather'],
        tip: 'A short-duration crop that adds nitrogen — a good pick when you have water in February and May.'
    },
    {
        id: 'groundnut',
        name: 'Groundnut',
        local: 'వేరుశనగ · मूंगफली',
        season: 'Kharif and rabi',
        sow: [6, 7, 11, 12],
        harvest: [10, 11, 3, 4],
        duration: '100–120 days',
        soil: 'Sandy loam to red loam',
        water: 'Medium — 50–60 cm',
        yield: { good: 12, poor: 7 },
        cost: 34000,
        price: 6500,
        msp: 7263,
        costs: { seed: 5500, fertiliser: 6000, pesticide: 3000, labour: 9000, machinery: 4500, other: 6000 },
        risks: ['Leaf spot and rust', 'White grub', 'Aflatoxin if pods dry poorly'],
        tip: 'Dry pods to below 8% moisture and store on a raised platform; muddy pods get rejected.'
    },
    {
        id: 'sorghum',
        name: 'Jowar (sorghum)',
        local: 'జొన్న · ज्वार',
        season: 'Kharif and rabi (rabi jowar is the better paying crop)',
        sow: [9, 10, 6],
        harvest: [1, 2, 10],
        duration: '100–120 days',
        water: 'Low — 30–40 cm, works in rain-fed fields',
        soil: 'Red or black soil; tolerates shallow soils',
        yield: { good: 12, poor: 7 },
        cost: 18000,
        price: 3400,
        msp: 3660,
        costs: { seed: 900, fertiliser: 3500, pesticide: 1500, labour: 5000, machinery: 2500, other: 4600 },
        risks: ['Shoot fly in early weeks', 'Bird damage near harvest', 'Stem borer'],
        tip: 'Rabi jowar gets a premium for grain and fodder; dry the fodder properly to sell it as a second income.'
    },
    {
        id: 'bengal-gram',
        name: 'Bengal gram (chana)',
        local: 'శనగ · चना',
        season: 'Rabi',
        sow: [10, 11],
        harvest: [2, 3],
        duration: '100–110 days',
        water: 'Low — 25–35 cm, one or two irrigation',
        soil: 'Medium to heavy black soil',
        yield: { good: 7, poor: 4 },
        cost: 20000,
        price: 5600,
        msp: 5875,
        costs: { seed: 2600, fertiliser: 3200, pesticide: 2400, labour: 5000, machinery: 3000, other: 3800 },
        risks: ['Pod borer in warm spells', 'Wilt', 'Heat at pod filling cuts the yield'],
        tip: 'Sow early in October where possible; late-sown chana loses heavily to heat in March.'
    },
    {
        id: 'sesame',
        name: 'Sesame (til)',
        local: 'నువ్వులు · तिल',
        season: 'Kharif, and summer where irrigated',
        sow: [6, 7, 2, 3],
        harvest: [9, 10, 5],
        duration: '80–95 days',
        water: 'Low — 20–30 cm',
        soil: 'Well-drained sandy loam',
        yield: { good: 3, poor: 1.8 },
        cost: 12000,
        price: 9500,
        msp: 9846,
        costs: { seed: 700, fertiliser: 1800, pesticide: 1200, labour: 3500, machinery: 1800, other: 3000 },
        risks: ['Phyllody (leafhopper-spread)', 'Capsule borer', 'Shattering if harvest is late'],
        tip: 'Harvest just as the lower capsules turn yellow — sesame shatters and the seed is lost on the ground.'
    },
    {
        id: 'green-chilli',
        name: 'Green chilli',
        local: 'మిరపకాయ · हरी मिर्च',
        season: 'Kharif and rabi; year-round near water',
        sow: [6, 7, 9, 10],
        harvest: [9, 10, 12, 1, 2],
        duration: '150–180 days (picking starts around day 70)',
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
        season: 'Kharif, rabi and summer with irrigation',
        sow: [6, 7, 9, 10, 11],
        harvest: [9, 10, 12, 1, 2, 3],
        duration: '110–130 days (picking starts around day 70)',
        water: 'Medium to high — drip or careful furrow',
        soil: 'Well-drained sandy loam',
        yield: { good: 120, poor: 70 },
        cost: 60000,
        price: 1500,
        msp: null,
        costs: { seed: 5000, fertiliser: 11000, pesticide: 12000, labour: 16000, machinery: 5000, other: 11000 },
        risks: ['Leaf curl virus (whitefly)', 'Early blight and late blight', 'Extreme price swings — from ₹5 to ₹80 a kg'],
        tip: 'Tomato is the most volatile crop on this list. Stagger sowing in 3 batches 15 days apart to spread the risk.'
    },
    {
        id: 'onion',
        name: 'Onion',
        local: 'ఉల్లిపాయ · प्याज',
        season: 'Kharif, late kharif and rabi',
        sow: [10, 11, 12],
        harvest: [2, 3, 4],
        duration: '110–130 days',
        water: 'Medium — stop watering 10 days before harvest',
        soil: 'Well-drained loam, rich in organic matter',
        yield: { good: 100, poor: 60 },
        cost: 50000,
        price: 1800,
        msp: null,
        costs: { seed: 5000, fertiliser: 9000, pesticide: 8000, labour: 14000, machinery: 5000, other: 9000 },
        risks: ['Thrips', 'Purple blotch', 'Rot in storage when bulbs are harvested wet'],
        tip: 'Cure the bulbs in shade for 3–4 weeks before storing, and build a ventilated store to hold for better prices.'
    },
    {
        id: 'banana',
        name: 'Banana',
        local: 'అరటి · केला',
        season: 'Year-round; planting is best in June–July or September–October',
        sow: [6, 7, 9, 10],
        harvest: [2, 3, 4, 5],
        duration: '11–13 months to harvest',
        water: 'High — drip irrigation with fertigation pays for itself',
        soil: 'Deep, rich alluvial or red loam',
        yield: { good: 160, poor: 110 },
        cost: 85000,
        price: 1400,
        msp: null,
        costs: { seed: 30000, fertiliser: 15000, pesticide: 6000, labour: 14000, machinery: 5000, other: 15000 },
        risks: ['Panama wilt and bunchy top', 'Bunch weight loss if nutrition is off', 'Wind damage to tall plants'],
        tip: 'A 12-month commitment — plan cash flow for a full year without income from this plot.'
    }
];

/**
 * Score a crop against the chosen month and current conditions.
 * Returns a 0-100 suitability score plus plain reasons, so the number is
 * never presented without an explanation.
 */
export function scoreCrop(crop, month, weather) {
    const reasons = [];
    let score = 50;

    if (crop.sow.includes(month)) {
        score += 34;
        reasons.push('This is inside its sowing window.');
    } else {
        const nearest = crop.sow
            .map((m) => ({ m, gap: Math.min((m - month + 12) % 12, (month - m + 12) % 12) }))
            .sort((a, b) => a.gap - b.gap)[0];
        score -= Math.min(30, nearest.gap * 9);
        reasons.push(`Not a sowing month — nearest window starts in ${MONTHS[nearest.m - 1]}.`);
    }

    if (crop.sow.includes(month)) {
        // Months are 1-12; the crop's own harvest list is the honest answer,
        // so quote the first one rather than guessing a duration in months.
        reasons.push(`Harvest normally falls in ${MONTHS[crop.harvest[0] - 1]}.`);
    }

    if (weather) {
        if (crop.water.startsWith('High') && weather.rain7 < 10) {
            score -= 12;
            reasons.push('Little rain is forecast — this crop needs assured water.');
        }
        if (crop.water.startsWith('Low') && weather.rain7 > 120) {
            score -= 8;
            reasons.push('Heavy rain is forecast — this crop prefers drier months.');
        }
        if (weather.tmax > 41 && /tomato|chilli|banana/i.test(crop.name)) {
            score -= 10;
          reasons.push('Very hot week ahead — flowering crops may drop their flowers.');
        }
        if (weather.tmin < 8 && /paddy|maize|green chilli/i.test(crop.name)) {
            score -= 6;
            reasons.push('Cold nights ahead — growth will slow.');
        }
    }

    return { score: Math.max(0, Math.min(100, Math.round(score))), reasons };
}

/** Profit maths kept in one place so the page and the numbers never drift. */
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
