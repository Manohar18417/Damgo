// DAMGO live farm desk: mandi prices, 5-day weather, seasonal calendar and schemes
const MANDI_API = 'https://api.dharun.dev/v1/mandi';
const MANDI_PORTAL = 'https://www.data.gov.in/resource/current-daily-price-various-commodities-various-markets-mandi';
const WEATHER_API = 'https://api.open-meteo.com/v1/forecast';
const DEFAULT_LOCATION = { latitude: 17.385, longitude: 78.4867, label: 'Hyderabad' };
const LANGUAGE_KEY = 'damgoLiveDeskLanguage';
const MANDI_STATE_KEY = 'damgoMandiState';

const I18N = {
    en: {
        kicker: 'Live farm desk',
        title: 'Today in your district',
        language: 'Farm desk language',
        mandiKicker: 'Mandi prices',
        mandiTitle: "Today's mandi rates",
        stateLabel: 'State',
        refresh: 'Refresh',
        mandiLoading: "Loading today's prices…",
        source: 'Source',
        perQuintal: '₹ per quintal',
        mandiNote: 'Modal price for one recent quote per crop. Rates vary by variety, grade and arrival.',
        weatherKicker: 'Local weather',
        weatherTitle: '5-day field outlook',
        forecastSource: 'Forecast',
        weatherLoading: 'Loading the forecast…',
        fieldAdvice: 'Field advice',
        calendarKicker: 'Seasonal calendar',
        sowNow: 'What to sow now',
        watchFor: 'Watch for',
        calendarNote: 'General guidance for Telangana and Andhra Pradesh. Follow your local agriculture office for variety and dose advice.',
        schemesKicker: 'Government support',
        schemesTitle: 'Schemes worth checking',
        schemesNote: 'Eligibility can change. Confirm details and closing dates on the official portal before applying.',
        eligibility: 'Eligibility',
        crop: 'Crop',
        modal: 'Modal',
        range: 'Range',
        updated: 'Updated',
        officialPortal: 'Open official portal',
        retry: 'Try again',
        mandiError: 'The live mandi feed is not responding right now.',
        noMandi: 'No live mandi quotes were found for this state yet.',
        forecastError: 'The live forecast is not available right now.',
        yourArea: 'Your area',
        rain: 'rain',
        seasonRabi: 'Rabi',
        seasonKharif: 'Kharif',
        seasonZaid: 'Zaid',
        adviceRain: 'Rain is likely — delay spraying and cover harvested produce.',
        adviceHeat: 'Heat is high — irrigate early morning or evening and mulch bare soil.',
        adviceWind: 'Strong wind — avoid spraying and protect young plants.',
        adviceShowers: 'Showers are possible — keep the spray plan flexible.',
        adviceClear: 'A good field window — check soil moisture before irrigating.',
        weatherClear: 'Clear',
        weatherPartly: 'Partly cloudy',
        weatherCloud: 'Cloudy',
        weatherFog: 'Fog',
        weatherRain: 'Rain',
        weatherShowers: 'Showers',
        weatherStorm: 'Storm'
    },
    te: {
        kicker: 'లైవ్ ఫారం డెస్క్',
        title: 'మీ జిల్లాలో ఈరోజు',
        language: 'ఫారం డెస్క్ భాష',
        mandiKicker: 'మండి ధరలు',
        mandiTitle: 'ఈరోజు మండి ధరలు',
        stateLabel: 'రాష్ట్రం',
        refresh: 'రిఫ్రెష్',
        mandiLoading: 'ఈరోజు ధరలు లోడ్ అవుతున్నాయి…',
        source: 'మూలం',
        perQuintal: 'క్వింటాలుకు ధర',
        mandiNote: 'పంటకు ఒక ఇటీవలి ధర ఆధారంగా మోడల్ ధర. రకం, గ్రేడ్ మరియు రాకను బట్టి ధరలు మారుతాయి.',
        weatherKicker: 'స్థానిక వాతావరణం',
        weatherTitle: '5 రోజుల పొలం వాతావరణ సూచన',
        forecastSource: 'వాతావరణ సూచన',
        weatherLoading: 'వాతావరణ సూచన లోడ్ అవుతోంది…',
        fieldAdvice: 'పొలం సలహా',
        calendarKicker: 'కాలానుగుణ పంట క్యాలెండర్',
        sowNow: 'ఇప్పుడు ఏమి విత్తాలి',
        watchFor: 'ఇవి గమనించండి',
        calendarNote: 'తెలంగాణ మరియు ఆంధ్రప్రదేశ్‌కు సాధారణ మార్గదర్శనం. రకం, మోతాదు కోసం మీ స్థానిక వ్యవసాయ కార్యాలయాన్ని సంప్రదించండి.',
        schemesKicker: 'ప్రభుత్వ సహాయం',
        schemesTitle: 'పరిశీలించవలసిన పథకాలు',
        schemesNote: 'అర్హతలు మారవచ్చు. దరఖాస్తు చేసే ముందు అధికారిక పోర్టల్‌లో వివరాలు, చివరి తేదీలు నిర్ధారించుకోండి.',
        eligibility: 'అర్హత',
        crop: 'పంట',
        modal: 'మోడల్',
        range: 'ధర పరిధి',
        updated: 'నవీకరించబడింది',
        officialPortal: 'అధికారిక పోర్టల్ తెరవండి',
        retry: 'మళ్లీ ప్రయత్నించండి',
        mandiError: 'లైవ్ మండి ఫీడ్ ఇప్పుడు స్పందించడం లేదు.',
        noMandi: 'ఈ రాష్ట్రానికి ఇంకా లైవ్ మండి ధరలు లేవు.',
        forecastError: 'లైవ్ వాతావరణ సూచన ఇప్పుడు అందుబాటులో లేదు.',
        yourArea: 'మీ ప్రాంతం',
        rain: 'వర్షం',
        seasonRabi: 'రబీ',
        seasonKharif: 'ఖరీఫ్',
        seasonZaid: 'జైద్',
        adviceRain: 'వర్షం పడే అవకాశం ఉంది — పిచికారీని వాయిదా వేయండి, కోసిన పంటను కవర్ చేయండి.',
        adviceHeat: 'ఎండ ఎక్కువగా ఉంది — ఉదయం లేదా సాయంత్రం నీటిపారుదల చేయండి, నేలను మల్చ్ చేయండి.',
        adviceWind: 'గాలి వేగంగా ఉంది — పిచికారీ చేయవద్దు, చిన్న మొక్కలను కాపాడండి.',
        adviceShowers: 'జల్లులు పడవచ్చు — పిచికారీ ప్రణాళికను సర్దుబాటు చేయండి.',
        adviceClear: 'పొలం పనులకు అనుకూలమైన రోజు — నేల తేమను చూసి నీరు పెట్టండి.',
        weatherClear: 'నిర్మలం',
        weatherPartly: 'పాక్షిక మేఘాలు',
        weatherCloud: 'మేఘావృతం',
        weatherFog: 'పొగమంచు',
        weatherRain: 'వర్షం',
        weatherShowers: 'జల్లులు',
        weatherStorm: 'ఉరుములతో వర్షం'
    },
    hi: {
        kicker: 'लाइव फार्म डेस्क',
        title: 'आपके जिले में आज',
        language: 'फार्म डेस्क भाषा',
        mandiKicker: 'मंडी भाव',
        mandiTitle: 'आज के मंडी भाव',
        stateLabel: 'राज्य',
        refresh: 'रीफ्रेश',
        mandiLoading: 'आज के भाव लोड हो रहे हैं…',
        source: 'स्रोत',
        perQuintal: 'प्रति क्विंटल भाव',
        mandiNote: 'प्रति फसल एक हालिया भाव का मॉडल भाव। किस्म, ग्रेड और आवक के अनुसार भाव बदलते हैं।',
        weatherKicker: 'स्थानीय मौसम',
        weatherTitle: '5 दिन का खेत मौसम पूर्वानुमान',
        forecastSource: 'पूर्वानुमान',
        weatherLoading: 'मौसम पूर्वानुमान लोड हो रहा है…',
        fieldAdvice: 'खेत सलाह',
        calendarKicker: 'मौसमी फसल कैलेंडर',
        sowNow: 'अब क्या बोएं',
        watchFor: 'इन पर ध्यान दें',
        calendarNote: 'तेलंगाना और आंध्र प्रदेश के लिए सामान्य मार्गदर्शन। किस्म और मात्रा के लिए अपने स्थानीय कृषि कार्यालय से सलाह लें।',
        schemesKicker: 'सरकारी सहायता',
        schemesTitle: 'देखने योग्य योजनाएं',
        schemesNote: 'पात्रता बदल सकती है। आवेदन से पहले आधिकारिक पोर्टल पर विवरण और अंतिम तिथि जांचें।',
        eligibility: 'पात्रता',
        crop: 'फसल',
        modal: 'मॉडल',
        range: 'भाव सीमा',
        updated: 'अद्यतन',
        officialPortal: 'आधिकारिक पोर्टल खोलें',
        retry: 'फिर कोशिश करें',
        mandiError: 'लाइव मंडी फ़ीड अभी जवाब नहीं दे रही है।',
        noMandi: 'इस राज्य के लिए अभी लाइव मंडी भाव नहीं मिले।',
        forecastError: 'लाइव मौसम पूर्वानुमान अभी उपलब्ध नहीं है।',
        yourArea: 'आपका क्षेत्र',
        rain: 'बारिश',
        seasonRabi: 'रबी',
        seasonKharif: 'खरीफ',
        seasonZaid: 'जायद',
        adviceRain: 'बारिश की संभावना है — छिड़काव टालें और कटी फसल को ढकें।',
        adviceHeat: 'तेज़ गर्मी — सुबह या शाम को सिंचाई करें और खाली मिट्टी पर मल्च लगाएं।',
        adviceWind: 'तेज़ हवा — छिड़काव न करें और छोटे पौधों को बचाएं।',
        adviceShowers: 'बौछारें पड़ सकती हैं — छिड़काव की योजना लचीली रखें।',
        adviceClear: 'खेत के काम के लिए अच्छा दिन — सिंचाई से पहले मिट्टी की नमी देखें।',
        weatherClear: 'साफ़',
        weatherPartly: 'आंशिक बादल',
        weatherCloud: 'बादल',
        weatherFog: 'कोहरा',
        weatherRain: 'बारिश',
        weatherShowers: 'बौछारें',
        weatherStorm: 'तूफ़ान'
    }
};

