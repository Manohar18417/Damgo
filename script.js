import { initializeShop, syncShopVisibility } from './shop.js';
import { initializeProfitCalculator } from './profit-calculator.js';
import { initializeMachineryRental } from './rental.js';
import { initializeLiveDesk } from './live-desk.js';
import { initCropPlanner } from './crop-planner.js';

// The planner is started by showSection(), which is defined below and also
// called from inline onclick handlers.
window.initCropPlanner = initCropPlanner;

// DAMGO Agricultural Platform - Complete JavaScript Functionality

// Global variables
let currentUser = null;
let isRegistering = false;
let uploadedImage = null;
let cropDoctorInitialized = false;
let cropAdvisoryInitialized = false;

// Account storage keys and password-hashing settings
const ACCOUNT_KEY = 'damgoAccount';
const SESSION_KEY = 'damgoSession';
const LEGACY_ACCOUNT_KEY = 'damgoUser';
const PASSWORD_ITERATIONS = 150000;
const PASSWORD_HASH_BYTES = 32;

// Convert a byte array to a lowercase hex string
function bytesToHex(bytes) {
return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

// Create a random 16-byte salt as hex
function generateSalt() {
const salt = new Uint8Array(16);
crypto.getRandomValues(salt);
return bytesToHex(salt);
}

// Derive a password hash with PBKDF2-SHA256 so plain-text passwords are never stored
async function derivePasswordHash(password, saltHex, iterations = PASSWORD_ITERATIONS) {
if (!window.crypto?.subtle) {
throw new Error('Web Crypto is not available in this browser');
}
const salt = Uint8Array.from(saltHex.match(/.{2}/g).map(hex => parseInt(hex, 16)));
const keyMaterial = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, keyMaterial, PASSWORD_HASH_BYTES * 8);
return bytesToHex(new Uint8Array(bits));
}

async function createPasswordRecord(password) {
const salt = generateSalt();
const passwordHash = await derivePasswordHash(password, salt);
return { salt, iterations: PASSWORD_ITERATIONS, passwordHash };
}

async function passwordMatches(password, account) {
if (!account?.salt || !account?.passwordHash) return false;
const candidate = await derivePasswordHash(password, account.salt, account.iterations || PASSWORD_ITERATIONS);
return candidate === account.passwordHash;
}

// Read the saved account record (migrating the legacy damgoUser key once)
function readStoredAccount() {
let stored = localStorage.getItem(ACCOUNT_KEY);
if (!stored) {
const legacy = localStorage.getItem(LEGACY_ACCOUNT_KEY);
if (legacy) {
localStorage.setItem(ACCOUNT_KEY, legacy);
localStorage.removeItem(LEGACY_ACCOUNT_KEY);
stored = legacy;
}
}
if (!stored) return null;
try {
return JSON.parse(stored);
} catch (error) {
console.error('Error parsing stored account:', error);
localStorage.removeItem(ACCOUNT_KEY);
return null;
}
}

function saveStoredAccount(account) {
localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
}

// Start a session without exposing the credential hash to page code
function startSession(account) {
localStorage.setItem(SESSION_KEY, JSON.stringify({ email: account.email }));
currentUser = {
name: account.name,
phone: account.phone,
state: account.state,
district: account.district,
acres: account.acres,
email: account.email
};
}

// State weather data
const stateWeatherData = {
    'Andhra Pradesh': { latitude: 16.5062, longitude: 80.648, label: 'Andhra Pradesh' },
    'Telangana': { latitude: 17.385, longitude: 78.4867, label: 'Hyderabad' },
    'Maharashtra': { latitude: 19.076, longitude: 72.8777, label: 'Maharashtra' },
    'Punjab': { latitude: 30.7333, longitude: 76.7794, label: 'Punjab' },
    'Uttar Pradesh': { latitude: 26.8467, longitude: 80.9462, label: 'Uttar Pradesh' },
    'Karnataka': { latitude: 12.9716, longitude: 77.5946, label: 'Karnataka' },
    'Tamil Nadu': { latitude: 13.0827, longitude: 80.2707, label: 'Tamil Nadu' },
    'Gujarat': { latitude: 23.0225, longitude: 72.5714, label: 'Gujarat' },
    'Rajasthan': { latitude: 26.9124, longitude: 75.7873, label: 'Rajasthan' },
    'West Bengal': { latitude: 22.5726, longitude: 88.3639, label: 'West Bengal' },
    'Madhya Pradesh': { latitude: 23.2599, longitude: 77.4126, label: 'Madhya Pradesh' },
    'Haryana': { latitude: 29.0588, longitude: 76.0856, label: 'Haryana' }
};

// Sample disease database for CropScan AI
const diseaseDatabase = {
    'leaf_spot': {
        name: 'Leaf Spot Disease',
        description: 'Leaf spot is a common fungal disease that affects many crops. It appears as small, dark spots on leaves that can expand and merge, causing leaf yellowing and premature drop.',
        treatments: [
            'Apply copper-based fungicide spray every 7-10 days',
            'Remove and destroy infected leaves immediately',
            'Improve air circulation around plants',
            'Apply neem oil solution as organic treatment',
            'Use resistant varieties for future planting'
        ],
        prevention: [
            'Avoid overhead watering to reduce leaf wetness',
            'Maintain proper plant spacing for air circulation',
            'Remove plant debris from the field regularly',
            'Apply preventive fungicide before disease onset',
            'Practice crop rotation with non-host plants'
        ]
    },
    'blight': {
        name: 'Early Blight',
        description: 'Early blight is a fungal disease that causes dark, concentric ring spots on leaves. It typically starts on older leaves and progresses upward, potentially affecting fruit quality.',
        treatments: [
            'Apply chlorothalonil or mancozeb fungicide',
            'Remove affected leaves and dispose properly',
            'Increase potassium fertilization to strengthen plants',
            'Use drip irrigation instead of sprinkler systems',
            'Apply organic copper sulfate solution'
        ],
        prevention: [
            'Plant resistant varieties when available',
            'Ensure adequate plant nutrition, especially potassium',
            'Avoid working in wet fields',
            'Mulch around plants to prevent soil splash',
            'Maintain proper field sanitation practices'
        ]
    },
    'powdery_mildew': {
        name: 'Powdery Mildew',
        description: 'Powdery mildew appears as white, powdery spots on leaves and stems. It thrives in warm, dry conditions and can significantly reduce plant vigor and yield.',
        treatments: [
            'Apply sulfur-based fungicide spray',
            'Use potassium bicarbonate solution (1 tsp per quart water)',
            'Apply neem oil in early morning or evening',
            'Remove severely infected plant parts',
            'Improve air circulation around plants'
        ],
        prevention: [
            'Plant in areas with good air circulation',
            'Avoid overhead watering late in the day',
            'Space plants properly to reduce humidity',
            'Choose resistant varieties when possible',
            'Monitor plants regularly for early detection'
        ]
    }
};

