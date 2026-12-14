// DAMGO CropScan AI — server-side crop image analysis via Google Gemini.
//
// The browser sends the uploaded photo (as a data URL) plus optional crop/context.
// This function calls Gemini with a strict prompt and returns structured JSON.
// The API key is read ONLY from the environment (env var "Damgoo") and never
// reaches the browser.

const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
// If the configured model is retired, try these in order before giving up.
const MODEL_FALLBACKS = ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-flash-latest'];
const GEMINI_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';
const MAX_IMAGE_BYTES = 6 * 1024 * 1024; // ~6 MB after base64 decode guard

const SYSTEM_PROMPT = [
    'You are an agricultural plant-health assistant for Indian farmers.',
    'You will receive a single photo of a crop, leaf or plant.',
    '',
    'Your job is to give an HONEST, careful visual assessment. Correctness matters far more than sounding confident.',
    '',
    'Rules:',
    '1. If the image does not clearly show a plant/crop/leaf, set "confident" to false and explain what to photograph instead.',
    '2. If the photo is too blurry, too dark, too far away, or the symptoms are ambiguous, set "confident" to false.',
    '3. Only name a specific disease/pest/disorder when the visual signs genuinely support it. NEVER invent a diagnosis.',
    '4. Base your answer on what is visible. Do not claim certainty you do not have.',
    '5. Treatments must be safe, general first steps (cultural, physical, and common approved inputs). Do not give precise chemical dosages; tell the farmer to follow the product label and confirm with a local agronomist.',
    '',
    'Common Indian crops to consider: paddy/rice, wheat, maize, cotton, chilli, groundnut, sugarcane, soybean, tomato, potato, onion, pulses (red gram, bengal gram, green gram), sorghum/jowar, pearl millet/bajra, finger millet/ragi, banana, mango.',
    '',
    'Respond with STRICT JSON only (no markdown, no prose) using exactly this shape:',
    '{',
    '  "confident": boolean,        // true only if you can name a likely issue with real visual support',
    '  "crop": string,              // crop name, or "" if unknown',
    '  "issue": string,             // likely disease/pest/deficiency, or "Unable to determine"',
    '  "healthy": boolean,          // true if the plant looks healthy',
    '  "confidence": number,        // 0-100 integer reflecting genuine certainty',
    '  "description": string,       // 1-3 sentences describing what you observed in the image',
    '  "treatments": string[],      // 2-5 safe first-step treatments',
    '  "prevention": string[]       // 2-5 prevention tips for future seasons',
    '  "notes": string              // short note to the farmer; e.g. what photo would help if not confident',
    '}'
].join('\n');

function jsonResponse(statusCode, body) {
    return {
        statusCode,
        headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'no-store',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type'
        },
        body: JSON.stringify(body)
    };
}

function parseDataUrl(dataUrl) {
    if (typeof dataUrl !== 'string') return null;
    const match = /^data:([a-zA-Z0-9.+\/-]+);base64,([\s\S]+)$/.exec(dataUrl.trim());
    if (!match) return null;
    const mimeType = match[1];
    const base64 = match[2];
    if (!/^image\/(jpeg|jpg|png|webp|heic|heif)$/i.test(mimeType)) return null;
    // Approximate decoded size: base64 length * 3/4
    const approxBytes = Math.floor((base64.length * 3) / 4);
    if (approxBytes > MAX_IMAGE_BYTES) return { tooLarge: true, approxBytes };
    return { mimeType, base64 };
}

function extractJson(text) {
    if (typeof text !== 'string') return null;
    // The model may wrap JSON in code fences despite instructions; strip them.
    let cleaned = text.trim();
    cleaned = cleaned.replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
    const first = cleaned.indexOf('{');
    const last = cleaned.lastIndexOf('}');
    if (first === -1 || last === -1 || last <= first) return null;
    try {
        return JSON.parse(cleaned.slice(first, last + 1));
    } catch (error) {
        return null;
    }
}

function sanitize(result) {
    if (!result || typeof result !== 'object') return null;
    const asList = (value) => Array.isArray(value)
        ? value.filter((item) => typeof item === 'string' && item.trim()).map((item) => item.trim()).slice(0, 6)
        : [];
    const confidence = Number(result.confidence);
    return {
        confident: Boolean(result.confident),
        crop: typeof result.crop === 'string' ? result.crop.trim() : '',
        issue: typeof result.issue === 'string' && result.issue.trim() ? result.issue.trim() : 'Unable to determine',
        healthy: Boolean(result.healthy),
        confidence: Number.isFinite(confidence) ? Math.max(0, Math.min(100, Math.round(confidence))) : 0,
        description: typeof result.description === 'string' ? result.description.trim() : '',
        treatments: asList(result.treatments),
        prevention: asList(result.prevention),
        notes: typeof result.notes === 'string' ? result.notes.trim() : ''
    };
}