const CROPS = [
    { en: 'Paddy', te: 'వరి', hi: 'धान', test: /^paddy/i },
    { en: 'Cotton', te: 'పత్తి', hi: 'कपास', test: /^cotton/i },
    { en: 'Maize', te: 'మొక్కజొన్న', hi: 'मक्का', test: /^maize/i },
    { en: 'Red gram', te: 'కందులు', hi: 'अरहर', test: /^(red gram|arhar|tur)/i },
    { en: 'Tomato', te: 'టమాటా', hi: 'टमाटर', test: /^tomato/i },
    { en: 'Chilli', te: 'మిరప', hi: 'मिर्च', test: /^(chilli|chili)/i },
    { en: 'Groundnut', te: 'వేరుశనగ', hi: 'मूंगफली', test: /^groundnut/i }
];

const STATE_NAMES = {
    'Telangana': { en: 'Telangana', te: 'తెలంగాణ', hi: 'तेलंगाना' },
    'Andhra Pradesh': { en: 'Andhra Pradesh', te: 'ఆంధ్రప్రదేశ్', hi: 'आंध्र प्रदेश' }
};

const CALENDAR = {
    rabi: {
        en: {
            sow: ['Late rabi paddy nursery', 'Maize (irrigated)', 'Chickpea and red gram', 'Leafy vegetables'],
            watch: ['Cold nights and fog', 'Pod borer in chickpea and red gram', 'Aphids in mustard and vegetables', 'Irrigate every 7–10 days']
        },
        te: {
            sow: ['ఆలస్య రబీ వరి నర్సరీ', 'మొక్కజొన్న (నీటిపారుదల)', 'శనగలు మరియు కందులు', 'ఆకుకూరలు'],
            watch: ['చల్లని రాత్రులు, పొగమంచు', 'శనగలు, కందుల్లో కాయ తొలుచు పురుగు', 'ఆవాలు, కూరగాయల్లో పేనుబంక', '7–10 రోజులకు ఒకసారి నీటిపారుదల']
        },
        hi: {
            sow: ['देर से रबी धान की नर्सरी', 'मक्का (सिंचित)', 'चना और अरहर', 'हरी सब्जियां'],
            watch: ['ठंडी रातें और कोहरा', 'चना और अरहर में फली छेदक', 'सरसों और सब्जियों में माहू', 'हर 7–10 दिन में सिंचाई']
        }
    },
    kharif: {
        en: {
            sow: ['Paddy', 'Cotton', 'Maize', 'Red gram'],
            watch: ['Fall armyworm in maize', 'Pink bollworm in cotton', 'Blast and sheath blight in paddy', 'Check field drainage']
        },
        te: {
            sow: ['వరి', 'పత్తి', 'మొక్కజొన్న', 'కందులు'],
            watch: ['మొక్కజొన్నలో కత్తెర పురుగు', 'పత్తిలో గులాబీ రంగు పురుగు', 'వరిలో అగ్గి తెగులు, పొడి తెగులు', 'పొలంలో నీరు నిల్వ ఉండకుండా చూడండి']
        },
        hi: {
            sow: ['धान', 'कपास', 'मक्का', 'अरहर'],
            watch: ['मक्का में फॉल आर्मीवर्म', 'कपास में गुलाबी सुंडी', 'धान में झुलसा और शीथ ब्लाइट', 'खेत में जल निकासी जांचें']
        }
    },
    zaid: {
        en: {
            sow: ['Green gram', 'Sesame', 'Fodder maize', 'Short-duration vegetables'],
            watch: ['Heat stress', 'Moisture loss', 'Thrips and whitefly', 'Mulch to save water']
        },
        te: {
            sow: ['పెసలు', 'నువ్వులు', 'పశుగ్రాస మొక్కజొన్న', 'తక్కువ కాలం కూరగాయలు'],
            watch: ['ఎండ ఒత్తిడి', 'నేల తేమ తగ్గడం', 'తామర పురుగులు, తెల్ల దోమ', 'నీరు ఆదా చేయడానికి మల్చింగ్']
        },
        hi: {
            sow: ['मूंग', 'तिल', 'चारे वाला मक्का', 'कम अवधि की सब्जियां'],
            watch: ['गर्मी का तनाव', 'नमी की कमी', 'थ्रिप्स और सफेद मक्खी', 'पानी बचाने के लिए मल्च']
        }
    }
};