// Crop guide used by the advisory engine. Each crop records the conditions it suits.
const cropDatabase = {
    rice: {
        name: 'Rice',
        image: '/crops/rice.jpg',
        description: 'Paddy is the main staple crop on clay or silt soils that hold water. It performs best with assured irrigation or a good monsoon.',
        why: 'Rice needs standing water, so heavy soils that retain moisture give the best results.',
        season: 'Kharif sowing in June–July; Rabi planting is possible in the south with irrigation',
        harvestTime: 'Ready in 120–150 days',
        yield: '22–28 quintals per acre',
        yieldPerAcre: 25,
        unit: 'quintals',
        soils: ['clay', 'silt', 'loamy', 'peaty'],
        seasons: ['kharif', 'rabi'],
        water: ['rainfall', 'irrigation', 'both'],
        zones: ['coastal', 'east', 'south', 'northeast'],
        budget: ['low', 'medium'],
        cost: 'medium'
    },
    wheat: {
        name: 'Wheat',
        image: '/crops/wheat.jpg',
        description: 'Wheat is a cool-season cereal for well-drained loam or clay soils. It needs reliable irrigation through the Rabi months.',
        why: 'Wheat needs cool winter temperatures and irrigation at crown-root and grain-filling stages.',
        season: 'Sow in Rabi (November–December)',
        harvestTime: 'Ready in 110–130 days',
        yield: '18–22 quintals per acre',
        yieldPerAcre: 20,
        unit: 'quintals',
        soils: ['loamy', 'clay', 'silt'],
        seasons: ['rabi'],
        water: ['irrigation', 'both'],
        zones: ['north', 'central', 'west'],
        budget: ['medium', 'high'],
        cost: 'medium'
    },
    maize: {
        name: 'Maize',
        image: '/crops/maize.jpg',
        description: 'Maize is an adaptable, short-duration cereal that grows on light or heavy soils. It works well in rotation and responds to irrigation.',
        why: 'Maize matures faster than most cereals and tolerates a wide range of soils and seasons.',
        season: 'Kharif (June–July), Rabi (October–November) or Zaid (February–March)',
        harvestTime: 'Ready in 90–110 days',
        yield: '25–32 quintals per acre',
        yieldPerAcre: 28,
        unit: 'quintals',
        soils: ['sandy', 'loamy', 'clay', 'silt', 'chalky'],
        seasons: ['kharif', 'rabi', 'zaid'],
        water: ['rainfall', 'irrigation', 'both'],
        zones: ['all'],
        budget: ['low', 'medium'],
        cost: 'low'
    },
    groundnut: {
        name: 'Groundnut',
        image: '/crops/groundnut.jpg',
        description: 'Groundnut is a warm-season crop that performs well on light, sandy soils. It needs moderate water and fits well in rotation with cereals.',
        why: 'Groundnut grows well on light soils, adds nitrogen to the soil and matures in about 110 days.',
        season: 'Kharif sowing with the monsoon; Rabi sowing in November–December in the south',
        harvestTime: 'Ready in 100–120 days',
        yield: '10–14 quintals per acre',
        yieldPerAcre: 12,
        unit: 'quintals',
        soils: ['sandy', 'loamy', 'silt'],
        seasons: ['kharif', 'rabi', 'zaid'],
        water: ['rainfall', 'irrigation', 'both'],
        zones: ['coastal', 'south', 'west', 'central'],
        budget: ['low', 'medium'],
        cost: 'low'
    },
    green_gram: {
        name: 'Green Gram (Moong)',
        image: '/crops/green_gram.jpg',
        description: 'Green gram is a short-duration pulse that adds nitrogen to the soil. It needs modest inputs and fits between two main crops.',
        why: 'Green gram finishes in about two months and improves soil fertility for the next crop.',
        season: 'Kharif, Rabi or Zaid — a 60–75 day crop',
        harvestTime: 'Ready in 60–75 days',
        yield: '4–6 quintals per acre',
        yieldPerAcre: 5,
        unit: 'quintals',
        soils: ['sandy', 'loamy', 'clay', 'chalky'],
        seasons: ['kharif', 'rabi', 'zaid'],
        water: ['rainfall', 'irrigation', 'both'],
        zones: ['all'],
        budget: ['low'],
        cost: 'low'
    },
    ragi: {
        name: 'Finger Millet (Ragi)',
        image: '/crops/ragi.jpg',
        description: 'Finger millet tolerates dry spells and poorer soils, making it a low-risk choice where water is limited.',
        why: 'Ragi is hardy, needs little water and still gives a dependable harvest in dry years.',
        season: 'Kharif (June–July) or Zaid (February–March)',
        harvestTime: 'Ready in 100–120 days',
        yield: '8–12 quintals per acre',
        yieldPerAcre: 10,
        unit: 'quintals',
        soils: ['sandy', 'loamy', 'chalky'],
        seasons: ['kharif', 'zaid'],
        water: ['rainfall', 'irrigation', 'both'],
        zones: ['south', 'central', 'west'],
        budget: ['low'],
        cost: 'low'
    },
    pearl_millet: {
        name: 'Pearl Millet (Bajra)',
        image: '/crops/pearl_millet.jpg',
        description: 'Pearl millet is a hardy dryland cereal for light, sandy or chalky soils. It yields reliably with limited water.',
        why: 'Bajra tolerates dry spells, poor soils and high temperatures, making it a low-risk choice.',
        season: 'Kharif (June–July) or Zaid (February–March)',
        harvestTime: 'Ready in 75–90 days',
        yield: '8–12 quintals per acre',
        yieldPerAcre: 10,
        unit: 'quintals',
        soils: ['sandy', 'loamy', 'chalky'],
        seasons: ['kharif', 'zaid'],
        water: ['rainfall', 'irrigation', 'both'],
        zones: ['north', 'west', 'central', 'south'],
        budget: ['low', 'medium'],
        cost: 'low'
    },
    sorghum: {
        name: 'Sorghum (Jowar)',
        image: '/crops/sorghum.jpg',
        description: 'Sorghum is a versatile cereal for warm, dry regions. It grows on clay or loamy soils and can be grown for grain or fodder.',
        why: 'Jowar handles heat and moderate moisture stress and fits both Kharif and Rabi rotations.',
        season: 'Kharif (June–July) or Rabi (September–October)',
        harvestTime: 'Ready in 100–120 days',
        yield: '10–14 quintals per acre',
        yieldPerAcre: 12,
        unit: 'quintals',
        soils: ['clay', 'loamy', 'sandy', 'chalky'],
        seasons: ['kharif', 'rabi'],
        water: ['rainfall', 'irrigation', 'both'],
        zones: ['central', 'west', 'south', 'north'],
        budget: ['low', 'medium'],
        cost: 'low'
    },
    tapioca: {
        name: 'Tapioca (Cassava)',
        image: '/crops/tapioca.jpg',
        description: 'Tapioca is a hardy root crop for acid-prone or peaty soils. It tolerates heavy rain and needs little care once established.',
        why: 'Tapioca yields well on soils where cereals struggle and can be harvested over several months.',
        season: 'Kharif (June–July) or Zaid (February–March)',
        harvestTime: 'Ready in 8–10 months',
        yield: '10–15 tonnes per acre',
        yieldPerAcre: 12,
        unit: 'tonnes',
        soils: ['sandy', 'loamy', 'peaty', 'silt'],
        seasons: ['kharif', 'zaid'],
        water: ['rainfall', 'irrigation', 'both'],
        zones: ['south', 'coastal', 'east', 'northeast'],
        budget: ['low', 'medium'],
        cost: 'low'
    },
    banana: {
        name: 'Banana',
        image: '/crops/banana.jpg',
        description: 'Banana is a high-yielding fruit crop for deep, well-drained soil. It needs steady moisture and protection from strong wind.',
        why: 'Banana gives regular income and grows well on fertile, moisture-retentive soils.',
        season: 'Plant in Kharif, Rabi or Zaid with assured moisture',
        harvestTime: 'First harvest in 11–14 months',
        yield: '12–20 tonnes per acre',
        yieldPerAcre: 16,
        unit: 'tonnes',
        soils: ['loamy', 'silt', 'peaty', 'clay'],
        seasons: ['kharif', 'rabi', 'zaid'],
        water: ['irrigation', 'both'],
        zones: ['south', 'coastal', 'east', 'northeast', 'west'],
        budget: ['high'],
        cost: 'high'
    },
    sweet_potato: {
        name: 'Sweet Potato',
        image: '/crops/sweet_potato.jpg',
        description: 'Sweet potato is a short, low-input root crop for light or peaty soils. It covers the ground quickly and needs moderate moisture.',
        why: 'Sweet potato matures in about four months and gives a steady yield with little fertiliser.',
        season: 'Kharif, Rabi or Zaid where moisture is available',
        harvestTime: 'Ready in 100–120 days',
        yield: '8–12 tonnes per acre',
        yieldPerAcre: 10,
        unit: 'tonnes',
        soils: ['sandy', 'loamy', 'peaty', 'silt'],
        seasons: ['kharif', 'rabi', 'zaid'],
        water: ['rainfall', 'irrigation', 'both'],
        zones: ['east', 'northeast', 'south', 'coastal', 'central'],
        budget: ['low', 'medium'],
        cost: 'low'
    },
    chilli: {
        name: 'Chilli',
        image: '/crops/chilli.jpg',
        description: 'Chilli is a high-value cash crop that needs careful water, pest and disease management. It suits well-drained soils and a warm season.',
        why: 'Chilli gives high returns per acre but needs steady irrigation and close pest monitoring.',
        season: 'Kharif (June–July) or Rabi (September–October)',
        harvestTime: 'First picking in 90–120 days; harvest continues for 150–180 days',
        yield: '8–12 quintals of dry chilli per acre',
        yieldPerAcre: 10,
        unit: 'quintals',
        soils: ['sandy', 'loamy', 'clay'],
        seasons: ['kharif', 'rabi'],
        water: ['irrigation', 'both'],
        zones: ['coastal', 'south', 'central'],
        budget: ['medium', 'high'],
        cost: 'high',
        valueCrop: true
    },
    tomato: {
        name: 'Tomato',
        image: '/crops/tomato.jpg',
        description: 'Tomato gives quick returns on small plots but is sensitive to heat, water stress and disease. It needs well-drained soil and regular care.',
        why: 'Tomato is a high-value crop for small farms, provided water and market access are reliable.',
        season: 'Kharif, Rabi or Zaid, depending on local temperatures',
        harvestTime: 'First harvest in 90–110 days; picking continues for 120–150 days',
        yield: '150–250 quintals per acre',
        yieldPerAcre: 200,
        unit: 'quintals',
        soils: ['sandy', 'loamy'],
        seasons: ['kharif', 'rabi', 'zaid'],
        water: ['irrigation', 'both'],
        zones: ['all'],
        budget: ['medium', 'high'],
        cost: 'high',
        valueCrop: true
    },
    cotton: {
        name: 'Cotton',
        image: '/crops/cotton.jpg',
        description: 'Cotton is a long-duration cash crop that performs best on black (clay-rich) or loamy soil with a warm, frost-free season.',
        why: 'Cotton needs a long warm season and deep soil, but it tolerates moderate dry spells.',
        season: 'Sow in Kharif (May–June)',
        harvestTime: 'Ready in 160–200 days',
        yield: '8–10 quintals of lint per acre',
        yieldPerAcre: 9,
        unit: 'quintals',
        soils: ['clay', 'loamy'],
        seasons: ['kharif'],
        water: ['rainfall', 'irrigation', 'both'],
        zones: ['central', 'west', 'south'],
        budget: ['medium', 'high'],
        cost: 'medium'
    },
    sugarcane: {
        name: 'Sugarcane',
        image: '/crops/sugarcane.jpg',
        description: 'Sugarcane is a high-input, long-duration crop that needs deep fertile soil and assured irrigation for most of the year.',
        why: 'Sugarcane gives high yields but ties up the land for 12–18 months and needs heavy irrigation.',
        season: 'Plant in Kharif or Zaid (January–February or October–November)',
        harvestTime: 'Ready in 12–18 months',
        yield: '30–40 tonnes per acre',
        yieldPerAcre: 35,
        unit: 'tonnes',
        soils: ['loamy', 'clay', 'silt'],
        seasons: ['kharif', 'zaid'],
        water: ['irrigation', 'both'],
        zones: ['north', 'south', 'west', 'east'],
        budget: ['high', 'premium'],
        cost: 'high'
    }
};

// Indicative all-inclusive cultivation cost per acre (INR). These are planning
// estimates for seed, fertiliser, labour, irrigation and machinery.
const CROP_COST_PER_ACRE = {
    rice: 35000,
    wheat: 22000,
    maize: 18000,
    groundnut: 30000,
    green_gram: 12000,
    ragi: 15000,
    pearl_millet: 10000,
    sorghum: 12000,
    chilli: 80000,
    tomato: 70000,
    cotton: 40000,
    sugarcane: 85000,
    tapioca: 35000,
    banana: 90000,
    sweet_potato: 30000
};

Object.keys(cropDatabase).forEach(function (key) {
    cropDatabase[key].costPerAcre = CROP_COST_PER_ACRE[key] || 20000;
});

const BUDGET_RANGES = {
    low: { label: '₹10,000 – ₹50,000', min: 10000, max: 50000 },
    medium: { label: '₹50,000 – ₹1,00,000', min: 50000, max: 100000 },
    high: { label: '₹1,00,000 – ₹2,00,000', min: 100000, max: 200000 },
    premium: { label: 'above ₹2,00,000', min: 200000, max: null }
};

function formatINR(value) {
    return Math.round(Number(value) || 0).toLocaleString('en-IN');
}

// Educational videos shown from the three video cards.
const videoLibrary = {
    crop: {
        youtubeId: 'hZjpUE29yes',
        title: 'The Basics of Crop Rotation',
        description: 'A clear, practical introduction to planning crop rotations for healthier soil, fewer pests and stronger harvests.',
        kicker: 'Crop management · Practical guide'
    },
    irrigation: {
        youtubeId: 'Y0BI2cMNOj0',
        title: 'How to Setup a Drip Irrigation System for Small Farms',
        description: 'A step-by-step guide for beginners on laying out and installing a drip irrigation system on a small farm.',
        kicker: 'Irrigation · Step-by-step guide'
    },
    organic: {
        youtubeId: '0H13lBIualM',
        title: 'Integrated Natural Organic Farming System',
        description: 'A farmer-led look at how natural inputs, soil care and mixed planting can build a productive organic farm.',
        kicker: 'Organic farming · Farmer story'
    },
    scouting: {
        youtubeId: 'nJkEKOBGabc',
        title: 'Scouting for Pests and Diseases on Crops',
        description: 'Holland Greentech shows how to walk a crop and check leaves, stems and fruit for early signs of pests and disease, so a problem is caught while it can still be treated cheaply.',
        kicker: 'Pest scouting · Field walk'
    },
    postharvest: {
        youtubeId: 'l0Yh3H5bBxA',
        title: 'Drying Grain after Harvest',
        description: 'Why grain must be dried properly after threshing, and how a drying setup protects quality so the produce keeps its weight and fetches a better mandi price.',
        kicker: 'Post-harvest · Grain drying'
    },
    nursery: {
        youtubeId: 'pmTX8m5IB5s',
        title: 'Raising Vegetable Seedlings in Nursery Trays',
        description: 'A practical nursery walkthrough — filling trays, sowing, watering and caring for seedlings so strong transplants go into the main field at the right time.',
        kicker: 'Nursery · Tray seedling raising'
    }
};

let lastVideoTrigger = null;

function getSectionNameFromHash() {
    const raw = (window.location.hash || '').replace(/^#/, '');
    if (!raw) return 'home';
    return document.getElementById(raw + '-section') ? raw : null;
}

function setSectionUrl(sectionName, replace) {
    const state = { section: sectionName };
    const url = sectionName === 'home'
        ? window.location.pathname + window.location.search
        : '#' + sectionName;
    if (replace) {
        history.replaceState(state, '', url);
    } else {
        history.pushState(state, '', url);
    }
}

// Show section function - MUST be global
function showSection(sectionName, options) {
    options = options || {};
    console.log('Showing section:', sectionName);

    // Hide all sections
    const sections = document.querySelectorAll('.page-section');
    sections.forEach(section => {
        section.classList.remove('active');
    });

    // Show target section
    const targetSection = document.getElementById(sectionName + '-section');
    if (targetSection) {
        targetSection.classList.add('active');
        targetSection.scrollIntoView({ behavior: options.immediate ? 'auto' : 'smooth', block: 'start' });
    } else {
        console.error('Section not found:', sectionName + '-section');
    }

    // Keep the URL shareable and give the browser Back button something to return to.
    if (!options.skipHistory) {
        const targetHash = sectionName === 'home' ? '' : '#' + sectionName;
        if ((window.location.hash || '') !== targetHash) {
            setSectionUrl(sectionName, options.replaceHistory);
        }
    }

    // Update navigation active state
    updateNavActiveState(sectionName);

    // A direct visit to the farm desk always shows every card
    if (sectionName === 'farm-desk') focusDeskCard(null);

    // Close mobile menu if open
    closeMobileMenu();
    syncShopVisibility();
    if (sectionName === 'buy-products') initializeShop(showNotification);
    if (sectionName === 'profit-calculator') initializeProfitCalculator();
    if (sectionName === 'harvesting') initializeMachineryRental(showNotification);
    if (sectionName === 'crop-planner' && typeof window.initCropPlanner === 'function') {
        window.initCropPlanner();
    }

    // Initialize section-specific functionality
    if (sectionName === 'crop-doctor') {
        initializeCropDoctor();
        loadCropImageModel().catch(function () {});
    } else if (sectionName === 'crop-advisory') {
        initializeCropAdvisory();
    }

}

// Make showSection globally accessible
window.showSection = showSection;

// Farm desk focus: show a single desk card opened from a home tile
const DESK_CARDS = ['mandi', 'weather', 'calendar', 'schemes'];

function focusDeskCard(card) {
    const desk = document.getElementById('liveDesk');
    if (!desk) return;
    const valid = DESK_CARDS.includes(card);
    desk.classList.toggle('desk-focused', valid);
    if (valid) {
        desk.dataset.focus = card;
    } else {
        delete desk.dataset.focus;
    }
    const clear = document.getElementById('deskShowAll');
    if (clear) clear.hidden = !valid;
}

function openFarmDesk(card) {
    showSection('farm-desk');
    focusDeskCard(card);
}

window.openFarmDesk = openFarmDesk;

// A drag that selects text can still produce a click on a navigation control.
// Briefly ignore navigation clicks that immediately follow a non-empty selection.
let navigationClickGuardUntil = 0;
let navigationMouseDownSelection = '';

document.addEventListener('mousedown', function () {
    const selection = window.getSelection();
    navigationMouseDownSelection = selection ? selection.toString() : '';
}, true);

document.addEventListener('mouseup', function () {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) return;

    const selectedText = selection.toString().trim();
    if (selectedText && selectedText !== navigationMouseDownSelection.trim()) {
        navigationClickGuardUntil = performance.now() + 400;
    }
}, true);

