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
        mandiNote: 'Median price for one recent quote per crop. Trend compares the same market across recent days where available; rates vary by variety, grade and arrival.',
        districtLabel: 'District',
        allDistricts: 'All districts',
        searchCropLabel: 'Search crop',
        searchCropPlaceholder: 'Search crop (paddy, chilli…)',
        trendLabel: '3-day trend',
        noMandiMatch: 'No quote matched this crop and district.',
        noMandiMatchHint: 'Try another crop, or choose all districts.',
        updating: 'Updating…',
        spraying: 'Spraying',
        irrigation: 'Irrigation',
        sprayRain: 'Rain is likely in the next 48 hours — delay spraying until the crop dries.',
        sprayWind: 'Winds are strong — avoid spraying; drift can waste the spray.',
        sprayShowers: 'Showers are possible — choose the spray window carefully.',
        sprayClear: 'Spray in the early morning when wind is low. Avoid the hot afternoon.',
        irrigationRain: 'Rain is likely — hold irrigation and check soil moisture first.',
        irrigationDry: 'No significant rain expected — irrigate early morning or evening.',
        irrigationHeat: 'Heat is high — irrigate early morning or evening and mulch bare soil.',
        irrigationCheck: 'Check soil moisture before irrigating; light rain is possible.',
        schemesVerified: 'Official scheme links checked December 2026',
        help: 'Help',
        helpTitle: 'Need a hand?',
        helpWhatsApp: 'WhatsApp DAMGO',
        helpWhatsAppNote: 'Chat about crops, prices or machinery',
        helpKcc: 'Kisan Call Centre',
        tollFree: 'Toll-free',
        helpHours: 'Kisan Call Centre: 6 am–10 pm, all days. Calls are free.',
        close: 'Close',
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
        mandiNote: 'పంటకు ఒక ఇటీవలి ధర ఆధారంగా మధ్యస్థ ధర. అందుబాటులో ఉన్నప్పుడు అదే మార్కెట్‌ను పోల్చి ధోరణి చూపుతుంది; రకం, గ్రేడ్, రాకను బట్టి ధరలు మారుతాయి.',
        districtLabel: 'జిల్లా',
        allDistricts: 'అన్ని జిల్లాలు',
        searchCropLabel: 'పంటను వెతకండి',
        searchCropPlaceholder: 'పంటను వెతకండి (వరి, మిరప…)',
        trendLabel: '3-రోజుల ధోరణి',
        noMandiMatch: 'ఈ పంట, జిల్లాకు ధర కనబడలేదు.',
        noMandiMatchHint: 'మరో పంట పేరు లేదా అన్ని జిల్లాలు ఎంచుకోండి.',
        updating: 'నవీకరణ అవుతోంది…',
        spraying: 'పిచికారీ',
        irrigation: 'నీటిపారుదల',
        sprayRain: 'వచ్చే 48 గంటల్లో వర్షం పడే అవకాశం — పంట ఆరిన తర్వాత పిచికారీ చేయండి.',
        sprayWind: 'గాలి వేగంగా ఉంది — పిచికారీ చేయవద్దు; మందు వృథా అవుతుంది.',
        sprayShowers: 'జల్లులు పడవచ్చు — పిచికారీ సమయాన్ని జాగ్రత్తగా ఎంచుకోండి.',
        sprayClear: 'ఉదయం గాలి తక్కువగా ఉన్నప్పుడు పిచికారీ చేయండి. మధ్యాహ్నం వేడి నుంచి దూరంగా ఉండండి.',
        irrigationRain: 'వర్షం పడే అవకాశం — నీటిపారుదల ఆపి, ముందు నేల తేమను చూడండి.',
        irrigationDry: 'గణనీయమైన వర్షం లేదు — ఉదయం లేదా సాయంత్రం నీరు పెట్టండి.',
        irrigationHeat: 'ఎండ ఎక్కువ — ఉదయం/సాయంత్రం నీరు పెట్టి, నేలను మల్చ్ చేయండి.',
        irrigationCheck: 'నీరు పెట్టే ముందు నేల తేమ చూడండి; తేలికపాటి వర్షం పడవచ్చు.',
        schemesVerified: 'అధికారిక పథకం లింకులు డిసెంబర్ 2026లో తనిఖీ చేయబడ్డాయి',
        help: 'సహాయం',
        helpTitle: 'సహాయం కావాలా?',
        helpWhatsApp: 'DAMGO వాట్సాప్',
        helpWhatsAppNote: 'పంటలు, ధరలు, యంత్రాల గురించి చాట్ చేయండి',
        helpKcc: 'కిసాన్ కాల్ సెంటర్',
        tollFree: 'టోల్-ఫ్రీ',
        helpHours: 'కిసాన్ కాల్ సెంటర్: ఉదయం 6 – రాత్రి 10, ప్రతి రోజు. కాల్లు ఉచితం.',
        close: 'మూసివేయండి',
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
        mandiNote: 'प्रति फसल एक हालिया भाव का माध्यिका भाव। जहां उपलब्ध हो, रुझान उसी मंडी की तुलना करता है; किस्म, ग्रेड और आवक से भाव बदलते हैं।',
        districtLabel: 'जिला',
        allDistricts: 'सभी जिले',
        searchCropLabel: 'फसल खोजें',
        searchCropPlaceholder: 'फसल खोजें (धान, मिर्च…)',
        trendLabel: '3-दिन का रुझान',
        noMandiMatch: 'इस फसल और जिले का भाव नहीं मिला।',
        noMandiMatchHint: 'दूसरी फसल चुनें या सभी जिले दिखाएं।',
        updating: 'अद्यतन हो रहा है…',
        spraying: 'छिड़काव',
        irrigation: 'सिंचाई',
        sprayRain: 'अगले 48 घंटों में बारिश की संभावना — फसल सूखने तक छिड़काव टालें।',
        sprayWind: 'तेज़ हवा — छिड़काव न करें; छिड़काव बर्बाद हो सकता है।',
        sprayShowers: 'बौछारें पड़ सकती हैं — छिड़काव का समय सोच-समझकर चुनें।',
        sprayClear: 'सुबह कम हवा में छिड़काव करें। दोपहर की गर्मी से बचें।',
        irrigationRain: 'बारिश की संभावना — सिंचाई रोकें और पहले मिट्टी की नमी देखें।',
        irrigationDry: 'खास बारिश नहीं — सुबह या शाम सिंचाई करें।',
        irrigationHeat: 'तेज़ गर्मी — सुबह/शाम सिंचाई करें और खाली मिट्टी पर मल्च लगाएं।',
        irrigationCheck: 'सिंचाई से पहले मिट्टी की नमी देखें; हल्की बारिश हो सकती है।',
        schemesVerified: 'आधिकारिक योजना लिंक दिसंबर 2026 में जांचे गए',
        help: 'मदद',
        helpTitle: 'मदद चाहिए?',
        helpWhatsApp: 'DAMGO व्हाट्सऐप',
        helpWhatsAppNote: 'फसल, भाव या मशीन के बारे में चैट करें',
        helpKcc: 'किसान कॉल सेंटर',
        tollFree: 'टोल-फ्री',
        helpHours: 'किसान कॉल सेंटर: सुबह 6 – रात 10, हर दिन। कॉल मुफ़्त।',
        close: 'बंद करें',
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
    { en: 'Chilli', te: 'మిరప', hi: 'मिर्च', test: /^(chilli|chili)/i },
    { en: 'Turmeric', te: 'పసుపు', hi: 'हल्दी', test: /^turmeric/i },
    { en: 'Groundnut', te: 'వేరుశనగ', hi: 'मूंगफली', test: /^groundnut/i },
    { en: 'Red gram', te: 'కందులు', hi: 'अरहर', test: /^(red gram|arhar|tur)/i },
    { en: 'Maize', te: 'మొక్కజొన్న', hi: 'मक्का', test: /^maize/i },
    { en: 'Bengal gram', te: 'శనగ', hi: 'चना', test: /^(bengal gram|gram|chickpea)/i },
    { en: 'Jowar', te: 'జొన్న', hi: 'ज्वार', test: /^(jowar|sorghum)/i },
    { en: 'Sesame', te: 'నువ్వులు', hi: 'तिल', test: /^(sesame|gingelly)/i },
    { en: 'Tomato', te: 'టమాటా', hi: 'टमाटर', test: /^tomato/i },
    { en: 'Onion', te: 'ఉల్లిపాయ', hi: 'प्याज', test: /^onion(?!\s*green)/i },
    { en: 'Banana', te: 'అరటి', hi: 'केला', test: /^banana/i },
    { en: 'Mango', te: 'మామిడి', hi: 'आम', test: /^mango/i },
    { en: 'Sweet lime', te: 'బత్తాయి', hi: 'मौसंबी', test: /^(sweet lime|mosambi)/i }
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
        url: 'https://www.myscheme.gov.in/schemes/kcc'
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
    mandiDistrict: '',
    mandiQuery: '',
    mandi: undefined,
    forecast: undefined
};