const SCHEMES = [
    {
        name: { en: 'PM-KISAN', te: 'పీఎం-కిసాన్', hi: 'पीएम-किसान' },
        benefit: {
            en: '₹6,000 a year in three instalments',
            te: 'సంవత్సరానికి ₹6,000, మూడు విడతలలో',
            hi: '₹6,000 प्रति वर्ष, तीन किस्तों में'
        },
        eligibility: {
            en: 'Small and marginal farmer families with land records (not income-tax payers or institutional landholders)',
            te: 'భూమి పత్రాలు ఉన్న చిన్న, సన్నకారు రైతు కుటుంబాలు (ఆదాయపు పన్ను చెల్లించేవారు, సంస్థలు కాదు)',
            hi: 'भूमि रिकॉर्ड वाले छोटे और सीमांत किसान परिवार (आयकर दाता या संस्थागत भूमिधारक नहीं)'
        },
        url: 'https://pmkisan.gov.in/'
    },
    {
        name: { en: 'PM Fasal Bima Yojana', te: 'పీఎం ఫసల్ బీమా యోజన', hi: 'पीएम फसल बीमा योजना' },
        benefit: {
            en: 'Crop insurance for notified crops',
            te: 'నోటిఫై చేసిన పంటలకు పంట బీమా',
            hi: 'अधिसूचित फसलों के लिए फसल बीमा'
        },
        eligibility: {
            en: 'All farmers, including tenant and sharecropper farmers',
            te: 'కౌలు, పంచుకునే రైతులతో సహా అందరు రైతులు',
            hi: 'बटाईदार और भूमिहीन किसानों सहित सभी किसान'
        },
        url: 'https://pmfby.gov.in/'
    },
    {
        name: { en: 'Kisan Credit Card', te: 'కిసాన్ క్రెడిట్ కార్డ్', hi: 'किसान क्रेडिट कार्ड' },
        benefit: {
            en: 'Short-term crop loan with interest subvention',
            te: 'వడ్డీ సబ్సిడీతో స్వల్పకాలిక పంట రుణం',
            hi: 'ब्याज सब्सिडी के साथ अल्पकालिक फसल ऋण'
        },
        eligibility: {
            en: 'Farmers, tenant farmers and self-help groups',
            te: 'రైతులు, కౌలు రైతులు మరియు స్వయం సహాయక సంఘాలు',
            hi: 'किसान, बटाईदार किसान और स्वयं सहायता समूह'
        },
        url: 'https://www.nabard.org/'
    },
    {
        name: { en: 'Soil Health Card', te: 'నేల ఆరోగ్య కార్డు', hi: 'मृदा स्वास्थ्य कार्ड' },
        benefit: {
            en: 'Soil test report and nutrient recommendations',
            te: 'నేల పరీక్ష నివేదిక మరియు ఎరువుల సిఫార్సులు',
            hi: 'मिट्टी परीक्षण रिपोर्ट और पोषक तत्व सिफारिशें'
        },
        eligibility: {
            en: 'All farmers; test every two years',
            te: 'అందరు రైతులు; ప్రతి రెండు సంవత్సరాలకు పరీక్ష',
            hi: 'सभी किसान; हर दो साल में परीक्षण'
        },
        url: 'https://soilhealth.dac.gov.in/'
    }
];