document.addEventListener('click', function (event) {
    if (event.detail === 0 || performance.now() > navigationClickGuardUntil) return;
    const navigationTarget = event.target instanceof Element
        ? event.target.closest('.back-btn, .nav-link, .nav-brand, [data-video]')
        : null;
    if (!navigationTarget) return;

    navigationClickGuardUntil = 0;
    event.preventDefault();
    event.stopImmediatePropagation();
}, true);

window.addEventListener('popstate', function () {
    const section = getSectionNameFromHash();
    if (section) {
        showSection(section, { skipHistory: true, immediate: true });
    }
});

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM loaded, initializing...');
    initializeApp();

    const initialSection = getSectionNameFromHash();
    if (initialSection && initialSection !== 'home') {
        showSection(initialSection, { skipHistory: true, immediate: true });
    } else if (window.location.hash && !initialSection) {
        history.replaceState(null, '', window.location.pathname + window.location.search);
    }
});

// Keep content clear of the fixed header at every width, including wrapped weather chips.
function syncHeaderHeight() {
    const header = document.querySelector('.header');
    if (!header) return;
    document.documentElement.style.setProperty('--header-height', Math.ceil(header.getBoundingClientRect().height) + 'px');
}

function setupHeaderHeightSync() {
    syncHeaderHeight();
    window.addEventListener('resize', syncHeaderHeight);
    window.addEventListener('load', syncHeaderHeight);
    if (window.ResizeObserver) {
        const header = document.querySelector('.header');
        if (header) new ResizeObserver(syncHeaderHeight).observe(header);
    }
}

// Initialize the entire application
function initializeApp() {
    checkStoredUser();
    setupWeatherControls();
    updateWeatherInfo();
    setupHeaderHeightSync();
    setupEventListeners();
    setupContactForm();
    initializeCropDoctor();
    initializeCropAdvisory();
    initializeVideoLibrary();
    initializeShop(showNotification);
    initializeProfitCalculator();
    initializeMachineryRental(showNotification);
    initializeLiveDesk();
}

// Setup all event listeners
function setupEventListeners() {
    // Login button
    const loginBtn = document.getElementById('loginBtn');
    if (loginBtn) {
        loginBtn.addEventListener('click', function() {
            if (currentUser) {
                logout();
            } else {
                openLoginModal();
            }
        });
    }

    // Modal close button
    const modalClose = document.getElementById('modalClose');
    if (modalClose) {
        modalClose.addEventListener('click', closeLoginModal);
    }

    // Modal background click
    const loginModal = document.getElementById('loginModal');
    if (loginModal) {
        loginModal.addEventListener('click', function(e) {
            if (e.target === loginModal) {
                closeLoginModal();
            }
        });
    }

    // Auth form submission
    const authForm = document.getElementById('authForm');
    if (authForm) {
        authForm.addEventListener('submit', handleAuthSubmission);
    }

    // Toggle between login and register
    const toggleBtn = document.getElementById('toggleBtn');
    if (toggleBtn) {
        toggleBtn.addEventListener('click', toggleAuthMode);
    }

    // Mobile menu button
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    if (mobileMenuBtn) {
        mobileMenuBtn.addEventListener('click', toggleMobileMenu);
    }
}

// Open login modal
function openLoginModal() {
    const loginModal = document.getElementById('loginModal');
    if (loginModal) {
        loginModal.classList.add('active');
        resetForm();
    }
}

// Close login modal
function closeLoginModal() {
    const loginModal = document.getElementById('loginModal');
    if (loginModal) {
        loginModal.classList.remove('active');
        resetForm();
    }
}

// Handle authentication form submission
function handleAuthSubmission(event) {
    event.preventDefault();
    console.log('Form submitted, isRegistering:', isRegistering);
    
    if (isRegistering) {
        handleRegistration();
    } else {
        handleLogin();
    }
}

// Toggle between login and register modes
function toggleAuthMode() {
    isRegistering = !isRegistering;
    
    const modalTitle = document.getElementById('modalTitle');
    const submitBtn = document.getElementById('submitBtn');
    const toggleBtn = document.getElementById('toggleBtn');
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    
    if (isRegistering) {
        if (modalTitle) modalTitle.textContent = 'Register';
        if (submitBtn) submitBtn.textContent = 'Register';
        if (toggleBtn) toggleBtn.textContent = 'Already have an account? Login';
        if (loginForm) loginForm.style.display = 'none';
        if (registerForm) registerForm.style.display = 'block';
    } else {
        if (modalTitle) modalTitle.textContent = 'Login';
        if (submitBtn) submitBtn.textContent = 'Login';
        if (toggleBtn) toggleBtn.textContent = "Don't have an account? Register";
        if (loginForm) loginForm.style.display = 'block';
        if (registerForm) registerForm.style.display = 'none';
    }
}

// Handle user registration
// Handle user registration
async function handleRegistration() {
 console.log('Starting registration process...');

 try {
 // Get all form fields with detailed logging
 const nameField = document.getElementById('registerName');
 const phoneField = document.getElementById('registerPhone');
 const stateField = document.getElementById('registerState');
 const districtField = document.getElementById('registerDistrict');
 const acresField = document.getElementById('registerAcres');
 const emailField = document.getElementById('registerEmail');
 const passwordField = document.getElementById('registerPassword');

 console.log('Form fields found:', {
 name: !!nameField,
 phone: !!phoneField,
 state: !!stateField,
 district: !!districtField,
 acres: !!acresField,
 email: !!emailField,
 password: !!passwordField
 });

 // Check if all fields exist
 if (!nameField || !phoneField || !stateField || !districtField || !acresField || !emailField || !passwordField) {
 console.error('Some registration form fields are missing');
 showNotification('Registration form error. Please refresh the page and try again.', 'error');
 return;
 }

 // Get form values
 const formData = {
 name: nameField.value.trim(),
 phone: phoneField.value.trim(),
 state: stateField.value,
 district: districtField.value.trim(),
 acres: acresField.value.trim(),
 email: emailField.value.trim(),
 password: passwordField.value.trim()
 };

 // Validate all required fields
 const missingFields = [];
 if (!formData.name) missingFields.push('Name');
 if (!formData.phone) missingFields.push('Phone');
 if (!formData.state) missingFields.push('State');
 if (!formData.district) missingFields.push('District');
 if (!formData.acres) missingFields.push('Acres');
 if (!formData.email) missingFields.push('Email');
 if (!formData.password) missingFields.push('Password');

 if (missingFields.length > 0) {
 showNotification(`Please fill in the following fields: ${missingFields.join(', ')}`, 'error');
 return;
 }

 const submitBtn = document.getElementById('submitBtn');
 if (submitBtn) {
 submitBtn.disabled = true;
 submitBtn.textContent = 'Creating account...';
 }

 try {
 // Store only a salted password hash, never the plain-text password
 const credential = await createPasswordRecord(formData.password);
 const account = {
 name: formData.name,
 phone: formData.phone,
 state: formData.state,
 district: formData.district,
 acres: formData.acres,
 email: formData.email,
 salt: credential.salt,
 iterations: credential.iterations,
 passwordHash: credential.passwordHash,
 createdAt: new Date().toISOString()
 };

 saveStoredAccount(account);
 startSession(account);

 // Update UI
 displayUserWelcome();
 updateLoginButton();
 closeLoginModal();
 updateWeatherInfo();

 showNotification(`🌾 Welcome to DAMGO AgriTech, ${account.name}! Your farm details (${account.acres} acres in ${account.district}, ${account.state}) have been saved.`, 'success');
 } catch (error) {
 console.error('Error during registration processing:', error);
 showNotification('Registration failed. Please try again.', 'error');
 } finally {
 if (submitBtn) {
 submitBtn.disabled = false;
 submitBtn.textContent = isRegistering ? 'Register' : 'Login';
 }
 }

 } catch (error) {
 console.error('Registration error:', error);
 showNotification('Registration failed. Please try again.', 'error');
 }
}

// Handle user login
// Handle user login
async function handleLogin() {
 console.log('Handling login...');

 const email = document.getElementById('loginEmail')?.value || '';
 const password = document.getElementById('loginPassword')?.value || '';

 if (!email || !password) {
 showNotification('Please enter both email and password.', 'error');
 return;
 }

 const account = readStoredAccount();
 if (!account) {
 showNotification('❌ No account found. Please register first.', 'error');
 return;
 }

 if (account.email !== email) {
 showNotification('❌ Invalid email or password. Please try again.', 'error');
 return;
 }

 // Verify the password against its stored hash
 try {
 let verified = false;

 if (account.password) {
 // Upgrade legacy plain-text records on their next successful login
 verified = account.password === password;
 if (verified) {
 const credential = await createPasswordRecord(password);
 delete account.password;
 account.salt = credential.salt;
 account.iterations = credential.iterations;
 account.passwordHash = credential.passwordHash;
 saveStoredAccount(account);
 }
 } else {
 verified = await passwordMatches(password, account);
 }

 if (!verified) {
 showNotification('❌ Invalid email or password. Please try again.', 'error');
 return;
 }

 startSession(account);
 displayUserWelcome();
 updateLoginButton();
 closeLoginModal();

 // Update weather info for the logged-in user's state
 updateWeatherInfo();

 showNotification(`🌾 Welcome back, ${account.name}! Ready to manage your ${account.acres} acres farm?`, 'success');
 } catch (error) {
 console.error('Login failed:', error);
 showNotification('Login failed. Please try again.', 'error');
 }
}

// Display user welcome message
function displayUserWelcome() {
    if (currentUser) {
        const userWelcome = document.getElementById('userWelcome');
        const userName = document.getElementById('userName');
        const userAcres = document.getElementById('userAcres');
        const userLocation = document.getElementById('userLocation');
        
        if (userName) userName.textContent = currentUser.name;
        if (userAcres) userAcres.textContent = currentUser.acres;
        if (userLocation) userLocation.textContent = `${currentUser.district}, ${currentUser.state}`;
        
        if (userWelcome) {
            userWelcome.style.display = 'block';
            userWelcome.classList.add('fade-in');
        }
        
        // Update weather info based on user's state
        updateWeatherInfo();
    }
}

// Update login button text
function updateLoginButton() {
    const loginBtn = document.getElementById('loginBtn');
    if (loginBtn) {
        if (currentUser) {
            loginBtn.innerHTML = '<i class="fas fa-user"></i><span>LOGOUT</span>';
        } else {
            loginBtn.innerHTML = '<i class="fas fa-user"></i><span>LOGIN</span>';
        }
    }
}

// Logout user
// Logout user
function logout() {
 currentUser = null;
 localStorage.removeItem(SESSION_KEY);

 const userWelcome = document.getElementById('userWelcome');
 if (userWelcome) {
 userWelcome.style.display = 'none';
 }

 updateLoginButton();
 updateWeatherInfo(); // Re-detect local weather after logout
 showNotification('Logged out successfully.', 'success');
}

// Reset form
function resetForm() {
    const authForm = document.getElementById('authForm');
    if (authForm) {
        authForm.reset();
    }
    
    isRegistering = false;
    const modalTitle = document.getElementById('modalTitle');
    const submitBtn = document.getElementById('submitBtn');
    const toggleBtn = document.getElementById('toggleBtn');
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    
    if (modalTitle) modalTitle.textContent = 'Login';
    if (submitBtn) submitBtn.textContent = 'Login';
    if (toggleBtn) toggleBtn.textContent = "Don't have an account? Register";
    if (loginForm) loginForm.style.display = 'block';
    if (registerForm) registerForm.style.display = 'none';
}

// Check for stored user data
// Restore a saved session on page load
function checkStoredUser() {
 let session = null;
 try {
 session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
 } catch (error) {
 console.error('Error parsing stored session:', error);
 localStorage.removeItem(SESSION_KEY);
 return;
 }

 if (!session?.email) return;

 const account = readStoredAccount();
 if (!account || account.email !== session.email) {
 localStorage.removeItem(SESSION_KEY);
 return;
 }

 startSession(account);
 displayUserWelcome();
 updateLoginButton();
}