let initialized = false;
let mandiRequestId = 0;
let mandiAbort = null;
let mandiOptionKey = '';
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

function baseCommodity(value) {
    return String(value || '').replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
}

function normalize(value) {
    return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function cropLabel(commodity) {
    const crop = cropFor(commodity);
    return crop ? (crop[state.lang] || crop.en) : baseCommodity(commodity);
}

function median(values) {
    const sorted = values.filter(function (value) { return Number.isFinite(value); }).sort(function (a, b) { return a - b; });
    if (!sorted.length) return null;
    return sorted[Math.floor(sorted.length / 2)];
}

function shortDate(value) {
    const parsed = new Date(value + 'T12:00:00');
    if (Number.isNaN(parsed.getTime())) return value;
    return new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short' }).format(parsed);
}

function isoDay(offset) {
    const date = new Date();
    date.setDate(date.getDate() - offset);
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
}

function representativeRows(rows) {
    const groups = {};
    rows.forEach(function (row) {
        const key = normalize(baseCommodity(row.commodity));
        if (!key) return;
        if (!groups[key] || row.date > groups[key].date) {
            groups[key] = { date: row.date, rows: [row] };
        } else if (row.date === groups[key].date) {
            groups[key].rows.push(row);
        }
    });
    return Object.keys(groups).map(function (key) {
        const group = groups[key];
        const sorted = group.rows.slice().sort(function (a, b) { return a.modal - b.modal; });
        return sorted[Math.floor(sorted.length / 2)];
    });
}

function pickMandiRows(rows) {
    const reps = representativeRows(rows);
    const picked = [];
    CROPS.forEach(function (crop) {
        if (picked.length >= 6) return;
        const row = reps.find(function (item) { return crop.test.test(String(item.commodity || '')); });
        if (row) picked.push({ row: row, label: crop[state.lang] || crop.en });
    });
    reps.forEach(function (row) {
        if (picked.length >= 6) return;
        if (picked.some(function (item) { return item.row === row; })) return;
        picked.push({ row: row, label: cropLabel(row.commodity) });
    });
    return picked;
}

function searchMandiRows(rows) {
    const reps = representativeRows(rows);
    const order = function (row) {
        const index = CROPS.findIndex(function (crop) { return crop.test.test(String(row.commodity || '')); });
        return index === -1 ? 99 : index;
    };
    return reps.slice().sort(function (a, b) {
        return order(a) - order(b) || baseCommodity(a.commodity).localeCompare(baseCommodity(b.commodity));
    }).slice(0, 8);
}

function trendFor(commodity, district, market) {
    const target = normalize(baseCommodity(commodity));
    if (!target || !state.mandi || !Array.isArray(state.mandi.rows)) return { values: [], dates: [] };
    const byDate = {};
    state.mandi.rows.forEach(function (row) {
        if (normalize(baseCommodity(row.commodity)) !== target) return;
        if (district && row.district !== district) return;
        if (market && row.market !== market) return;
        if (!byDate[row.date]) byDate[row.date] = [];
        byDate[row.date].push(row.modal);
    });
    const dates = Object.keys(byDate).sort().slice(-3);
    const values = dates.map(function (date) { return median(byDate[date]); }).filter(function (value) { return value != null; });
    const change = values.length > 1 && values[0] > 0 ? ((values[values.length - 1] - values[0]) / values[0]) * 100 : null;
    return { values: values, dates: dates, change: change };
}

function trendMarkup(trend) {
    if (!trend || trend.values.length < 2 || trend.change == null) {
        return '<span class="mandi-trend flat"><small>—</small></span>';
    }
    const values = trend.values;
    const min = Math.min.apply(null, values);
    const max = Math.max.apply(null, values);
    const span = max - min || 1;
    const points = values.map(function (value, index) {
        const x = values.length === 1 ? 27 : (index / (values.length - 1)) * 50 + 2;
        const y = 15 - ((value - min) / span) * 12;
        return x.toFixed(1) + ',' + y.toFixed(1);
    }).join(' ');
    const tone = trend.change > 0.05 ? 'up' : trend.change < -0.05 ? 'down' : 'flat';
    const color = tone === 'up' ? '#2f8a58' : tone === 'down' ? '#b3563d' : '#7d8b7f';
    const percent = (trend.change > 0 ? '+' : trend.change < 0 ? '−' : '') + Math.abs(trend.change).toFixed(1) + '%';
    const title = t('trendLabel') + ': ' + trend.dates.map(function (date, index) {
        return shortDate(date) + ' ₹' + number(trend.values[index]);
    }).join(' · ');
    const last = points.split(' ').pop().split(',');
    return '<span class="mandi-trend ' + tone + '" role="img" aria-label="' + escapeHtml(title + ', ' + percent) + '" title="' + escapeHtml(title) + '">' +
        '<svg viewBox="0 0 54 17" aria-hidden="true"><polyline points="' + points + '" fill="none" stroke="' + color + '" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"></polyline><circle cx="' + last[0] + '" cy="' + last[1] + '" r="1.8" fill="' + color + '"></circle></svg>' +
        '<small>' + percent + '</small></span>';
}

function renderMandiFilters() {
    const districtSelect = document.getElementById('mandiDistrict');
    const cropInput = document.getElementById('mandiCropSearch');
    const cropOptions = document.getElementById('mandiCropOptions');
    if (!districtSelect || !cropInput || !cropOptions) return;
    const rows = state.mandi && Array.isArray(state.mandi.rows) ? state.mandi.rows : [];
    const districts = Array.from(new Set(rows.map(function (row) { return row.district; }).filter(Boolean))).sort();
    if (state.mandiDistrict && districts.indexOf(state.mandiDistrict) === -1) state.mandiDistrict = '';
    const key = state.lang + '|' + state.mandiState + '|' + rows.length + '|' + (state.mandi && state.mandi.fetchedAt ? state.mandi.fetchedAt.getTime() : 0);
    if (key !== mandiOptionKey) {
        districtSelect.innerHTML = '<option value="">' + escapeHtml(t('allDistricts')) + '</option>' + districts.map(function (district) {
            return '<option value="' + escapeHtml(district) + '">' + escapeHtml(district) + '</option>';
        }).join('');
        const commodities = Array.from(new Set(rows.map(function (row) { return baseCommodity(row.commodity); }).filter(Boolean))).sort();
        cropOptions.innerHTML = commodities.map(function (commodity) {
            return '<option value="' + escapeHtml(commodity) + '"></option>';
        }).join('');
        mandiOptionKey = key;
    }
    districtSelect.value = state.mandiDistrict;
    districtSelect.disabled = !districts.length;
    cropInput.placeholder = t('searchCropPlaceholder');
    if (document.activeElement !== cropInput) cropInput.value = state.mandiQuery;
}

function renderMandi() {
    const list = document.getElementById('mandiList');
    const dateBadge = document.getElementById('mandiDate');
    const fetched = document.getElementById('mandiFetched');
    if (!list) return;
    renderMandiFilters();
    if (dateBadge) {
        dateBadge.textContent = '—';
        dateBadge.removeAttribute('title');
    }
    if (fetched) fetched.textContent = t('updating');
    if (state.mandi === undefined) {
        list.innerHTML = '<p class="live-loading">' + escapeHtml(t('mandiLoading')) + '</p>';
        return;
    }
    if (state.mandi === null) {
        if (fetched) fetched.textContent = '—';
        list.innerHTML = '<p class="live-error">' + escapeHtml(t('mandiError')) + ' <a href="' + MANDI_PORTAL + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(t('officialPortal')) + '</a></p>';
        return;
    }
    const rows = state.mandi.rows || [];
    if (!rows.length) {
        if (fetched) fetched.textContent = '—';
        list.innerHTML = '<p class="live-error">' + escapeHtml(t('noMandi')) + ' <a href="' + MANDI_PORTAL + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(t('officialPortal')) + '</a></p>';
        return;
    }
    const query = normalize(state.mandiQuery);
    const filtered = rows.filter(function (row) {
        if (state.mandiDistrict && row.district !== state.mandiDistrict) return false;
        if (query && normalize(row.commodity).indexOf(query) === -1) return false;
        return true;
    });
    if (!filtered.length) {
        list.innerHTML = '<div class="mandi-empty"><strong>' + escapeHtml(t('noMandiMatch')) + '</strong><p>' + escapeHtml(t('noMandiMatchHint')) + '</p></div>';
        return;
    }
    const items = query || state.mandiDistrict ? searchMandiRows(filtered).map(function (row) {
        return { row: row, label: cropLabel(row.commodity) };
    }) : pickMandiRows(filtered);
    const displayDate = items.reduce(function (latest, item) {
        return item.row.date > latest ? item.row.date : latest;
    }, '');
    if (dateBadge && displayDate) {
        const parsed = new Date(displayDate + 'T12:00:00');
        if (!Number.isNaN(parsed.getTime())) {
            dateBadge.textContent = new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short', year: 'numeric' }).format(parsed);
            dateBadge.title = dateBadge.textContent;
        } else {
            dateBadge.textContent = displayDate;
        }
    }
    if (fetched && state.mandi.fetchedAt) {
        fetched.textContent = t('updated') + ' ' + new Intl.DateTimeFormat(locale(), { hour: 'numeric', minute: '2-digit' }).format(state.mandi.fetchedAt);
    }
    list.innerHTML = '<div class="mandi-head-row"><span>' + escapeHtml(t('crop')) + '</span><span>' + escapeHtml(t('modal')) + '</span><span>' + escapeHtml(t('trendLabel')) + '</span></div>' + items.map(function (item) {
        const row = item.row;
        const min = number(row.min);
        const max = number(row.max);
        const range = min === max ? '₹' + min : '₹' + min + '–₹' + max;
        const trend = trendFor(row.commodity, state.mandiDistrict, row.market);
        const market = row.market || row.district || '';
        return '<div class="mandi-row">' +
            '<div class="mandi-crop"><strong>' + escapeHtml(item.label) + '</strong><small>' + escapeHtml(market) + ' · ' + escapeHtml(shortDate(row.date)) + '</small><span class="mandi-range">' + range + '</span></div>' +
            '<div class="mandi-price">₹' + number(row.modal) + '<small>/qtl</small></div>' +
            trendMarkup(trend) +
            '</div>';
    }).join('');
}

async function fetchMandiDay(date, signal) {
    const params = new URLSearchParams({ state: state.mandiState, date: date, limit: '1000' });
    const response = await fetch(MANDI_API + '?' + params.toString(), {
        headers: { Accept: 'application/json' },
        signal: signal
    });
    if (!response.ok) throw new Error('Mandi request failed: ' + response.status);
    const payload = await response.json();
    return Array.isArray(payload.data) ? payload.data : [];
}

async function loadMandi() {
    const requestId = ++mandiRequestId;
    if (mandiAbort) mandiAbort.abort();
    const controller = new AbortController();
    mandiAbort = controller;
    const timer = setTimeout(function () { controller.abort(); }, 15000);
    const refresh = document.getElementById('mandiRefresh');
    if (refresh) {
        refresh.disabled = true;
        refresh.classList.add('is-spinning');
    }
    state.mandi = undefined;
    renderMandi();
    try {
        const dates = [0, 1, 2].map(isoDay);
        const results = await Promise.allSettled(dates.map(function (date) { return fetchMandiDay(date, controller.signal); }));
        if (requestId !== mandiRequestId) return;
        const rows = [];
        results.forEach(function (result) {
            if (result.status === 'fulfilled') rows.push.apply(rows, result.value);
        });
        const clean = rows.map(function (row) {
            return {
                commodity: row.commodity,
                district: row.district,
                market: row.market,
                date: row.date,
                modal: Number(row.modal_price),
                min: Number(row.min_price),
                max: Number(row.max_price)
            };
        }).filter(function (row) {
            return row.commodity && row.date && Number.isFinite(row.modal) && row.modal > 0;
        });
        if (!clean.length) throw new Error('No mandi rows returned');
        const datesWithRows = clean.map(function (row) { return row.date; }).sort();
        state.mandi = { rows: clean, date: datesWithRows[datesWithRows.length - 1], fetchedAt: new Date() };
    } catch (error) {
        if (requestId !== mandiRequestId) return;
        console.warn('Unable to load live mandi prices:', error);
        state.mandi = null;
    } finally {
        clearTimeout(timer);
        if (mandiAbort === controller) mandiAbort = null;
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
    const next = days.slice(0, 2);
    const rain = Math.max.apply(null, next.map(function (day) { return day.pop; }));
    const heat = Math.max.apply(null, next.map(function (day) { return day.max; }));
    const wind = Math.max.apply(null, next.map(function (day) { return day.wind; }));
    const spray = rain >= 60 ? t('sprayRain') : wind >= 30 ? t('sprayWind') : rain >= 30 ? t('sprayShowers') : t('sprayClear');
    const irrigation = rain >= 60 ? t('irrigationRain') : heat >= 38 ? t('irrigationHeat') : rain >= 30 ? t('irrigationCheck') : t('irrigationDry');
    return { spray: spray, irrigation: irrigation };
}

function renderForecast() {
    const list = document.getElementById('forecastList');
    const spray = document.getElementById('sprayAdvice');
    const irrigation = document.getElementById('irrigationAdvice');
    const place = document.getElementById('forecastPlace');
    const updated = document.getElementById('forecastUpdated');
    if (!list) return;
    if (state.forecast === undefined) {
        list.innerHTML = '<li class="live-loading">' + escapeHtml(t('weatherLoading')) + '</li>';
        if (spray) spray.textContent = t('weatherLoading');
        if (irrigation) irrigation.textContent = t('weatherLoading');
        if (updated) updated.textContent = t('updating');
        return;
    }
    if (state.forecast === null) {
        list.innerHTML = '<li class="live-error">' + escapeHtml(t('forecastError')) + '</li>';
        if (spray) spray.textContent = t('forecastError');
        if (irrigation) irrigation.textContent = t('forecastError');
        if (updated) updated.textContent = '—';
        return;
    }
    const days = state.forecast.days || [];
    if (!days.length) {
        list.innerHTML = '<li class="live-error">' + escapeHtml(t('forecastError')) + '</li>';
        if (spray) spray.textContent = t('forecastError');
        if (irrigation) irrigation.textContent = t('forecastError');
        if (updated) updated.textContent = '—';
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
    const advice = buildAdvice(days);
    if (spray) spray.textContent = advice.spray;
    if (irrigation) irrigation.textContent = advice.irrigation;
    if (updated && state.forecast.updatedAt) {
        updated.textContent = t('updated') + ' ' + new Intl.DateTimeFormat(locale(), { hour: 'numeric', minute: '2-digit' }).format(state.forecast.updatedAt);
    }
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
        state.forecast = { days: days, place: location.label || t('yourArea'), updatedAt: new Date() };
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
    root.querySelectorAll('[data-desk-i18n-placeholder]').forEach(function (element) {
        element.placeholder = t(element.getAttribute('data-desk-i18n-placeholder'));
    });
    document.querySelectorAll('[data-help-i18n]').forEach(function (element) {
        element.textContent = t(element.getAttribute('data-help-i18n'));
    });
    const helpClose = document.getElementById('farmHelpClose');
    if (helpClose) helpClose.setAttribute('aria-label', t('close'));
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

    const cropSearch = document.getElementById('mandiCropSearch');
    if (cropSearch) {
        cropSearch.addEventListener('input', function () {
            state.mandiQuery = cropSearch.value;
            renderMandi();
        });
    }
    const districtSelect = document.getElementById('mandiDistrict');
    if (districtSelect) {
        districtSelect.addEventListener('change', function () {
            state.mandiDistrict = districtSelect.value;
            renderMandi();
        });
    }

    const help = document.getElementById('farmHelp');
    const helpToggle = document.getElementById('farmHelpToggle');
    const helpPanel = document.getElementById('farmHelpPanel');
    const helpClose = document.getElementById('farmHelpClose');
    const setHelpOpen = function (open) {
        if (!helpToggle || !helpPanel) return;
        helpPanel.hidden = !open;
        helpToggle.setAttribute('aria-expanded', String(open));
        if (open) {
            if (helpClose) helpClose.focus();
        } else if (document.activeElement && helpPanel.contains(document.activeElement)) {
            helpToggle.focus();
        }
    };
    if (helpToggle) helpToggle.addEventListener('click', function () {
        setHelpOpen(helpPanel ? helpPanel.hidden : false);
    });
    if (helpClose) helpClose.addEventListener('click', function () { setHelpOpen(false); });
    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && helpPanel && !helpPanel.hidden) setHelpOpen(false);
    });
    document.addEventListener('click', function (event) {
        if (help && helpPanel && !helpPanel.hidden && !help.contains(event.target)) setHelpOpen(false);
    });

    applyLanguage();
    loadMandi();
    loadForecast(DEFAULT_LOCATION);
    window.addEventListener('damgo:weather-location', function (event) {
        if (event.detail && Number.isFinite(event.detail.latitude) && Number.isFinite(event.detail.longitude)) {
            loadForecast(event.detail);
        }
    });
}