const state = {
    lang: 'en',
    mandiState: 'Telangana',
    mandi: undefined,
    forecast: undefined
};

let initialized = false;
let mandiRequestId = 0;
let forecastRequestId = 0;

function t(key) {
    const pack = I18N[state.lang] || I18N.en;
    return pack[key] || I18N.en[key] || key;
}

function locale() {
    return state.lang === 'te' ? 'te-IN' : state.lang === 'hi' ? 'hi-IN' : 'en-IN';
}

function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
    });
}

function number(value) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(parsed) : '—';
}

function shortPlace(value) {
    const parts = String(value || '').split(',').map(function (part) { return part.trim(); }).filter(Boolean);
    return parts.slice(0, 2).join(', ') || t('yourArea');
}

function getSeason(date) {
    const month = date.getMonth();
    if (month >= 9 || month <= 1) return { key: 'rabi', labelKey: 'seasonRabi' };
    if (month >= 2 && month <= 3) return { key: 'zaid', labelKey: 'seasonZaid' };
    return { key: 'kharif', labelKey: 'seasonKharif' };
}

function weatherForCode(code) {
    if (code === 0) return { icon: 'fa-sun', tone: '', key: 'weatherClear' };
    if (code === 1 || code === 2) return { icon: 'fa-cloud-sun', tone: '', key: 'weatherPartly' };
    if (code === 3) return { icon: 'fa-cloud', tone: '', key: 'weatherCloud' };
    if (code === 45 || code === 48) return { icon: 'fa-smog', tone: 'fog', key: 'weatherFog' };
    if (code >= 51 && code <= 67) return { icon: 'fa-cloud-rain', tone: 'rain', key: 'weatherRain' };
    if (code >= 71 && code <= 77) return { icon: 'fa-snowflake', tone: 'rain', key: 'weatherRain' };
    if (code >= 80 && code <= 82) return { icon: 'fa-cloud-showers-heavy', tone: 'rain', key: 'weatherShowers' };
    if (code >= 95) return { icon: 'fa-bolt', tone: 'storm', key: 'weatherStorm' };
    return { icon: 'fa-cloud', tone: '', key: 'weatherCloud' };
}