// Live weather from Open-Meteo, refreshed automatically
let weatherRequestId = 0;
let weatherRefreshTimer = null;
let weatherLastUpdate = null;
let weatherLastLocation = null;
let weatherLastData = null;
let weatherLastUtcOffset = null;

const WEATHER_REFRESH_MS = 5 * 60 * 1000;
const WEATHER_RETRY_MS = 60 * 1000;

function setWeatherStatus(state, text) {
    const weatherStatus = document.getElementById('weatherStatus');
    const statusText = document.getElementById('weatherStatusText');
    if (weatherStatus) weatherStatus.dataset.state = state;
    if (statusText) statusText.textContent = text;
}

function setWeatherLoading(isLoading) {
    const refreshBtn = document.getElementById('weatherRefresh');
    if (!refreshBtn) return;
    refreshBtn.classList.toggle('loading', isLoading);
    refreshBtn.disabled = isLoading;
}

function formatWeatherTime(timestamp, utcOffsetSeconds = null) {
    const options = { hour: '2-digit', minute: '2-digit' };
    if (Number.isFinite(utcOffsetSeconds)) {
        const locationTime = new Date(timestamp + (utcOffsetSeconds * 1000));
        return locationTime.toLocaleTimeString([], { ...options, timeZone: 'UTC' });
    }
    return new Date(timestamp).toLocaleTimeString([], options);
}

function renderWeather(weatherData, statusText, state = 'live') {
    const windSpeed = document.getElementById('windSpeed');
    const humidity = document.getElementById('humidity');
    const rainChance = document.getElementById('rainChance');

    if (windSpeed) windSpeed.textContent = `Wind: ${weatherData.wind}`;
    if (humidity) humidity.textContent = `Humidity: ${weatherData.humidity}`;
    if (rainChance) rainChance.textContent = `Rain: ${weatherData.rain}`;

    setWeatherStatus(state, statusText);
}

function scheduleWeatherRefresh(delay) {
    clearTimeout(weatherRefreshTimer);
    weatherRefreshTimer = setTimeout(refreshWeather, delay);
}

async function fetchJsonWithTimeout(url, timeoutMs = 6000) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error(`Request failed: ${response.status}`);
        return await response.json();
    } finally {
        clearTimeout(timeout);
    }
}

function getBrowserCoordinates() {
    if (!navigator.geolocation) return Promise.resolve(null);

    return new Promise(resolve => {
        let settled = false;
        let fallbackTimer = null;
        const finish = value => {
            if (settled) return;
            settled = true;
            clearTimeout(fallbackTimer);
            resolve(value);
        };
        fallbackTimer = setTimeout(() => finish(null), 9000);

        try {
            navigator.geolocation.getCurrentPosition(
                position => finish({
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude
                }),
                () => finish(null),
                { enableHighAccuracy: false, timeout: 8000, maximumAge: 60 * 1000 }
            );
        } catch (error) {
            finish(null);
        }
    });
}