exports.handler = async function (event) {
    if (event.httpMethod === 'OPTIONS') {
        return jsonResponse(204, {});
    }
    if (event.httpMethod !== 'POST') {
        return jsonResponse(405, { error: 'Method not allowed. Use POST.' });
    }

    const apiKey = process.env.Damgoo || process.env.GEMINI_API_KEY;
    if (!apiKey) {
        return jsonResponse(500, { error: 'Crop analysis is not configured. The "Damgoo" environment variable is missing.' });
    }

    let payload;
    try {
        payload = JSON.parse(event.body || '{}');
    } catch (error) {
        return jsonResponse(400, { error: 'Invalid JSON body.' });
    }

    const image = parseDataUrl(payload.image);
    if (!image) {
        return jsonResponse(400, { error: 'Missing or unsupported image. Send a JPG or PNG data URL.' });
    }
    if (image.tooLarge) {
        return jsonResponse(413, { error: 'Image is too large. Please upload a photo under 5 MB.' });
    }

    const contextLines = [];
    if (payload.crop && typeof payload.crop === 'string') contextLines.push('Farmer-reported crop: ' + payload.crop.slice(0, 60));
    if (payload.location && typeof payload.location === 'string') contextLines.push('Location: ' + payload.location.slice(0, 80));
    if (payload.notes && typeof payload.notes === 'string') contextLines.push('Farmer notes: ' + payload.notes.slice(0, 300));

    const userPrompt = (contextLines.length ? contextLines.join('\n') + '\n\n' : '') +
        'Assess the crop in this photo and return the JSON described.';

    const requestBody = {
        systemInstruction: {
            parts: [{ text: SYSTEM_PROMPT }]
        },
        contents: [
            {
                role: 'user',
                parts: [
                    { text: userPrompt },
                    { inlineData: { mimeType: image.mimeType, data: image.base64 } }
                ]
            }
        ],
        generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 1024,
            responseMimeType: 'application/json'
        }
    };

    // Build the ordered list of models to try: the configured one first, then fallbacks.
    const modelsToTry = [GEMINI_MODEL].concat(MODEL_FALLBACKS).filter(function (model, index, arr) {
        return model && arr.indexOf(model) === index;
    });

    let geminiResponse = null;
    let lastErrorBody = '';
    let lastStatus = 0;
    for (let modelIndex = 0; modelIndex < modelsToTry.length; modelIndex += 1) {
        const model = modelsToTry[modelIndex];
        try {
            const controller = new AbortController();
            const timer = setTimeout(function () { controller.abort(); }, 25000);
            const response = await fetch(
                GEMINI_ENDPOINT + '/' + model + ':generateContent?key=' + encodeURIComponent(apiKey),
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(requestBody),
                    signal: controller.signal
                }
            );
            clearTimeout(timer);
            if (response.status === 404) {
                // Model retired/unknown for this key — try the next one.
                try { lastErrorBody = (await response.text()).slice(0, 500); } catch (error) { lastErrorBody = ''; }
                lastStatus = 404;
                geminiResponse = null;
                continue;
            }
            geminiResponse = response;
            break;
        } catch (error) {
            return jsonResponse(502, { error: 'Could not reach the analysis service. Please try again.' });
        }
    }

    if (!geminiResponse) {
        const debug = event && event.queryStringParameters && event.queryStringParameters.debug === '1';
        return jsonResponse(502, Object.assign(
            { error: 'The analysis service model is unavailable. Please try again shortly.' },
            debug ? { upstreamStatus: lastStatus, upstream: lastErrorBody, modelsTried: modelsToTry } : {}
        ));
    }

    if (!geminiResponse.ok) {
        const status = geminiResponse.status;
        let upstreamDetail = '';
        try {
            const bodyText = await geminiResponse.text();
            upstreamDetail = bodyText.slice(0, 500);
        } catch (error) { /* ignore */ }
        const debug = event && event.queryStringParameters && event.queryStringParameters.debug === '1';
        const debugInfo = debug ? { upstreamStatus: status, upstream: upstreamDetail } : {};
        if (status === 400 || status === 403) {
            return jsonResponse(502, Object.assign({ error: 'The analysis service rejected the request. Please try again.' }, debugInfo));
        }
        if (status === 429) {
            return jsonResponse(429, Object.assign({ error: 'Too many requests right now. Please wait a moment and try again.' }, debugInfo));
        }
        return jsonResponse(502, Object.assign({ error: 'The analysis service is unavailable. Please try again shortly.' }, debugInfo));
    }

    let data;
    try {
        data = await geminiResponse.json();
    } catch (error) {
        return jsonResponse(502, { error: 'The analysis service returned an unreadable response.' });
    }

    const text = data &&
        data.candidates &&
        data.candidates[0] &&
        data.candidates[0].content &&
        Array.isArray(data.candidates[0].content.parts)
        ? data.candidates[0].content.parts.map((part) => part.text || '').join('')
        : '';

    const parsed = extractJson(text);
    const result = sanitize(parsed);
    if (!result) {
        return jsonResponse(502, {
            error: 'The analysis service did not return a usable result. Please try again.'
        });
    }

    return jsonResponse(200, { result: result });
};