function buildStateSelect() {
    const select = document.getElementById('mandiState');
    if (!select) return;
    const names = Object.keys(STATE_NAMES);
    select.innerHTML = names.map(function (name) {
        return '<option value="' + escapeHtml(name) + '">' + escapeHtml(STATE_NAMES[name][state.lang] || name) + '</option>';
    }).join('');
    select.value = names.indexOf(state.mandiState) === -1 ? names[0] : state.mandiState;
}

function cropFor(commodity) {
    return CROPS.find(function (crop) { return crop.test.test(String(commodity || '')); });
}

function pickMandiRows(rows) {
    const picked = [];
    CROPS.forEach(function (crop) {
        if (picked.length >= 6) return;
        const matches = rows.filter(function (row) { return crop.test.test(String(row.commodity || '')); });
        if (!matches.length) return;
        const sorted = matches.slice().sort(function (a, b) {
            return (Number(a.modal_price) || 0) - (Number(b.modal_price) || 0);
        });
        const row = sorted[Math.floor(sorted.length / 2)];
        if (row) picked.push({ row: row, label: crop[state.lang] || crop.en });
    });
    if (picked.length) return picked;
    const seen = {};
    rows.forEach(function (row) {
        if (picked.length >= 6) return;
        const key = String(row.commodity || '');
        if (!key || seen[key]) return;
        seen[key] = true;
        picked.push({ row: row, label: String(row.commodity || '').replace(/\s*\([^)]*\)\s*/g, '') });
    });
    return picked;
}