async function getPlaceLabel(latitude, longitude) {
    try {
        const params = new URLSearchParams({
            latitude: String(latitude),
            longitude: String(longitude),
            localityLanguage: 'en'
        });
        const data = await fetchJsonWithTimeout(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?${params}`,
            5000
        );
        return String(data.city || data.locality || data.principalSubdivision || '').trim();
    } catch (error) {
        return '';
    }
}

function isInIndia(latitude, longitude) {
    return latitude >= 6 && latitude <= 38 && longitude >= 68 && longitude <= 98;
}

async function getIpLocation() {
    const providers = [
        {
            url: 'https://ipwho.is/',
            read: data => data?.success ? data : null
        },
        {
            url: 'https://get.geojs.io/v1/ip/geo.json',
            read: data => data
        }
    ];

    for (const provider of providers) {
        try {
            const data = provider.read(await fetchJsonWithTimeout(provider.url, 5000));
            const latitude = Number(data?.latitude);
            const longitude = Number(data?.longitude);
            if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) continue;
            // Weather must match the India-focused farm desk; ignore out-of-country IPs.
            if (String(data.country_code || '').toUpperCase() !== 'IN') continue;

            return {
                latitude,
                longitude,
                label: String(data.city || data.region || 'Your area').trim(),
                source: 'ip'
            };
        } catch (error) {
            // Try the next provider; a single blocked request should not break the weather.
        }
    }

    console.warn('Unable to detect a network location in India.');
    return null;
}

async function detectVisitorLocation() {
    const coordinates = await getBrowserCoordinates();
    if (coordinates && isInIndia(coordinates.latitude, coordinates.longitude)) {
        const label = await getPlaceLabel(coordinates.latitude, coordinates.longitude);
        return {
            ...coordinates,
            label: label || 'Your area',
            source: 'gps'
        };
    }

    const accountLocation = currentUser?.state ? stateWeatherData[currentUser.state] : null;
    if (accountLocation) {
        return { ...accountLocation, source: 'account' };
    }

    const ipLocation = await getIpLocation();
    if (ipLocation) return ipLocation;

    return { ...stateWeatherData.Telangana, source: 'default' };
}

async function loadLiveWeather(location, requestId) {
    if (requestId !== weatherRequestId) return;

    const isNewLocation = !weatherLastLocation ||
        Math.abs(weatherLastLocation.latitude - location.latitude) > 0.01 ||
        Math.abs(weatherLastLocation.longitude - location.longitude) > 0.01;

    if (isNewLocation) {
        weatherLastData = null;
        weatherLastUpdate = null;
        weatherLastUtcOffset = null;
    }
    weatherLastLocation = location;

    const params = new URLSearchParams({
        latitude: String(location.latitude),
        longitude: String(location.longitude),
        current: 'wind_speed_10m,relative_humidity_2m,precipitation',
        hourly: 'precipitation_probability',
        forecast_days: '1',
        timezone: 'auto'
    });

    setWeatherLoading(true);
    setWeatherStatus('loading', `Updating ${location.label} weather...`);

    try {
        const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
        if (!response.ok) throw new Error(`Weather request failed: ${response.status}`);

        const data = await response.json();
        const current = data.current;
        const hourly = data.hourly;
        let currentHourIndex = -1;

        if (hourly?.time && current?.time) {
            for (let i = 0; i < hourly.time.length; i++) {
                if (hourly.time[i] <= current.time) currentHourIndex = i;
                else break;
            }
        }
        if (currentHourIndex < 0) currentHourIndex = 0;

        const rainProbability = hourly?.precipitation_probability?.[currentHourIndex] ?? null;

        if (!current || typeof current.wind_speed_10m !== 'number' || typeof current.relative_humidity_2m !== 'number' || requestId !== weatherRequestId) {
            throw new Error('Weather response was incomplete');
        }

        const weatherData = {
            wind: `${Math.round(current.wind_speed_10m)} km/h`,
            humidity: `${Math.round(current.relative_humidity_2m)}%`,
            rain: typeof rainProbability === 'number' ? `${Math.round(rainProbability)}%` : '—'
        };

        weatherLastUpdate = Date.now();
        weatherLastUtcOffset = Number.isFinite(data.utc_offset_seconds) ? data.utc_offset_seconds : null;
        weatherLastData = weatherData;
        window.dispatchEvent(new CustomEvent('damgo:weather-location', {
            detail: { latitude: location.latitude, longitude: location.longitude, label: location.label }
        }));

        renderWeather(weatherData, `Live · ${location.label} · ${formatWeatherTime(weatherLastUpdate, weatherLastUtcOffset)}`, 'live');
        setWeatherLoading(false);
        scheduleWeatherRefresh(WEATHER_REFRESH_MS);
    } catch (error) {
        if (requestId !== weatherRequestId) return;
        setWeatherLoading(false);

        if (weatherLastData && weatherLastUpdate) {
            renderWeather(weatherLastData, `Reconnecting · ${location.label} · last update ${formatWeatherTime(weatherLastUpdate, weatherLastUtcOffset)}`, 'offline');
        } else {
            renderWeather({ wind: '—', humidity: '—', rain: '—' }, `Live weather unavailable for ${location.label} · retrying`, 'offline');
        }

        console.warn('Unable to load live weather:', error);
        scheduleWeatherRefresh(WEATHER_RETRY_MS);
    }
}

async function updateWeatherInfo() {
    const requestId = ++weatherRequestId;
    setWeatherStatus('loading', 'Finding local weather...');
    setWeatherLoading(true);

    const location = await detectVisitorLocation();
    if (requestId !== weatherRequestId) return;

    if (!location) {
        weatherLastLocation = null;
        weatherLastData = null;
        weatherLastUpdate = null;
        weatherLastUtcOffset = null;
        setWeatherLoading(false);
        renderWeather({ wind: '—', humidity: '—', rain: '—' }, 'Local weather unavailable · allow location access', 'offline');
        scheduleWeatherRefresh(WEATHER_RETRY_MS);
        return;
    }

    await loadLiveWeather(location, requestId);
}

// Re-fetch for the last known location so the feed stays current
function refreshWeather() {
    if (weatherLastLocation) {
        loadLiveWeather(weatherLastLocation, ++weatherRequestId);
    } else {
        updateWeatherInfo();
    }
}

// Catch up when the tab becomes visible after being in the background
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' &&
        weatherLastUpdate &&
        Date.now() - weatherLastUpdate > WEATHER_REFRESH_MS) {
        refreshWeather();
    }
});

function setupWeatherControls() {
    const refreshBtn = document.getElementById('weatherRefresh');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', updateWeatherInfo);
    }
}

// Update navigation active state
function updateNavActiveState(activeSection) {
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        const target = (link.getAttribute('href') || '').replace('#', '');
        link.classList.toggle('active', target === activeSection);
    });
}

// Mobile menu toggle
function toggleMobileMenu() {
    const navMenu = document.getElementById('navMenu');
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    
    if (navMenu) navMenu.classList.toggle('active');
    if (mobileMenuBtn) mobileMenuBtn.classList.toggle('active');
}

// Close mobile menu
function closeMobileMenu() {
    const navMenu = document.getElementById('navMenu');
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    
    if (navMenu) navMenu.classList.remove('active');
    if (mobileMenuBtn) mobileMenuBtn.classList.remove('active');
}

// Contact + supplier requests are delivered through WhatsApp until a backend is connected.
const CONTACT_WHATSAPP = '918500097080';

function openWhatsAppMessage(lines) {
    const text = lines
        .filter(function (line) { return line !== null && line !== undefined && line !== ''; })
        .join('\n');
    const link = document.createElement('a');
    link.href = 'https://wa.me/' + CONTACT_WHATSAPP + '?text=' + encodeURIComponent(text);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
}

// Setup Contact form functionality
function setupContactForm() {
    const contactForm = document.getElementById('contactForm');
    
    if (!contactForm) return;
    
    contactForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const formData = {
            name: document.getElementById('contactName')?.value.trim() || '',
            email: document.getElementById('contactEmail')?.value.trim() || '',
            phone: document.getElementById('contactPhone')?.value.trim() || '',
            subject: document.getElementById('contactSubject')?.value.trim() || '',
            message: document.getElementById('contactMessage')?.value.trim() || ''
        };
        
        if (!formData.name || !formData.email || !formData.subject || !formData.message) {
            showNotification('Please fill in name, email, subject and message.', 'error');
            return;
        }

        // Record the enquiry first so it is not lost when WhatsApp never opens.
        saveEnquiry({ type: 'contact', name: formData.name, email: formData.email, phone: formData.phone, subject: formData.subject, message: formData.message });

        openWhatsAppMessage([
            'Hello DAMGO, I have a message from the website.',
            '',
            'Name: ' + formData.name,
            'Email: ' + formData.email,
            formData.phone ? 'Phone: ' + formData.phone : null,
            'Subject: ' + formData.subject,
            '',
            'Message:',
            formData.message
        ]);

        contactForm.reset();
        showNotification('WhatsApp opened. Tap send to deliver your message.', 'success');
    });
}

// Enquiries are posted to the site server when one is running. The server marks
// its HTML with a header; the static Beacon site does not, so it never posts to
// an endpoint that is not there. WhatsApp remains the hand-off either way.
const ENQUIRY_ENDPOINT = '/api/enquiries';
let enquiryBackendCheck = null;

function hasEnquiryBackend() {
    if (!enquiryBackendCheck) {
        enquiryBackendCheck = fetch(window.location.href, { method: 'HEAD', cache: 'no-store' })
            .then(function (response) { return response.headers.get('X-DAMGO-Forms') === 'enabled'; })
            .catch(function () { return false; });
    }
    return enquiryBackendCheck;
}

async function saveEnquiry(payload) {
    if (!(await hasEnquiryBackend())) return;

    const body = JSON.stringify({
        type: payload.type,
        name: payload.name || '',
        email: payload.email || '',
        phone: payload.phone || '',
        subject: payload.subject || '',
        details: payload.details || '',
        message: payload.message || '',
        source: window.location.href
    });

    try {
        if (navigator.sendBeacon) {
            const blob = new Blob([body], { type: 'application/json' });
            if (navigator.sendBeacon(ENQUIRY_ENDPOINT, blob)) return;
        }
        fetch(ENQUIRY_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: body,
            keepalive: true
        }).catch(function () {});
    } catch (error) {
        // The WhatsApp hand-off still carries the details if the post fails.
    }
}

// Initialize CropScan AI functionality
function initializeCropDoctor() {
    if (cropDoctorInitialized) return;
    cropDoctorInitialized = true;

    const uploadArea = document.getElementById('uploadArea');
    const cropImage = document.getElementById('cropImage');
    const analyzeBtn = document.getElementById('analyzeBtn');
    const removeImageBtn = document.getElementById('removeImage');

    if (uploadArea) {
        uploadArea.addEventListener('click', function () {
            if (cropImage) cropImage.click();
        });

        uploadArea.addEventListener('keydown', function (event) {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                if (cropImage) cropImage.click();
            }
        });

        ['dragenter', 'dragover'].forEach(function (eventName) {
            uploadArea.addEventListener(eventName, function (event) {
                event.preventDefault();
                uploadArea.classList.add('dragover');
            });
        });

        ['dragleave', 'dragend'].forEach(function (eventName) {
            uploadArea.addEventListener(eventName, function (event) {
                event.preventDefault();
                uploadArea.classList.remove('dragover');
            });
        });

        uploadArea.addEventListener('drop', function (event) {
            event.preventDefault();
            uploadArea.classList.remove('dragover');
            const files = event.dataTransfer ? event.dataTransfer.files : null;
            if (files && files.length > 0) {
                handleImageFile(files[0]);
            }
        });
    }

    if (cropImage) {
        cropImage.addEventListener('change', handleImageUpload);
    }

    if (analyzeBtn) {
        analyzeBtn.addEventListener('click', analyzeCropImage);
    }

    if (removeImageBtn) {
        removeImageBtn.addEventListener('click', function (event) {
            event.stopPropagation();
            removeImage();
        });
    }

    // Start loading the on-device image model as soon as the section is opened,
    // so the first analysis does not sit waiting for the download.
    const doctorSection = document.getElementById('crop-doctor-section');
    if (doctorSection && 'IntersectionObserver' in window) {
        const observer = new IntersectionObserver(function (entries) {
            if (entries.some(function (entry) { return entry.isIntersecting; })) {
                observer.disconnect();
                loadCropImageModel().catch(function () {});
            }
        }, { threshold: 0.2 });
        observer.observe(doctorSection);
    }
}

// Load a script only once; resolves immediately when it is already present.
function loadScriptOnce(src) {
    return new Promise(function (resolve, reject) {
        const existing = document.querySelector('script[src="' + src + '"]');
        if (existing) {
            if (existing.dataset.loaded === 'true') {
                resolve();
                return;
            }
            existing.addEventListener('load', function () { resolve(); });
            existing.addEventListener('error', function () { reject(new Error('Failed to load ' + src)); });
            return;
        }

        const script = document.createElement('script');
        script.src = src;
        script.async = true;
        script.onload = function () {
            script.dataset.loaded = 'true';
            resolve();
        };
        script.onerror = function () {
            reject(new Error('Failed to load ' + src));
        };
        document.head.appendChild(script);
    });
}

const TFJS_CDN = 'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.20.0/dist/tf.min.js';
const MOBILENET_CDN = 'https://cdn.jsdelivr.net/npm/@tensorflow-models/mobilenet@2.1.1/dist/mobilenet.min.js';

let cropImageModelPromise = null;
let cropAnalysisToken = 0;

function loadCropImageModel() {
    if (cropImageModelPromise) return cropImageModelPromise;

    cropImageModelPromise = (async function () {
        if (!window.tf) await loadScriptOnce(TFJS_CDN);
        if (!window.mobilenet) await loadScriptOnce(MOBILENET_CDN);
        if (!window.mobilenet) throw new Error('Image model unavailable');
        return window.mobilenet.load({ version: 2, alpha: 0.5 });
    })().catch(function (error) {
        cropImageModelPromise = null;
        throw error;
    });

    return cropImageModelPromise;
}

function setUploadStatus(type, message) {
    const status = document.getElementById('uploadStatus');
    if (!status) return;
    status.className = 'upload-status' + (type ? ' ' + type : '');
    status.textContent = message;
}

function setCropAnalyzeButton(analyzeBtn, label, busy) {
    if (!analyzeBtn) return;
    analyzeBtn.disabled = busy;
    if (busy) {
        analyzeBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> ' + (label || 'Analyzing...');
    } else {
        analyzeBtn.innerHTML = '<i class="fas fa-search"></i> Analyze Image';
    }
}

function resetCropAnalyzeButton(analyzeBtn) {
    if (!analyzeBtn) return;
    analyzeBtn.disabled = !uploadedImage;
    analyzeBtn.innerHTML = '<i class="fas fa-search"></i> Analyze Image';
}

function hideCropResults() {
    const resultsSection = document.getElementById('resultsSection');
    if (resultsSection) resultsSection.style.display = 'none';
}

// Handle image upload
function handleImageUpload(event) {
    const file = event.target.files[0];
    if (file) {
        handleImageFile(file);
    }
}

// Handle image file processing
function handleImageFile(file) {
    // Validate file type
    if (!file.type || !file.type.startsWith('image/')) {
        showNotification('Please select a valid image file.', 'error');
        return;
    }

    // Validate file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
        showNotification('Image size should be less than 5MB.', 'error');
        return;
    }

    const reader = new FileReader();
    reader.onload = function (event) {
        displayImagePreview(event.target.result);
        uploadedImage = file;
        cropAnalysisToken += 1;
        hideCropResults();
        setUploadStatus('', '');
        resetCropAnalyzeButton(document.getElementById('analyzeBtn'));
    };
    reader.onerror = function () {
        showNotification('That image could not be read. Please try another file.', 'error');
    };
    reader.readAsDataURL(file);
}

// Display image preview
function displayImagePreview(imageSrc) {
    const uploadPlaceholder = document.getElementById('uploadPlaceholder');
    const imagePreview = document.getElementById('imagePreview');
    const previewImg = document.getElementById('previewImg');

    if (uploadPlaceholder) uploadPlaceholder.style.display = 'none';
    if (imagePreview) imagePreview.style.display = 'block';
    if (previewImg) previewImg.src = imageSrc;
}

// Remove uploaded image
function removeImage() {
    const uploadPlaceholder = document.getElementById('uploadPlaceholder');
    const imagePreview = document.getElementById('imagePreview');
    const cropImage = document.getElementById('cropImage');
    const analyzeBtn = document.getElementById('analyzeBtn');

    if (uploadPlaceholder) uploadPlaceholder.style.display = 'block';
    if (imagePreview) imagePreview.style.display = 'none';
    if (cropImage) cropImage.value = '';

    uploadedImage = null;
    cropAnalysisToken += 1;
    hideCropResults();
    setUploadStatus('', '');
    resetCropAnalyzeButton(analyzeBtn);
}

// Sample the uploaded photo so the screening can respond to its colours and texture.
function getCropImageFeatures(image) {
    const size = 192;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(image, 0, 0, size, size);
    const pixels = context.getImageData(0, 0, size, size).data;
    const total = size * size;
    const luminance = new Float32Array(total);
    let green = 0;
    let white = 0;
    let yellow = 0;
    let brown = 0;
    let dark = 0;

    for (let i = 0, p = 0; i < pixels.length; i += 4, p++) {
        const r = pixels[i];
        const g = pixels[i + 1];
        const b = pixels[i + 2];
        luminance[p] = 0.299 * r + 0.587 * g + 0.114 * b;

        if (g > 50 && g > r * 1.08 && g > b * 1.05 && (g - Math.min(r, b)) > 15) green += 1;
        if (r > 160 && g > 160 && b > 160 && (Math.max(r, g, b) - Math.min(r, g, b)) < 35) white += 1;
        if (r > 140 && g > 130 && b < 110 && r > b * 1.35) yellow += 1;
        if (r > 60 && r < 190 && g < 130 && b < 100 && r > g * 1.12) brown += 1;
        if (luminance[p] < 60) dark += 1;
    }

    // Average brightness change between neighbours: high on real foliage,
    // almost zero on a flat colour block or a graphic.
    let gradientSum = 0;
    let gradientCount = 0;
    for (let y = 0; y < size - 1; y++) {
        for (let x = 0; x < size - 1; x++) {
            const index = y * size + x;
            gradientSum += Math.abs(luminance[index + 1] - luminance[index]) +
                Math.abs(luminance[index + size] - luminance[index]);
            gradientCount += 1;
        }
    }

    // Average spread of tones inside small blocks, another real-photo signal.
    const tiles = 8;
    const tileSize = size / tiles;
    let deviationSum = 0;
    for (let tileY = 0; tileY < tiles; tileY++) {
        for (let tileX = 0; tileX < tiles; tileX++) {
            let sum = 0;
            let sumSquares = 0;
            let count = 0;
            for (let y = tileY * tileSize; y < (tileY + 1) * tileSize; y++) {
                for (let x = tileX * tileSize; x < (tileX + 1) * tileSize; x++) {
                    const value = luminance[y * size + x];
                    sum += value;
                    sumSquares += value * value;
                    count += 1;
                }
            }
            const mean = sum / count;
            deviationSum += Math.sqrt(Math.max(0, sumSquares / count - mean * mean));
        }
    }

    return {
        green: green / total,
        white: white / total,
        yellow: yellow / total,
        brown: brown / total,
        dark: dark / total,
        detail: gradientSum / gradientCount / 255,
        texture: deviationSum / (tiles * tiles) / 255
    };
}

const PLANT_LABEL_WORDS = [
    'plant', 'leaf', 'flower', 'tree', 'grass', 'herb', 'fern', 'moss', 'vine',
    'seedling', 'sprout', 'crop', 'farm', 'garden',
    'daisy', 'sunflower', 'tulip', 'orchid', 'lily', 'violet', 'marigold', 'poppy',
    'dandelion', 'jasmine', 'lotus', 'rose',
    'cabbage', 'broccoli', 'cauliflower', 'cucumber', 'zucchini', 'squash',
    'pepper', 'pumpkin', 'gourd', 'melon', 'artichoke', 'cardoon',
    'corn', 'maize', 'wheat', 'barley', 'oat', 'rye', 'rice', 'sugarcane',
    'hay', 'rapeseed', 'canola', 'soybean', 'bean', 'pea', 'lentil',
    'tomato', 'potato', 'eggplant', 'carrot', 'radish', 'beet', 'turnip',
    'apple', 'banana', 'orange', 'lemon', 'lime', 'strawberry', 'pineapple',
    'grape', 'mango', 'peach', 'pear', 'plum', 'cherry', 'fig', 'pomegranate',
    'coconut', 'avocado', 'acorn', 'buckeye',
    'mushroom', 'fungus', 'agaric', 'bolete', 'stinkhorn', 'earthstar',
    'gyromitra', 'hen of the woods', 'coral fungus', 'flowerpot', 'greenhouse',
    'tractor', 'harvester', 'reaper', 'plow', 'plough', 'thresher', 'cultivator'
];

function isPlantLabel(label) {
    const normalized = ' ' + label.toLowerCase().replace(/[^a-z0-9]+/g, ' ') + ' ';
    return PLANT_LABEL_WORDS.some(function (word) {
        return normalized.indexOf(' ' + word + ' ') !== -1;
    });
}

function scorePlantPredictions(predictions) {
    let score = 0;
    predictions.forEach(function (prediction) {
        if (isPlantLabel(prediction.className)) {
            score += prediction.probability;
        }
    });
    return score;
}

const healthyCropInfo = {
    name: 'No Disease Detected',
    healthy: true,
    description: 'The visual screening found healthy-looking foliage without strong signs of disease. Keep monitoring the crop, especially after rain or humid spells, so any early symptoms are caught quickly.',
    treatments: [
        'No chemical treatment is needed at this stage',
        'Keep scouting the crop two or three times a week',
        'Water at the base of the plant to keep leaves dry',
        'Remove weeds and debris that can shelter pests'
    ],
    prevention: [
        'Maintain good spacing for airflow between plants',
        'Avoid overhead irrigation late in the day',
        'Rotate crops seasonally to break disease cycles',
        'Keep plants well fed with balanced nutrients',
        'Photograph and track any new spots for early detection'
    ]
};

const fieldCropInfo = {
    name: 'Field View Detected',
    icon: 'fas fa-seedling',
    description: 'This photo shows a wider crop or field view. That is useful for scouting, but it is too far away for leaf-level disease screening. Upload a close-up of an affected leaf to check for spots, mildew or blight.',
    treatments: [
        'Photograph affected leaves up close for screening',
        'Scout plants across several rows, not just the edges',
        'Note where yellowing or spots appear so you can track spread'
    ],
    prevention: [
        'Walk the field weekly and check the undersides of leaves',
        'Keep a log of symptoms and the weather when they appear',
        'Ask a local agronomist to confirm any suspected outbreak'
    ]
};

// Describe what the screening actually observed in the photo.
function describeCropSignals(features, info) {
    if (info === fieldCropInfo) {
        return 'Wide field view: individual leaves are too small to screen.';
    }

    const observations = [];
    if (features.yellow >= 0.03) observations.push(Math.round(features.yellow * 100) + '% yellowing');
    if (features.brown >= 0.03) observations.push(Math.round(features.brown * 100) + '% brown or dark spots');
    if (features.white >= 0.03) observations.push(Math.round(features.white * 100) + '% pale or powdery patches');

    if (!observations.length) {
        return 'No strong yellowing, dark spots or powdery patches were visible.';
    }

    return 'Visible in the photo: ' + observations.join(' \u00b7 ') + '.';
}

// Rank the strongest visual signal in the photo and map it to a result.
function screenCropHealth(features) {
    if (features.green < 0.15 && (features.yellow + features.brown) >= 0.25) {
        return { info: fieldCropInfo, confidence: 0 };
    }

    const clamp = function (value, min, max) {
        return Math.max(min, Math.min(max, value));
    };
    const confidenceFor = function (signal) {
        return Math.round(clamp(62 + signal * 130, 62, 88));
    };

    if (features.white >= 0.08 && features.white >= features.brown * 1.5) {
        return { info: diseaseDatabase.powdery_mildew, confidence: confidenceFor(features.white) };
    }

    if (features.brown >= 0.10 && features.dark >= 0.10) {
        return { info: diseaseDatabase.blight, confidence: confidenceFor(features.brown) };
    }

    if (features.yellow >= 0.09) {
        return { info: diseaseDatabase.leaf_spot, confidence: confidenceFor(features.yellow) };
    }

    if (features.brown >= 0.08) {
        return { info: diseaseDatabase.leaf_spot, confidence: confidenceFor(features.brown) };
    }

    return { info: healthyCropInfo, confidence: Math.round(clamp(70 + features.green * 18, 70, 86)) };
}

// Analyze crop image
async function analyzeCropImage() {
    if (!uploadedImage) {
        showNotification('Please upload an image first.', 'error');
        return;
    }

    const previewImg = document.getElementById('previewImg');
    const analyzeBtn = document.getElementById('analyzeBtn');
    if (!previewImg || !previewImg.complete || !previewImg.naturalWidth) {
        showNotification('The image is still loading. Please try again.', 'error');
        return;
    }

    const token = ++cropAnalysisToken;
    hideCropResults();
    setUploadStatus('info', 'Checking whether the photo shows a crop or plant...');
    setCropAnalyzeButton(analyzeBtn, 'Analyzing...', true);

    let features;
    try {
        features = getCropImageFeatures(previewImg);
    } catch (error) {
        setCropAnalyzeButton(analyzeBtn, null, false);
        setUploadStatus('error', 'That image could not be read. Please upload a JPG or PNG photo.');
        return;
    }

    let model = null;
    try {
        model = await Promise.race([
            loadCropImageModel(),
            new Promise(function (resolve, reject) {
                setTimeout(function () {
                    reject(new Error('Image model timed out'));
                }, 60000);
            })
        ]);
    } catch (error) {
        model = null;
    }

    if (token !== cropAnalysisToken) return;

    let plantScore = 0;
    if (model) {
        setCropAnalyzeButton(analyzeBtn, 'Checking image...', true);
        try {
            const predictions = await model.classify(previewImg, 8);
            plantScore = scorePlantPredictions(predictions);
        } catch (error) {
            model = null;
            plantScore = 0;
        }
    }

    if (token !== cropAnalysisToken) return;

    const vegetation = features.green + features.yellow;
    const hasPhotoDetail = features.detail >= 0.015 && features.texture >= 0.02;
    const looksLikeCrop = hasPhotoDetail && (plantScore >= 0.02 || vegetation >= 0.25);

    if (!hasPhotoDetail) {
        setCropAnalyzeButton(analyzeBtn, null, false);
        setUploadStatus('error', 'This looks like a plain colour, graphic or very blurry image, not a real crop photo. Please upload a clear close-up of a crop leaf or plant.');
        showNotification('No crop detail found in this image.', 'error');
        return;
    }

    if (!looksLikeCrop) {
        setCropAnalyzeButton(analyzeBtn, null, false);
        setUploadStatus('error', 'This does not look like a crop or plant photo. Please upload a clear close-up of a crop leaf or plant.');
        showNotification('No crop or plant detected in this image.', 'error');
        return;
    }

    setCropAnalyzeButton(analyzeBtn, 'Screening...', true);
    await new Promise(function (resolve) {
        setTimeout(resolve, 600);
    });

    if (token !== cropAnalysisToken) return;

    const screening = screenCropHealth(features);
    displayResults(screening.info, 'Visual screening only — confirm with an agronomist', describeCropSignals(features, screening.info));
    setCropAnalyzeButton(analyzeBtn, null, false);

    if (model) {
        setUploadStatus('success', 'Crop detected. Review the visual screening below.');
    } else {
        setUploadStatus('info', 'Basic crop check used. Review the visual screening below.');
    }
    showNotification('Crop screening complete.', 'success');
}

// Display analysis results
function displayResults(diseaseInfo, confidenceLabel, signals) {
    const resultsSection = document.getElementById('resultsSection');
    const diseaseName = document.getElementById('diseaseName');
    const confidence = document.getElementById('confidence');
    const diseaseDescription = document.getElementById('diseaseDescription');
    const treatmentList = document.getElementById('treatmentList');
    const preventionList = document.getElementById('preventionList');
    const icon = document.querySelector('#resultsSection .disease-icon i');
    const signalsNote = document.getElementById('screeningSignals');

    // Show results section
    if (resultsSection) {
        resultsSection.style.display = 'block';
        resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    if (icon) {
        icon.className = diseaseInfo.icon || (diseaseInfo.healthy ? 'fas fa-check-circle' : 'fas fa-bug');
    }

    // Update disease information
    if (diseaseName) diseaseName.textContent = diseaseInfo.name;
    if (confidence) {
        confidence.textContent = confidenceLabel || '';
        confidence.style.display = confidenceLabel ? '' : 'none';
    }
    if (diseaseDescription) diseaseDescription.innerHTML = '<p>' + diseaseInfo.description + '</p>';

    if (signalsNote) {
        signalsNote.textContent = signals || '';
        signalsNote.style.display = signals ? '' : 'none';
    }

    // Update treatment recommendations
    if (treatmentList) {
        treatmentList.innerHTML = '';
        diseaseInfo.treatments.forEach(function (treatment) {
            const li = document.createElement('li');
            li.textContent = treatment;
            treatmentList.appendChild(li);
        });
    }

    // Update prevention tips
    if (preventionList) {
        preventionList.innerHTML = '';
        diseaseInfo.prevention.forEach(function (tip) {
            const li = document.createElement('li');
            li.textContent = tip;
            preventionList.appendChild(li);
        });
    }
}

// Initialize CropWise functionality
function initializeCropAdvisory() {
 if (cropAdvisoryInitialized) return;
 cropAdvisoryInitialized = true;

 const advisoryForm = document.getElementById('advisoryForm');

 // Form submission handler
 if (advisoryForm) {
 advisoryForm.addEventListener('submit', handleAdvisoryFormSubmission);
 }

 // Live budget feedback while the farmer fills the form
 ['farmSize', 'budget', 'soilType', 'season', 'waterSource'].forEach(function (id) {
 const field = document.getElementById(id);
 if (!field) return;
 field.addEventListener('change', updateBudgetHint);
 if (id === 'farmSize') field.addEventListener('input', updateBudgetHint);
 });

 const useSize = document.getElementById('shortfallUseSize');
 if (useSize) {
 useSize.addEventListener('click', function () {
 const acres = Number(this.dataset.size);
 const input = document.getElementById('farmSize');
 if (!acres || !input) return;
 input.value = String(acres);
 updateBudgetHint();
 if (advisoryForm) advisoryForm.requestSubmit();
 });
 }

 updateBudgetHint();
}

function getSuitableCrops(formData) {
 const region = inferRegion(formData.location);
 return Object.keys(cropDatabase)
 .filter(function (key) { return scoreCropForFarm(cropDatabase[key], formData, region) >= 0; })
 .map(function (key) { return cropDatabase[key]; });
}

// Show, before submission, whether the budget can cover the entered area.
function updateBudgetHint() {
 const hint = document.getElementById('budgetHint');
 if (!hint) return;

 const size = Number(document.getElementById('farmSize')?.value);
 const budgetKey = document.getElementById('budget')?.value;
 if (!Number.isFinite(size) || size <= 0 || !budgetKey) {
 hint.textContent = '';
 hint.className = 'budget-hint';
 return;
 }

 const budget = BUDGET_RANGES[budgetKey];
 const formData = {
 location: document.getElementById('farmLocation')?.value || '',
 soilType: document.getElementById('soilType')?.value || '',
 farmSize: String(size),
 season: document.getElementById('season')?.value || '',
 waterSource: document.getElementById('waterSource')?.value || '',
 budget: budgetKey
 };

 let crops = getSuitableCrops(formData);
 if (!crops.length) crops = Object.keys(cropDatabase).map(function (key) { return cropDatabase[key]; });

 const cheapest = crops.reduce(function (best, crop) {
 return crop.costPerAcre < best.costPerAcre ? crop : best;
 }, crops[0]);
 const required = cheapest.costPerAcre * size;

 if (budget.max !== null && required > budget.max) {
 hint.className = 'budget-hint budget-hint-warning';
 hint.textContent = '₹' + formatINR(budget.max) + ' for ' + size + ' acres is only about ₹' +
 formatINR(budget.max / size) + ' per acre. ' + cheapest.name + ' alone needs about ₹' +
 formatINR(required) + ' for this area.';
 } else if (budget.max === null && required > budget.min) {
 hint.className = 'budget-hint budget-hint-warning';
 hint.textContent = 'Estimated cost for ' + cheapest.name + ' is about ₹' + formatINR(required) +
 ' for ' + size + ' acres — above the ₹2,00,000 starting point of your selected range.';
 } else {
 hint.className = 'budget-hint';
 hint.textContent = 'Estimated cost for ' + cheapest.name + ': about ₹' + formatINR(required) +
 ' for ' + size + ' acres (₹' + formatINR(cheapest.costPerAcre) + '/acre).';
 }
}

// Handle advisory form submission
function handleAdvisoryFormSubmission(event) {
    event.preventDefault();
    
    // Get form data
    const formData = {
        location: document.getElementById('farmLocation')?.value || '',
        soilType: document.getElementById('soilType')?.value || '',
        farmSize: document.getElementById('farmSize')?.value || '',
        season: document.getElementById('season')?.value || '',
        waterSource: document.getElementById('waterSource')?.value || '',
        budget: document.getElementById('budget')?.value || ''
    };
    
    // Validate required fields
    if (!formData.location || !formData.soilType || !formData.farmSize || 
        !formData.season || !formData.waterSource || !formData.budget) {
        showNotification('Please fill in all required fields.', 'error');
        return;
    }
    
    const sizeValue = Number(formData.farmSize);
 if (!Number.isFinite(sizeValue) || sizeValue <= 0) {
 showNotification('Please enter a farm size greater than zero.', 'error');
 return;
 }
 
 // Hide the previous result while the new one is prepared
    const resultsSection = document.getElementById('advisoryResults');
    if (resultsSection) resultsSection.style.display = 'none';

    // Show loading state
    const submitBtn = event.target.querySelector('.predict-btn');
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Analyzing Farm Conditions...';
    }
    
    // Simulate AI analysis with delay
    setTimeout(() => {
        const recommendation = generateCropRecommendation(formData);
        displayRecommendation(recommendation);
        
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="fas fa-chart-line"></i> Get Crop Recommendations';
        }
        
        if (!recommendation.infeasible) {
 showNotification('Crop recommendation generated successfully!', 'success');
 }
 }, 900);
}

// Human-readable labels used in the recommendation reason
const SOIL_LABELS = {
    clay: 'clay soil',
    sandy: 'sandy soil',
    loamy: 'loamy soil',
    silt: 'silt soil',
    peaty: 'peaty soil',
    chalky: 'chalky soil'
};
const SEASON_LABELS = { kharif: 'Kharif (monsoon)', rabi: 'Rabi (winter)', zaid: 'Zaid (summer)' };
const WATER_LABELS = { rainfall: 'rainfall', irrigation: 'irrigation', both: 'rainfall and irrigation' };
const REGION_LABELS = {
    coastal: 'coastal India',
    south: 'southern India',
    north: 'northern India',
    west: 'western India',
    central: 'central India',
    east: 'eastern India',
    northeast: 'north-eastern India'
};

// Recognise broad agro-climatic regions from the typed location.
const REGION_KEYWORDS = [
    ['coastal', ['vizag', 'visakhapatnam', 'srikakulam', 'kakinada', 'rajahmundry', 'machilipatnam', 'nellore', 'ongole',
        'chennai', 'thanjavur', 'nagapattinam', 'tuticorin', 'thoothukudi', 'tirunelveli', 'kollam', 'kannur', 'kozhikode',
        'kochi', 'kerala', 'mangalore', 'mangaluru', 'udupi', 'goa', 'mumbai', 'ratnagiri', 'bhubaneswar', 'puri',
        'kolkata', 'howrah', 'digha']],
    ['south', ['andhra', 'telangana', 'hyderabad', 'warangal', 'vijayawada', 'guntur', 'kurnool', 'anantapur', 'tirupati',
        'kadapa', 'karnataka', 'bengaluru', 'bangalore', 'mysore', 'mysuru', 'tamil nadu', 'tamilnadu', 'madurai',
        'coimbatore', 'salem', 'erode', 'trichy', 'tiruchirappalli']],
    ['north', ['punjab', 'haryana', 'delhi', 'ncr', 'uttar pradesh', 'uttarakhand', 'himachal', 'jammu', 'kashmir',
        'ladakh', 'bihar', 'lucknow', 'kanpur', 'varanasi', 'patna', 'chandigarh', 'ludhiana', 'amritsar', 'meerut', 'agra']],
    ['west', ['gujarat', 'maharashtra', 'pune', 'nagpur', 'nashik', 'aurangabad', 'rajasthan', 'jaipur', 'jodhpur',
        'udaipur', 'bikaner', 'surat', 'vadodara', 'ahmedabad', 'rajkot']],
    ['central', ['madhya pradesh', 'madhya', 'bhopal', 'indore', 'jabalpur', 'chhattisgarh', 'raipur', 'bilaspur', 'vidarbha']],
    ['east', ['west bengal', 'bengal', 'odisha', 'orissa', 'jharkhand', 'ranchi']],
    ['northeast', ['assam', 'meghalaya', 'shillong', 'manipur', 'imphal', 'nagaland', 'kohima', 'tripura', 'agartala',
        'sikkim', 'arunachal', 'itanagar', 'mizoram', 'aizawl']]
];

function inferRegion(location) {
    const text = String(location || '').toLowerCase().replace(/[^a-z\s]/g, ' ');
    for (const entry of REGION_KEYWORDS) {
        if (entry[1].some(word => text.includes(word))) return entry[0];
    }
    return 'unknown';
}

function titleCasePlace(value) {
    return String(value || '').trim().replace(/\s+/g, ' ').replace(/\b[a-z]/g, letter => letter.toUpperCase());
}

// Score a crop against the farm details. Crops that cannot grow in the given
// soil, season or water setting are excluded entirely.
function scoreCropForFarm(crop, formData, region) {
    if (!crop.soils.includes(formData.soilType)) return -1;
    if (!crop.seasons.includes(formData.season)) return -1;
    if (!crop.water.includes(formData.waterSource)) return -1;

    let score = 74;

    if (crop.zones.includes(region)) score += 16;
    else if (crop.zones.includes('all')) score += 6;
    else score -= 4;

    const budgetRank = { low: 1, medium: 2, high: 3, premium: 3 }[formData.budget] || 2;
    const costRank = { low: 1, medium: 2, high: 3 }[crop.cost] || 2;
    if (costRank <= budgetRank) score += 10;
    else if (costRank === budgetRank + 1) score += 2;
    else score -= 8;

    if (crop.budget.includes(formData.budget)) score += 2;

    // A higher budget opens the door to more valuable, higher-input crops.
    if (budgetRank >= 3 && crop.valueCrop) score += 6;

    const size = Number(formData.farmSize) || 1;
    if (size <= 2 && crop.cost !== 'high') score += 4;
    if (crop.name === 'Sugarcane') {
        // Sugarcane ties up land for a year or more, so it needs a larger holding.
        if (size >= 5) score += 4;
        else score -= 10;
    }

    return score;
}

// Compare the selected budget with the cost of the cheapest matching crop.
// Bounded ranges are hard limits; premium is open-ended so it is not blocked.
function getBudgetShortfall(formData, crops, size) {
    const budget = BUDGET_RANGES[formData.budget];
    if (!budget || budget.max === null || !crops.length) return null;

    const cheapest = crops.reduce(function (best, crop) {
        return crop.costPerAcre < best.costPerAcre ? crop : best;
    }, crops[0]);

    const required = cheapest.costPerAcre * size;
    if (required <= budget.max) return null;

    return {
        cap: budget.max,
        budgetLabel: budget.label,
        required: required,
        affordable: Math.max(0, Math.floor(budget.max / cheapest.costPerAcre)),
        cheapest: cheapest
    };
}

// Generate crop recommendation based on form data
function generateCropRecommendation(formData) {
    const region = inferRegion(formData.location);
    const ranked = [];

    Object.keys(cropDatabase).forEach(function (key) {
        const score = scoreCropForFarm(cropDatabase[key], formData, region);
        if (score >= 0) ranked.push({ key: key, score: score });
    });

    ranked.sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        return Object.keys(cropDatabase).indexOf(a.key) - Object.keys(cropDatabase).indexOf(b.key);
    });

    if (!ranked.length) {
        // Nothing matches every answer. Offer the closest options with a clear caution.
        const relaxed = Object.keys(cropDatabase).map(function (key) {
            const crop = cropDatabase[key];
            let fit = 0;
            if (crop.soils.includes(formData.soilType)) fit += 25;
            if (crop.seasons.includes(formData.season)) fit += 25;
            if (crop.water.includes(formData.waterSource)) fit += 15;
            if (crop.zones.includes(region) || crop.zones.includes('all')) fit += 10;
            if (crop.budget.includes(formData.budget)) fit += 5;
            return { key: key, fit: fit };
        });

        relaxed.sort(function (a, b) {
            if (b.fit !== a.fit) return b.fit - a.fit;
            return Object.keys(cropDatabase).indexOf(a.key) - Object.keys(cropDatabase).indexOf(b.key);
        });

        const primary = cropDatabase[relaxed[0].key];
        const alternatives = relaxed.slice(1, 3).map(function (item) { return cropDatabase[item.key]; });
        const size = Math.max(1, Number(formData.farmSize) || 1);
        const total = Math.round(primary.yieldPerAcre * size);

        return {
            crop: primary,
            alternatives: alternatives,
            reason: 'No crop fits every answer exactly. The closest matches are ' + primary.name + ', ' +
                alternatives.map(function (item) { return item.name; }).join(' and ') +
                '. Please confirm with your local agriculture office before planting.',
            estimatedYield: primary.yield + ' (about ' + total + ' ' + primary.unit + ' on ' + size +
                (size === 1 ? ' acre)' : ' acres)'),
            costEstimate: primary.costPerAcre * size,
            costPerAcre: primary.costPerAcre,
            budgetKey: formData.budget,
            fallback: true
        };
    }

    const size = Math.max(1, Number(formData.farmSize) || 1);
    const rankedCrops = ranked.map(function (item) { return cropDatabase[item.key]; });
    const budget = BUDGET_RANGES[formData.budget];
    const budgetCap = budget && budget.max !== null ? budget.max : null;
    const affordableCrops = budgetCap === null
        ? rankedCrops
        : rankedCrops.filter(function (crop) { return crop.costPerAcre * size <= budgetCap; });

    const budgetCheck = getBudgetShortfall(formData, rankedCrops, size);

    if (budgetCheck) {
        return {
            infeasible: true,
            farmSize: size,
            budgetKey: formData.budget,
            budgetLabel: budgetCheck.budgetLabel,
            budgetCap: budgetCheck.cap,
            requiredMin: budgetCheck.required,
            affordableAcres: budgetCheck.affordable,
            cheapest: budgetCheck.cheapest,
            perAcre: budgetCheck.cheapest.costPerAcre
        };
    }

    const crop = affordableCrops[0] || rankedCrops[0];
    const alternatives = affordableCrops.slice(1, 3);
    const stretchOptions = rankedCrops.filter(function (candidate) {
        return affordableCrops.indexOf(candidate) === -1;
    }).slice(0, 2);

    const total = Math.round(crop.yieldPerAcre * size);

    const reason = 'Your ' + (SOIL_LABELS[formData.soilType] || formData.soilType) + ' and ' +
        (WATER_LABELS[formData.waterSource] || formData.waterSource) + ' during ' +
        (SEASON_LABELS[formData.season] || formData.season) + ' at ' + titleCasePlace(formData.location) +
        ' suit ' + crop.name + '. ' + crop.why;

    return {
        crop: crop,
        alternatives: alternatives,
        reason: reason,
        estimatedYield: crop.yield + ' (about ' + total + ' ' + crop.unit + ' on ' + size +
            (size === 1 ? ' acre)' : ' acres)'),
        costEstimate: crop.costPerAcre * size,
        costPerAcre: crop.costPerAcre,
        budgetKey: formData.budget,
        stretchOptions: stretchOptions,
        fallback: false
    };
}

// Display crop recommendation
function displayRecommendation(result) {
    const resultsSection = document.getElementById('advisoryResults');
    const resultHeading = document.getElementById('resultHeading');
    const budgetShortfall = document.getElementById('budgetShortfall');
    const cropResultBlock = document.getElementById('cropResult');
    const additionalInfo = resultsSection ? resultsSection.querySelector('.additional-info') : null;
    const cropCost = document.getElementById('cropCost');
    const cropImg = document.getElementById('cropImg');
    const cropName = document.getElementById('cropName');
    const cropDescription = document.getElementById('cropDescription');
    const cropReason = document.getElementById('cropReason');
    const cropAlternatives = document.getElementById('cropAlternatives');
    const growingSeason = document.getElementById('growingSeason');
    const harvestTime = document.getElementById('harvestTime');
    const expectedYield = document.getElementById('expectedYield');

    const scrollToResult = function () {
        if (resultsSection) resultsSection.scrollIntoView({ behavior: 'smooth' });
    };

    if (result && result.infeasible) {
        const size = result.farmSize;
        const perAcreBudget = result.budgetCap / size;

        if (resultHeading) resultHeading.textContent = 'Budget Check';
        if (budgetShortfall) budgetShortfall.style.display = 'block';
        if (cropResultBlock) cropResultBlock.style.display = 'none';
        if (cropAlternatives) cropAlternatives.style.display = 'none';
        if (cropCost) {
            cropCost.style.display = 'none';
            cropCost.textContent = '';
        }
        if (cropAlternatives) {
            cropAlternatives.style.display = 'none';
            cropAlternatives.textContent = '';
        }
        if (additionalInfo) additionalInfo.style.display = 'none';

        const title = document.getElementById('shortfallTitle');
        const summary = document.getElementById('shortfallSummary');
        const sizeStat = document.getElementById('shortfallSize');
        const budgetStat = document.getElementById('shortfallBudget');
        const neededStat = document.getElementById('shortfallNeeded');
        const acresStat = document.getElementById('shortfallAcres');
        const tip = document.getElementById('shortfallTip');
        const useSize = document.getElementById('shortfallUseSize');
        const btnAcres = document.getElementById('shortfallBtnAcres');

        if (title) title.textContent = 'Budget too low for ' + size + (size === 1 ? ' acre' : ' acres');
        if (summary) {
            summary.textContent = 'Your ' + result.budgetLabel + ' budget works out to about ₹' +
                formatINR(perAcreBudget) + ' per acre for ' + size + ' acres. Even the cheapest suitable crop, ' +
                result.cheapest.name + ', needs about ₹' + formatINR(result.perAcre) +
                ' per acre — roughly ₹' + formatINR(result.requiredMin) + ' for your land.';
        }
        if (sizeStat) sizeStat.textContent = size + (size === 1 ? ' acre' : ' acres');
        if (budgetStat) budgetStat.textContent = '₹' + formatINR(result.budgetCap) + ' max';
        if (neededStat) neededStat.textContent = '₹' + formatINR(result.requiredMin);
        if (acresStat) {
            acresStat.textContent = result.affordableAcres >= 1
                ? 'about ' + result.affordableAcres + (result.affordableAcres === 1 ? ' acre' : ' acres')
                : 'less than 1 acre';
        }
        if (tip) {
            tip.textContent = result.affordableAcres >= 1
                ? 'Reduce the farm size to about ' + result.affordableAcres + ' acres, or increase the budget to at least ₹' +
                  formatINR(result.requiredMin) + '. Then generate the recommendation again.'
                : 'Even one acre of ' + result.cheapest.name + ' needs about ₹' + formatINR(result.perAcre) +
                  '. Increase the budget before planning this crop.';
        }
        if (useSize) {
            useSize.dataset.size = String(result.affordableAcres);
            useSize.style.display = result.affordableAcres >= 1 ? 'inline-flex' : 'none';
        }
        if (btnAcres) btnAcres.textContent = result.affordableAcres >= 1 ? String(result.affordableAcres) : '';

        if (resultsSection) resultsSection.style.display = 'block';
        scrollToResult();
        return;
    }

    const cropInfo = result.crop;
    const size = Math.max(1, Number(document.getElementById('farmSize')?.value) || 1);

    if (resultHeading) resultHeading.textContent = 'Recommended Crop';
    if (budgetShortfall) budgetShortfall.style.display = 'none';
    if (cropResultBlock) cropResultBlock.style.display = '';
    if (cropAlternatives) cropAlternatives.style.display = '';
    if (cropCost) cropCost.style.display = '';
    if (additionalInfo) additionalInfo.style.display = '';

    if (resultsSection) resultsSection.style.display = 'block';

    if (cropImg) {
        cropImg.src = cropInfo.image;
        cropImg.alt = cropInfo.name + ' crop';
    }
    if (cropName) cropName.textContent = cropInfo.name;
    if (cropDescription) cropDescription.textContent = cropInfo.description;
    if (cropReason) cropReason.textContent = result.reason || '';
    if (cropAlternatives) {
        const names = (result.alternatives || []).map(function (item) { return item.name; });
        cropAlternatives.textContent = names.length ? (result.fallback ? 'Other closest options: ' : 'Also suitable for your farm: ') + names.join(', ') + '.' : '';
        const stretchNames = (result.stretchOptions || []).map(function (item) { return item.name; });
        if (stretchNames.length && names.length < 2) {
            const base = cropAlternatives.textContent;
            cropAlternatives.textContent = (base ? base + ' ' : '') + 'With a higher budget you could also grow: ' + stretchNames.join(', ') + '.';
        }
    }
    if (growingSeason) growingSeason.textContent = cropInfo.season;
    if (harvestTime) harvestTime.textContent = cropInfo.harvestTime;
    if (expectedYield) expectedYield.textContent = result.estimatedYield || cropInfo.yield;
    if (cropCost) {
        const perAcre = result.costPerAcre || cropInfo.costPerAcre || 0;
        const totalCost = result.costEstimate || perAcre * size;
        let text = 'Estimated cultivation cost: ₹' + formatINR(totalCost) + ' for ' + size +
            (size === 1 ? ' acre' : ' acres') + ' (about ₹' + formatINR(perAcre) + '/acre).';
        if (result.fallback) text = 'Indicative ' + text.charAt(0).toLowerCase() + text.slice(1);
        if (result.budgetKey === 'premium' && totalCost > BUDGET_RANGES.premium.min) {
            text += ' Your selected range starts at ₹2,00,000 — confirm your actual budget covers this estimate.';
        }
        cropCost.textContent = text;
    }

    scrollToResult();
}

// Show an in-page toast notification
function showNotification(message, type = 'info') {
 const icons = {
 success: 'fa-check-circle',
 error: 'fa-exclamation-circle',
 info: 'fa-info-circle',
 warning: 'fa-exclamation-triangle'
 };

 let container = document.getElementById('toastContainer');
 if (!container) {
 container = document.createElement('div');
 container.id = 'toastContainer';
 container.className = 'toast-container';
 container.setAttribute('role', 'status');
 container.setAttribute('aria-live', 'polite');
 document.body.appendChild(container);
 }

 const toast = document.createElement('div');
 toast.className = `toast toast-${type}`;

 const icon = document.createElement('i');
 icon.className = `fas ${icons[type] || icons.info}`;
 icon.setAttribute('aria-hidden', 'true');

 const text = document.createElement('span');
 text.className = 'toast-message';
 text.textContent = message;

 const closeBtn = document.createElement('button');
 closeBtn.type = 'button';
 closeBtn.className = 'toast-close';
 closeBtn.setAttribute('aria-label', 'Dismiss notification');
 closeBtn.textContent = '×';

 toast.append(icon, text, closeBtn);
 container.appendChild(toast);
 requestAnimationFrame(() => toast.classList.add('visible'));

 let dismissed = false;
 const dismiss = () => {
 if (dismissed) return;
 dismissed = true;
 toast.classList.remove('visible');
 setTimeout(() => toast.remove(), 300);
 };

 closeBtn.addEventListener('click', dismiss);
 setTimeout(dismiss, 4500);
}

// Sourcing Desk form functionality
const SUPPLIER_DRAFT_KEY = 'damgo_supplier_inquiry_draft_v1';

function getInquiryFormData() {
    const form = document.getElementById('inquiryForm');
    if (!form) return null;
    const data = new FormData(form);
    const result = {};
    data.forEach((value, key) => {
        if (key === 'crops') {
            if (!result.crops) result.crops = [];
            result.crops.push(value);
        } else {
            result[key] = value;
        }
    });
    result.consent = document.getElementById('inqConsent')?.checked || false;
    return result;
}

function setInquiryFormData(obj) {
    if (!obj) return;
    const form = document.getElementById('inquiryForm');
    if (!form) return;
    for (const [k, v] of Object.entries(obj)) {
        if (k === 'crops' && Array.isArray(v)) {
            document.querySelectorAll('#inquiryForm input[name="crops"]').forEach(cb => {
                cb.checked = v.includes(cb.value);
            });
        } else if (k === 'consent') {
            const consent = document.getElementById('inqConsent');
            if (consent) consent.checked = !!v;
        } else {
            const el = form.elements[k];
            if (el) el.value = v;
        }
    }
}

function initializeSupplierRequestForm() {
    const form = document.getElementById('inquiryForm');
    if (!form) return;

    // Load saved draft
    try {
        const draft = localStorage.getItem(SUPPLIER_DRAFT_KEY);
        if (draft) {
            setInquiryFormData(JSON.parse(draft));
            showNotification('Draft loaded. You can continue where you left off.', 'info');
        }
    } catch (e) { /* ignore */ }

    const saveBtn = document.getElementById('saveDraftBtn');
    const resetBtn = document.getElementById('resetInquiryBtn');

    if (saveBtn) {
        saveBtn.addEventListener('click', () => {
            const data = getInquiryFormData();
            if (data) {
                localStorage.setItem(SUPPLIER_DRAFT_KEY, JSON.stringify(data));
                showNotification('Draft saved locally on this device.', 'success');
            }
        });
    }

    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            form.reset();
            localStorage.removeItem(SUPPLIER_DRAFT_KEY);
            showNotification('Form cleared.', 'info');
        });
    }

    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const consent = document.getElementById('inqConsent');
        if (consent && !consent.checked) {
            showNotification('Please agree to be contacted to submit.', 'warning');
            return;
        }

        const anyCrop = Array.from(document.querySelectorAll('#inquiryForm input[name="crops"]')).some(c => c.checked);
        if (!anyCrop) {
            showNotification('Select at least one crop to proceed.', 'warning');
            return;
        }

        const data = getInquiryFormData() || {};

        saveEnquiry({
            type: 'supplier',
            name: data.name || '',
            email: data.email || '',
            phone: data.phone || '',
            subject: 'Supplier request' + (data.company ? ' - ' + data.company : ''),
            details: [
                'Company: ' + (data.company || ''),
                'Location: ' + (data.location || ''),
                'Business type: ' + (data.businessType || ''),
                'Monthly quantity: ' + (data.quantity || '') + ' ' + (data.quantityUnit || ''),
                'Budget: ' + (data.budget || ''),
                'Crops: ' + (data.crops || []).join(', '),
                'Quantity standard: ' + (data.quantityStandard || 'No preference'),
                'Delivery: ' + (data.delivery || 'No preference'),
                'Preference: ' + (data.preference || 'No preference')
            ].join('\n'),
            message: data.notes || ''
        });

        openWhatsAppMessage([
            'Hello DAMGO, I would like to submit a supplier request.',
            '',
            'Name: ' + (data.name || ''),
            'Company: ' + (data.company || ''),
            'Email: ' + (data.email || ''),
            'Phone: ' + (data.phone || ''),
            'Location: ' + (data.location || ''),
            '',
            'Business type: ' + (data.businessType || ''),
            'Monthly quantity: ' + (data.quantity || '') + ' ' + (data.quantityUnit || ''),
            'Budget: ' + (data.budget || ''),
            'Crops: ' + (data.crops || []).join(', '),
            'Quantity standard: ' + (data.quantityStandard || 'No preference'),
            'Delivery: ' + (data.delivery || 'No preference'),
            'Preference: ' + (data.preference || 'No preference'),
            data.notes ? '' : null,
            data.notes ? 'Notes: ' + data.notes : null
        ]);

        localStorage.removeItem(SUPPLIER_DRAFT_KEY);
        form.reset();
        showNotification('WhatsApp opened. Tap send to deliver your request.', 'success');
    });
}

// Initialize supplier form when DOM is ready
document.addEventListener('DOMContentLoaded', initializeSupplierRequestForm);

// Open the matching lesson in the native video dialog.
function openVideo(key) {
    const video = videoLibrary[key];
    const dialog = document.getElementById('videoModal');
    if (!video || !dialog) return;

    const frame = document.getElementById('videoFrame');
    const kicker = document.getElementById('videoModalKicker');
    const title = document.getElementById('videoModalTitle');
    const description = document.getElementById('videoModalDescription');
    const link = document.getElementById('videoModalLink');

    if (frame) {
        frame.src = 'https://www.youtube.com/embed/' + video.youtubeId + '?autoplay=1&rel=0';
        frame.title = video.title;
    }
    if (kicker) kicker.textContent = video.kicker;
    if (title) title.textContent = video.title;
    if (description) description.textContent = video.description;
    if (link) link.href = 'https://www.youtube.com/watch?v=' + video.youtubeId;

    document.body.classList.add('video-modal-open');
    if (!dialog.open) {
        if (typeof dialog.showModal === 'function') {
            dialog.showModal();
        } else {
            dialog.setAttribute('open', '');
        }
    }

    const closeButton = dialog.querySelector('[data-video-close]');
    if (closeButton) closeButton.focus();
}

function resetVideoModal() {
    const dialog = document.getElementById('videoModal');
    const frame = document.getElementById('videoFrame');
    if (frame) {
        frame.removeAttribute('src');
        frame.title = '';
    }
    const link = document.getElementById('videoModalLink');
    if (link) link.href = 'https://www.youtube.com/watch?v=hZjpUE29yes';
    document.body.classList.remove('video-modal-open');
    if (lastVideoTrigger && document.contains(lastVideoTrigger)) {
        lastVideoTrigger.focus({ preventScroll: true });
    }
    lastVideoTrigger = null;
}

function closeVideo() {
    const dialog = document.getElementById('videoModal');
    if (!dialog) return;

    if (dialog.open && typeof dialog.close === 'function') {
        dialog.close();
    } else {
        dialog.removeAttribute('open');
    }
    resetVideoModal();
}

function initializeVideoLibrary() {
    const dialog = document.getElementById('videoModal');
    if (!dialog) return;

    document.addEventListener('click', function (event) {
        const trigger = event.target.closest('[data-video]');
        if (trigger) {
            event.preventDefault();
            lastVideoTrigger = trigger;
            openVideo(trigger.getAttribute('data-video'));
            return;
        }
        if (event.target.closest('[data-video-close]')) {
            event.preventDefault();
            closeVideo();
        }
    });

    dialog.addEventListener('click', function (event) {
        if (event.target === dialog) closeVideo();
    });

    dialog.addEventListener('cancel', function (event) {
        event.preventDefault();
        closeVideo();
    });

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && dialog.open) {
            event.preventDefault();
            closeVideo();
        }
    });
}