function renderMandi() {
    const list = document.getElementById('mandiList');
    const dateBadge = document.getElementById('mandiDate');
    if (!list) return;
    if (dateBadge) {
        dateBadge.textContent = '—';
        dateBadge.removeAttribute('title');
    }
    if (state.mandi === undefined) {
        list.innerHTML = '<p class="live-loading">' + escapeHtml(t('mandiLoading')) + '</p>';
        return;
    }
    if (state.mandi === null) {
        list.innerHTML = '<p class="live-error">' + escapeHtml(t('mandiError')) + ' <a href="' + MANDI_PORTAL + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(t('officialPortal')) + '</a></p>';
        return;
    }
    const rows = state.mandi.rows || [];
    if (!rows.length) {
        list.innerHTML = '<p class="live-error">' + escapeHtml(t('noMandi')) + ' <a href="' + MANDI_PORTAL + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(t('officialPortal')) + '</a></p>';
        return;
    }
    if (dateBadge && state.mandi.date) {
        const parsed = new Date(state.mandi.date + 'T12:00:00');
        if (!Number.isNaN(parsed.getTime())) {
            dateBadge.textContent = new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short', year: 'numeric' }).format(parsed);
            dateBadge.title = dateBadge.textContent;
        } else {
            dateBadge.textContent = state.mandi.date;
        }
    }
    list.innerHTML = '<div class="mandi-head-row"><span>' + escapeHtml(t('crop')) + '</span><span>' + escapeHtml(t('modal')) + '</span><span>' + escapeHtml(t('range')) + '</span></div>' + pickMandiRows(rows).map(function (item) {
        const row = item.row;
        const min = number(row.min_price);
        const max = number(row.max_price);
        const range = min === max ? '₹' + min : '₹' + min + '–₹' + max;
        return '<div class="mandi-row">' +
            '<div class="mandi-crop"><strong>' + escapeHtml(item.label) + '</strong><small>' + escapeHtml(row.market || row.district || '') + '</small></div>' +
            '<div class="mandi-price">₹' + number(row.modal_price) + '<small>/qtl</small></div>' +
            '<div class="mandi-range">' + range + '</div>' +
            '</div>';
    }).join('');
}

async function loadMandi() {
    const requestId = ++mandiRequestId;
    const refresh = document.getElementById('mandiRefresh');
    if (refresh) {
        refresh.disabled = true;
        refresh.classList.add('is-spinning');
    }
    state.mandi = undefined;
    renderMandi();
    try {
        const params = new URLSearchParams({ state: state.mandiState, limit: '300' });
        const response = await fetch(MANDI_API + '?' + params.toString(), { headers: { Accept: 'application/json' } });
        if (!response.ok) throw new Error('Mandi request failed: ' + response.status);
        const payload = await response.json();
        if (requestId !== mandiRequestId) return;
        const rows = Array.isArray(payload.data) ? payload.data : [];
        const dates = rows.map(function (row) { return row.date; }).filter(Boolean).sort();
        state.mandi = { rows: rows, date: dates.length ? dates[dates.length - 1] : '' };
    } catch (error) {
        if (requestId !== mandiRequestId) return;
        console.warn('Unable to load live mandi prices:', error);
        state.mandi = null;
    } finally {
        if (requestId === mandiRequestId) {
            renderMandi();
            if (refresh) {
                refresh.disabled = false;
                refresh.classList.remove('is-spinning');
            }
        }
    }
}

function buildAdvice(days) {
    const rain = Math.max.apply(null, days.map(function (day) { return day.pop; }));
    const heat = Math.max.apply(null, days.map(function (day) { return day.max; }));
    const wind = Math.max.apply(null, days.map(function (day) { return day.wind; }));
    if (rain >= 60) return t('adviceRain');
    if (heat >= 38) return t('adviceHeat');
    if (wind >= 30) return t('adviceWind');
    if (rain >= 30) return t('adviceShowers');
    return t('adviceClear');
}

function renderForecast() {
    const list = document.getElementById('forecastList');
    const advice = document.getElementById('weatherAdvice');
    const place = document.getElementById('forecastPlace');
    if (!list) return;
    if (state.forecast === undefined) {
        list.innerHTML = '<li class="live-loading">' + escapeHtml(t('weatherLoading')) + '</li>';
        if (advice) advice.textContent = t('weatherLoading');
        return;
    }
    if (state.forecast === null) {
        list.innerHTML = '<li class="live-error">' + escapeHtml(t('forecastError')) + '</li>';
        if (advice) advice.textContent = t('forecastError');
        return;
    }
    const days = state.forecast.days || [];
    if (!days.length) {
        list.innerHTML = '<li class="live-error">' + escapeHtml(t('forecastError')) + '</li>';
        if (advice) advice.textContent = t('forecastError');
        return;
    }
    if (place) place.textContent = shortPlace(state.forecast.place);
    list.innerHTML = days.map(function (day) {
        const info = weatherForCode(day.code);
        const label = new Intl.DateTimeFormat(locale(), { weekday: 'short' }).format(new Date(day.time + 'T12:00:00'));
        return '<li>' +
            '<span class="forecast-day">' + escapeHtml(label) + '</span>' +
            '<i class="fas ' + info.icon + ' forecast-icon ' + info.tone + '" title="' + escapeHtml(t(info.key)) + '" aria-label="' + escapeHtml(t(info.key)) + '"></i>' +
            '<span class="forecast-temp">' + Math.round(day.max) + '° <span>/ ' + Math.round(day.min) + '°</span></span>' +
            '<span class="forecast-rain" title="' + escapeHtml(t('rain')) + '"><i class="fas fa-droplet"></i> ' + Math.round(day.pop) + '%</span>' +
            '</li>';
    }).join('');
    if (advice) advice.textContent = buildAdvice(days);
}

async function loadForecast(location) {
    const requestId = ++forecastRequestId;
    try {
        const params = new URLSearchParams({
            latitude: String(location.latitude),
            longitude: String(location.longitude),
            daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max',
            timezone: 'auto',
            forecast_days: '5'
        });
        const response = await fetch(WEATHER_API + '?' + params.toString());
        if (!response.ok) throw new Error('Weather request failed: ' + response.status);
        const payload = await response.json();
        if (requestId !== forecastRequestId) return;
        const daily = payload.daily;
        if (!daily || !Array.isArray(daily.time)) throw new Error('Weather response is incomplete');
        const days = daily.time.map(function (time, index) {
            return {
                time: time,
                code: Number(daily.weather_code[index]),
                max: Number(daily.temperature_2m_max[index]),
                min: Number(daily.temperature_2m_min[index]),
                pop: Number(daily.precipitation_probability_max ? daily.precipitation_probability_max[index] : 0) || 0,
                wind: Number(daily.wind_speed_10m_max ? daily.wind_speed_10m_max[index] : 0) || 0
            };
        }).filter(function (day) {
            return day.time && Number.isFinite(day.max) && Number.isFinite(day.min);
        });
        if (!days.length) throw new Error('Weather response has no daily values');
        state.forecast = { days: days, place: location.label || t('yourArea') };
        renderForecast();
    } catch (error) {
        if (requestId !== forecastRequestId) return;
        console.warn('Unable to load live forecast:', error);
        state.forecast = null;
        renderForecast();
    }
}

function renderCalendar() {
    const title = document.getElementById('calendarTitle');
    const badge = document.getElementById('calendarBadge');
    const sowList = document.getElementById('calendarSow');
    const watchList = document.getElementById('calendarWatch');
    if (!title || !sowList || !watchList) return;
    const now = new Date();
    const season = getSeason(now);
    const copy = (CALENDAR[season.key] && CALENDAR[season.key][state.lang]) || CALENDAR[season.key].en;
    const month = new Intl.DateTimeFormat(locale(), { month: 'long' }).format(now);
    title.textContent = t(season.labelKey) + ' · ' + month;
    if (badge) badge.textContent = t(season.labelKey);
    sowList.innerHTML = copy.sow.map(function (item) { return '<li>' + escapeHtml(item) + '</li>'; }).join('');
    watchList.innerHTML = copy.watch.map(function (item) { return '<li>' + escapeHtml(item) + '</li>'; }).join('');
}

function renderSchemes() {
    const list = document.getElementById('schemesList');
    if (!list) return;
    list.innerHTML = SCHEMES.map(function (scheme) {
        const name = scheme.name[state.lang] || scheme.name.en;
        const benefit = scheme.benefit[state.lang] || scheme.benefit.en;
        const eligibility = scheme.eligibility[state.lang] || scheme.eligibility.en;
        return '<a class="scheme-item" href="' + scheme.url + '" target="_blank" rel="noopener noreferrer">' +
            '<span class="scheme-name">' + escapeHtml(name) + ' <i class="fas fa-arrow-up-right-from-square" aria-hidden="true"></i></span>' +
            '<p class="scheme-benefit">' + escapeHtml(benefit) + '</p>' +
            '<p class="scheme-eligibility"><strong>' + escapeHtml(t('eligibility')) + ':</strong> ' + escapeHtml(eligibility) + '</p>' +
            '</a>';
    }).join('');
}

function formatLongDate(value) {
    const parts = new Intl.DateTimeFormat(locale(), {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    }).formatToParts(value);
    const part = function (type) {
        const match = parts.find(function (item) { return item.type === type; });
        return match ? match.value : '';
    };
    return part('weekday') + ', ' + part('day') + ' ' + part('month') + ' ' + part('year');
}

function updateDate() {
    const date = document.getElementById('liveDeskDate');
    if (!date) return;
    date.textContent = formatLongDate(new Date());
}

function applyLanguage() {
    const root = document.getElementById('liveDesk');
    if (!root) return;
    root.lang = state.lang;
    root.querySelectorAll('[data-desk-i18n]').forEach(function (element) {
        element.textContent = t(element.getAttribute('data-desk-i18n'));
    });
    root.querySelectorAll('[data-desk-lang-btn]').forEach(function (button) {
        button.setAttribute('aria-pressed', String(button.getAttribute('data-desk-lang-btn') === state.lang));
    });
    const languageGroup = root.querySelector('.live-desk-language-switch');
    if (languageGroup) languageGroup.setAttribute('aria-label', t('language'));
    updateDate();
    buildStateSelect();
    renderMandi();
    renderForecast();
    renderCalendar();
    renderSchemes();
}

function setLanguage(lang) {
    if (!I18N[lang] || lang === state.lang) return;
    state.lang = lang;
    try { localStorage.setItem(LANGUAGE_KEY, lang); } catch (error) { /* storage can be unavailable */ }
    applyLanguage();
}

export function initializeLiveDesk() {
    if (initialized) return;
    const root = document.getElementById('liveDesk');
    if (!root) return;
    initialized = true;
    try {
        const savedLanguage = localStorage.getItem(LANGUAGE_KEY);
        if (savedLanguage && I18N[savedLanguage]) state.lang = savedLanguage;
        const savedState = localStorage.getItem(MANDI_STATE_KEY);
        if (savedState && STATE_NAMES[savedState]) state.mandiState = savedState;
    } catch (error) { /* use defaults */ }

    root.addEventListener('click', function (event) {
        const languageButton = event.target.closest('[data-desk-lang-btn]');
        if (languageButton) {
            setLanguage(languageButton.getAttribute('data-desk-lang-btn'));
        }
    });

    const stateSelect = document.getElementById('mandiState');
    if (stateSelect) {
        stateSelect.addEventListener('change', function () {
            state.mandiState = stateSelect.value;
            try { localStorage.setItem(MANDI_STATE_KEY, state.mandiState); } catch (error) { /* ignore */ }
            loadMandi();
        });
    }
    const refresh = document.getElementById('mandiRefresh');
    if (refresh) refresh.addEventListener('click', loadMandi);

    applyLanguage();
    loadMandi();
    loadForecast(DEFAULT_LOCATION);
    window.addEventListener('damgo:weather-location', function (event) {
        if (event.detail && Number.isFinite(event.detail.latitude) && Number.isFinite(event.detail.longitude)) {
            loadForecast(event.detail);
        }
    });
}
