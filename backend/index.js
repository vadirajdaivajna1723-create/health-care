import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenerativeAI } from '@google/generative-ai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const RAW_GEMINI_KEY = process.env.GEMINI_API_KEY?.trim() || '';
const GEMINI_KEY_IS_URL = /^https?:\/\//i.test(RAW_GEMINI_KEY);
const GEMINI_KEY_IS_OPENAI = /^sk-/i.test(RAW_GEMINI_KEY);
const GEMINI_API_KEY = GEMINI_KEY_IS_URL || GEMINI_KEY_IS_OPENAI ? '' : RAW_GEMINI_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-flash-lite-latest';
const GEMINI_FALLBACK_MODELS = Array.from(
  new Set([
    GEMINI_MODEL,
    'gemini-flash-lite-latest',
    'gemini-3.5-flash-lite',
    'gemini-3-flash-preview',
    'gemini-flash-latest',
  ])
);
const OPENAI_API_KEY =
  process.env.OPENAI_API_KEY?.trim() || (GEMINI_KEY_IS_OPENAI ? RAW_GEMINI_KEY : '');
const OPENAI_MODEL = process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini';
const OPENFDA_API_KEY = process.env.OPENFDA_API_KEY?.trim() || '';
const GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY?.trim() || '';
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN?.trim() || 'http://localhost:5173';

const genAI = GEMINI_API_KEY ? new GoogleGenerativeAI(GEMINI_API_KEY) : null;
const AI_CONFIGURED = Boolean(genAI || OPENAI_API_KEY);
const AI_PROVIDER = genAI ? 'gemini' : OPENAI_API_KEY ? 'openai' : null;

function withTimeout(promise, ms, label = 'Request') {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => {
        const err = new Error(`${label} timed out after ${ms}ms`);
        err.status = 504;
        reject(err);
      }, ms)
    ),
  ]);
}

function classifyAiError(err) {
  const msg = String(err?.message || '');
  const status = err?.status || (msg.match(/\[(\d{3})\s*\]/)?.[1] ? Number(msg.match(/\[(\d{3})\s*\]/)[1]) : 500);

  if (status === 400 && msg.includes('API_KEY_INVALID')) {
    return {
      status: 401,
      retryable: false,
      userMessage: 'Your Gemini API key is invalid. Check GEMINI_API_KEY in backend/.env and restart.',
    };
  }
  if (status === 401 || status === 403) {
    return {
      status: 401,
      retryable: false,
      userMessage: 'AI authentication failed. Verify your API key permissions in backend/.env.',
    };
  }
  if (status === 429) {
    return {
      status: 429,
      retryable: true,
      userMessage: 'AI rate limit or quota reached. Please wait a moment or check your billing/quota.',
    };
  }
  if (status === 404) {
    return {
      status: 502,
      retryable: true,
      userMessage: 'Configured AI model is unavailable on this API version.',
    };
  }
  if (status === 503 || status === 502 || status === 504) {
    return {
      status: 503,
      retryable: true,
      userMessage: 'The AI model is temporarily experiencing high demand. Please try again in a few seconds.',
    };
  }
  return {
    status: 502,
    retryable: false,
    userMessage: 'Unable to reach AI service right now. Please check server logs and network access.',
  };
}

async function generateAiChatReply({ systemInstruction, history = [], userMessage }) {
  const safeHistory = Array.isArray(history)
    ? history
        .slice(-8)
        .filter((h) => h && typeof h.content === 'string' && h.content.trim())
    : [];

  if (genAI) {
    let lastErr = null;
    for (const modelName of GEMINI_FALLBACK_MODELS) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName, systemInstruction });
        const chat = model.startChat({
          history: safeHistory.map((h) => ({
            role: h.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: h.content.slice(0, 2000) }],
          })),
        });
        const result = await withTimeout(
          chat.sendMessage(userMessage.slice(0, 2000)),
          12000,
          `Gemini ${modelName}`
        );
        const text = result.response.text()?.trim();
        if (!text) throw new Error('Empty response returned by Gemini.');
        return { reply: text, modelUsed: modelName };
      } catch (err) {
        lastErr = err;
        const info = classifyAiError(err);
        console.warn(`[AI Chat] Gemini model "${modelName}" failed (${info.status}): ${err.message}`);
        if (!info.retryable) throw err;
      }
    }
    throw lastErr;
  }

  if (OPENAI_API_KEY) {
    const messages = [
      { role: 'system', content: systemInstruction },
      ...safeHistory.map((h) => ({
        role: h.role === 'assistant' ? 'assistant' : 'user',
        content: h.content.slice(0, 2000),
      })),
      { role: 'user', content: userMessage.slice(0, 2000) },
    ];
    const data = await fetchJsonWithTimeout(
      'https://api.openai.com/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: OPENAI_MODEL,
          messages,
          temperature: 0.4,
        }),
      },
      20000
    );
    const text = data?.choices?.[0]?.message?.content?.trim() || '';
    if (!text) throw new Error('Empty response returned by OpenAI.');
    return { reply: text, modelUsed: OPENAI_MODEL };
  }

  throw new Error('No AI provider configured.');
}

async function generateAiVisionOcr({ prompt, mimeType, base64Data }) {
  if (genAI) {
    let lastErr = null;
    for (const modelName of GEMINI_FALLBACK_MODELS) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await withTimeout(
          model.generateContent([
            prompt,
            {
              inlineData: {
                mimeType,
                data: base64Data,
              },
            },
          ]),
          15000,
          `Gemini Vision ${modelName}`
        );
        const text = result.response.text()?.trim();
        if (!text) throw new Error('Empty vision response returned by Gemini.');
        return text;
      } catch (err) {
        lastErr = err;
        const info = classifyAiError(err);
        console.warn(`[AI Vision] Gemini model "${modelName}" failed (${info.status}): ${err.message}`);
        if (!info.retryable) throw err;
      }
    }
    throw lastErr;
  }

  if (OPENAI_API_KEY) {
    const data = await fetchJsonWithTimeout(
      'https://api.openai.com/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: OPENAI_MODEL,
          messages: [
            {
              role: 'user',
              content: [
                { type: 'text', text: prompt },
                {
                  type: 'image_url',
                  image_url: { url: `data:${mimeType};base64,${base64Data}` },
                },
              ],
            },
          ],
          temperature: 0.1,
        }),
      },
      25000
    );
    return data?.choices?.[0]?.message?.content?.trim() || '';
  }

  throw new Error('No AI vision provider configured.');
}

const allowedOrigins = ALLOWED_ORIGIN.split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.set('trust proxy', 1);
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);
const corsOptions = {
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    const clean = origin.replace(/\/+$/, '');
    if (
      allowedOrigins.includes('*') ||
      allowedOrigins.includes(clean) ||
      clean === 'http://localhost:5173' ||
      clean === 'http://127.0.0.1:5173' ||
      /^https:\/\/([a-z0-9-]+\.)+vercel\.app$/i.test(clean)
    ) {
      return callback(null, true);
    }
    console.warn(`[CORS Blocked] Origin: ${origin} | Allowed: ${allowedOrigins.join(', ')}`);
    return callback(new Error(`Origin ${origin} not allowed by CORS`));
  },
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: false,
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(express.json({ limit: '10mb' }));

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 80,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a moment and try again.' },
});
app.use('/api', apiLimiter);

// ---------------------------------------------------------------------------
// In-memory TTL cache for external API responses
// ---------------------------------------------------------------------------
const responseCache = new Map();
function getCache(key) {
  const entry = responseCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    responseCache.delete(key);
    return null;
  }
  return entry.data;
}
function setCache(key, data, ttlMs = 5 * 60 * 1000) {
  if (responseCache.size > 300) {
    const oldestKey = responseCache.keys().next().value;
    responseCache.delete(oldestKey);
  }
  responseCache.set(key, { data, expiresAt: Date.now() + ttlMs });
}

// ---------------------------------------------------------------------------
// Helpers to normalize OpenFDA verified drug label records
// ---------------------------------------------------------------------------
function firstText(arr) {
  if (!Array.isArray(arr) || arr.length === 0) return '';
  return String(arr[0]).replace(/\s+/g, ' ').trim();
}

function joinList(arr) {
  if (!Array.isArray(arr) || arr.length === 0) return [];
  return arr
    .flatMap((v) => String(v).split(/[;,]\s*/))
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 12);
}

function inferRxStatus(openfda = {}) {
  const productType = firstText(openfda.product_type).toUpperCase();
  if (productType.includes('PRESCRIPTION')) return 'rx';
  if (productType.includes('OTC')) return 'otc';
  return 'unknown';
}

function inferCategory(record) {
  const openfda = record.openfda || {};
  const pharmClass =
    firstText(openfda.pharm_class_epc) ||
    firstText(openfda.pharm_class_moa) ||
    firstText(openfda.pharm_class_cs) ||
    '';
  if (pharmClass) return pharmClass.replace(/\[.*?\]/g, '').trim();

  const text = `${firstText(record.purpose)} ${firstText(record.indications_and_usage)}`.toLowerCase();
  if (text.includes('pain') || text.includes('fever') || text.includes('analgesic') || text.includes('antipyretic'))
    return 'Pain & Fever Relief';
  if (text.includes('antibiotic') || text.includes('bacterial infection')) return 'Antibiotic';
  if (text.includes('allergy') || text.includes('antihistamine') || text.includes('sneezing')) return 'Allergy & Antihistamine';
  if (text.includes('diabetes') || text.includes('blood sugar') || text.includes('glucose')) return 'Diabetes Care';
  if (text.includes('blood pressure') || text.includes('hypertension')) return 'Cardiovascular';
  if (text.includes('cough') || text.includes('cold') || text.includes('nasal')) return 'Cold & Respiratory';
  if (text.includes('acid') || text.includes('heartburn') || text.includes('stomach')) return 'Digestive Care';
  if (text.includes('vitamin') || text.includes('supplement')) return 'Vitamins & Supplements';
  return firstText(openfda.product_type) || 'General Medicine';
}

function normalizeOpenFdaLabel(record) {
  const openfda = record.openfda || {};
  const brandName = firstText(openfda.brand_name) || firstText(openfda.generic_name) || 'Unnamed Label';
  const genericName = firstText(openfda.generic_name) || firstText(openfda.substance_name) || '';
  const setId = record.set_id || record.id || '';
  const rxnormList = Array.isArray(openfda.rxcui) ? openfda.rxcui.slice(0, 5) : [];

  const uses = firstText(record.indications_and_usage) || firstText(record.purpose) || '';
  const activeIngredients = joinList(record.active_ingredient).length
    ? joinList(record.active_ingredient)
    : joinList(openfda.substance_name);

  const warnings = [
    firstText(record.boxed_warning),
    firstText(record.warnings_and_cautions),
    firstText(record.warnings),
    firstText(record.do_not_use),
  ]
    .filter(Boolean)
    .join('\n\n');

  const precautions = [
    firstText(record.precautions),
    firstText(record.general_precautions),
    firstText(record.ask_doctor),
    firstText(record.ask_doctor_or_pharmacist),
    firstText(record.when_using),
    firstText(record.pregnancy_or_breast_feeding),
  ]
    .filter(Boolean)
    .join('\n\n');

  const sideEffects = [firstText(record.adverse_reactions), firstText(record.stop_use)]
    .filter(Boolean)
    .join('\n\n');

  const references = [];
  if (setId) {
    references.push({
      label: 'DailyMed Official Label (NIH NLM)',
      url: `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${encodeURIComponent(setId)}`,
    });
  }
  references.push({
    label: 'U.S. FDA OpenFDA Drug Label API',
    url: 'https://open.fda.gov/apis/drug/label/',
  });
  if (rxnormList[0]) {
    references.push({
      label: `NIH RxNorm Concept (${rxnormList[0]})`,
      url: `https://rxnav.nlm.nih.gov/REST/rxcui/${encodeURIComponent(rxnormList[0])}/properties.json`,
    });
  }

  return {
    id: record.id || setId || encodeURIComponent(`${brandName}-${genericName}`),
    setId,
    name: brandName,
    brandName,
    genericName,
    activeIngredients,
    category: inferCategory(record),
    routes: joinList(openfda.route),
    uses,
    precautions,
    sideEffects,
    warnings,
    dosage: firstText(record.dosage_and_administration),
    storage: firstText(record.storage_and_handling),
    manufacturer: firstText(openfda.manufacturer_name),
    rxStatus: inferRxStatus(openfda),
    productType: firstText(openfda.product_type),
    effectiveTime: record.effective_time || '',
    rxcui: rxnormList,
    ndc: Array.isArray(openfda.product_ndc) ? openfda.product_ndc.slice(0, 5) : [],
    references,
    source: 'OpenFDA Drug Label',
    verifiedSource: true,
  };
}

function escapeOpenFdaTerm(term) {
  return term.replace(/["\\:()[\]{}]/g, ' ').replace(/\s+/g, ' ').trim();
}

function buildOpenFdaUrl(searchQuery, limit = 12) {
  const params = new URLSearchParams();
  params.set('search', searchQuery);
  params.set('limit', String(limit));
  if (OPENFDA_API_KEY) params.set('api_key', OPENFDA_API_KEY);
  return `https://api.fda.gov/drug/label.json?${params.toString()}`;
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) {
      const err = new Error(`Upstream HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------------------
// 1. Health & Integration Status
// ---------------------------------------------------------------------------
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'MediCare AI Secure Backend',
    timestamp: new Date().toISOString(),
    integrations: {
      gemini: AI_CONFIGURED,
      aiProvider: AI_PROVIDER,
      geminiModel: genAI ? GEMINI_MODEL : OPENAI_API_KEY ? OPENAI_MODEL : null,
      geminiKeyWarning: GEMINI_KEY_IS_URL
        ? 'GEMINI_API_KEY appears to be a URL instead of a secret API key.'
        : null,
      openfda: true,
      openfdaApiKey: Boolean(OPENFDA_API_KEY),
      rxnorm: true,
      googleMaps: Boolean(GOOGLE_MAPS_API_KEY),
      osmFallback: true,
    },
  });
});

// ---------------------------------------------------------------------------
// 2. Verified Medicine Database Search (OpenFDA + NIH RxNorm)
// ---------------------------------------------------------------------------
app.get('/api/medicines/search', async (req, res) => {
  const rawQuery = String(req.query.q || '').trim();
  const category = String(req.query.category || '').trim();
  const limit = Math.min(Math.max(Number(req.query.limit) || 12, 1), 24);

  if (!rawQuery && (!category || category === 'All')) {
    return res.json({
      query: '',
      source: 'OpenFDA Drug Label API & NIH RxNorm',
      results: [],
      message: 'Enter a medicine name, generic name, brand name, or active ingredient to query verified records.',
    });
  }

  const safeQ = escapeOpenFdaTerm(rawQuery);
  const cacheKey = `med_search:${safeQ.toLowerCase()}:${category.toLowerCase()}:${limit}`;
  const cached = getCache(cacheKey);
  if (cached) return res.json(cached);

  const clauses = [];
  if (safeQ) {
    clauses.push(
      `(openfda.brand_name:"${safeQ}"+openfda.generic_name:"${safeQ}"+openfda.substance_name:"${safeQ}")`
    );
  }
  if (category && category !== 'All') {
    const safeCat = escapeOpenFdaTerm(category);
    clauses.push(`(openfda.pharm_class_epc:"${safeCat}"+purpose:"${safeCat}"+indications_and_usage:"${safeCat}")`);
  }

  const strictQuery = clauses.join('+AND+');
  let rawResults = [];
  const sourceNote = 'OpenFDA Official Drug Label API';

  try {
    const data = await fetchJsonWithTimeout(buildOpenFdaUrl(strictQuery, limit));
    rawResults = Array.isArray(data.results) ? data.results : [];
  } catch (err) {
    if (safeQ) {
      const token = safeQ.split(' ')[0];
      const broadQuery = `(openfda.brand_name:${token}*+openfda.generic_name:${token}*+openfda.substance_name:${token}*)`;
      try {
        const data2 = await fetchJsonWithTimeout(buildOpenFdaUrl(broadQuery, limit));
        rawResults = Array.isArray(data2.results) ? data2.results : [];
      } catch (err2) {
        if (err2.status !== 404) {
          console.warn('OpenFDA broad query error:', err2.message);
        }
      }
    } else if (err.status !== 404) {
      console.warn('OpenFDA query error:', err.message);
    }
  }

  const seen = new Set();
  const normalized = [];
  for (const r of rawResults) {
    const item = normalizeOpenFdaLabel(r);
    const dedupeKey = `${item.brandName.toLowerCase()}|${item.genericName.toLowerCase()}|${item.manufacturer.toLowerCase()}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    normalized.push(item);
  }

  let rxnormSuggestions = [];
  if (safeQ) {
    try {
      const rxUrl = `https://rxnav.nlm.nih.gov/REST/approximateTerm.json?term=${encodeURIComponent(safeQ)}&maxEntries=5`;
      const rxData = await fetchJsonWithTimeout(rxUrl, {}, 6000);
      const candidates = rxData?.approximateGroup?.candidate || [];
      rxnormSuggestions = Array.from(new Set(candidates.map((c) => c.name || '').filter(Boolean))).slice(0, 5);
    } catch {
      // Optional enrichment
    }
  }

  const payload = {
    query: rawQuery,
    category: category || 'All',
    totalReturned: normalized.length,
    source: sourceNote,
    rxnormSuggestions,
    results: normalized,
  };
  setCache(cacheKey, payload, 5 * 60 * 1000);
  res.json(payload);
});

app.get('/api/medicines/detail/:id', async (req, res) => {
  const id = String(req.params.id || '').trim();
  if (!id) return res.status(400).json({ error: 'Medicine ID is required.' });

  const cacheKey = `med_detail:${id}`;
  const cached = getCache(cacheKey);
  if (cached) return res.json(cached);

  const safeId = escapeOpenFdaTerm(id);
  let record = null;

  for (const field of ['id', 'set_id']) {
    try {
      const data = await fetchJsonWithTimeout(buildOpenFdaUrl(`${field}:"${safeId}"`, 1));
      if (Array.isArray(data.results) && data.results.length > 0) {
        record = normalizeOpenFdaLabel(data.results[0]);
        break;
      }
    } catch {
      // Try next field
    }
  }

  if (!record) {
    return res.status(404).json({
      error: 'No verified drug label found for this identifier in OpenFDA.',
    });
  }

  let related = [];
  if (record.genericName) {
    const genericToken = escapeOpenFdaTerm(record.genericName.split(',')[0]);
    try {
      const relData = await fetchJsonWithTimeout(buildOpenFdaUrl(`openfda.generic_name:"${genericToken}"`, 6));
      const seen = new Set([record.id]);
      for (const r of relData.results || []) {
        const norm = normalizeOpenFdaLabel(r);
        if (seen.has(norm.id)) continue;
        if (norm.brandName.toLowerCase() === record.brandName.toLowerCase() && norm.manufacturer === record.manufacturer) {
          continue;
        }
        seen.add(norm.id);
        related.push({
          id: norm.id,
          brandName: norm.brandName,
          genericName: norm.genericName,
          manufacturer: norm.manufacturer,
          rxStatus: norm.rxStatus,
          category: norm.category,
        });
        if (related.length >= 4) break;
      }
    } catch {
      // Non-critical
    }
  }

  const payload = { medicine: record, related };
  setCache(cacheKey, payload, 15 * 60 * 1000);
  res.json(payload);
});

// ---------------------------------------------------------------------------
// 3. Google Gemini AI Health Assistant
// ---------------------------------------------------------------------------
app.post('/api/ai/health-assistant', async (req, res) => {
  const { message, history = [], language = 'en' } = req.body || {};
  const userMessage = String(message || '').trim();
  if (!userMessage) {
    return res.status(400).json({ error: 'Please enter a health question or concern.' });
  }

  if (!AI_CONFIGURED) {
    const isKn = language === 'kn';
    return res.json({
      configured: false,
      reply: isKn
        ? 'ಸರ್ವರ್‌ನಲ್ಲಿ `GEMINI_API_KEY` ಇನ್ನೂ ಸೆಟ್ ಮಾಡಲಾಗಿಲ್ಲ. ಅದನ್ನು `.env` ಫೈಲ್‌ನಲ್ಲಿ ಸೇರಿಸಿ ಸರ್ವರ್ ರೀಸ್ಟಾರ್ಟ್ ಮಾಡಿದ ನಂತರ ನೈಜ AI ಆರೋಗ್ಯ ಸಹಾಯಕ ಸಕ್ರಿಯಗೊಳ್ಳುತ್ತದೆ.\n\n**ಸುರಕ್ಷತಾ ಮಾರ್ಗದರ್ಶನ:**\n- ಈ ವ್ಯವಸ್ಥೆ ರೋಗನಿರ್ಣಯ ಮಾಡುವುದಿಲ್ಲ ಅಥವಾ ಔಷಧಿಯನ್ನು ಸೂಚಿಸುವುದಿಲ್ಲ.\n- ಎದೆ ನೋವು, ಉಸಿರಾಟದ ತೊಂದರೆ, ತೀವ್ರ ರಕ್ತಸ್ರಾವ, ಹಠಾತ್ ದೌರ್ಬಲ್ಯ ಅಥವಾ ಪ್ರಜ್ಞೆ ತಪ್ಪಿದರೆ ತಕ್ಷಣ **112 / 108** ಗೆ ಕರೆ ಮಾಡಿ.\n- ನಿರಂತರ ಅಥವಾ ಹೆಚ್ಚಾಗುತ್ತಿರುವ ಲಕ್ಷಣಗಳಿಗಾಗಿ ಅರ್ಹ ವೈದ್ಯರನ್ನು ಭೇಟಿ ಮಾಡಿ.'
        : 'Add a valid `GEMINI_API_KEY` (starting with `AIza...`) to `.env` on the server and restart to enable live AI guidance.\n\n**General Safety Reminder:**\n- MediCare AI never diagnoses medical conditions with certainty or prescribes medicines.\n- Seek **immediate emergency care (112 / 108)** for chest pain, severe shortness of breath, sudden weakness/numbness, heavy bleeding, seizures, or severe allergic reactions.\n- For persistent or worsening symptoms, consult a licensed physician or visit a nearby clinic using the **Nearby Doctors** module.',
    });
  }

  try {
    const langInstruction =
      language === 'kn'
        ? 'Respond clearly in Kannada (ಕನ್ನಡ) using simple, empathetic, everyday language. Keep medical drug names in English alongside Kannada explanations when helpful.'
        : 'Respond clearly in English using simple, empathetic, structured language.';

    const systemInstruction = `You are MediCare AI, a careful, trustworthy healthcare information assistant.
Rules you MUST always follow:
1. ${langInstruction}
2. NEVER diagnose diseases with certainty or tell the user they definitely have a specific condition.
3. NEVER independently prescribe medicines, dosages, or tell the user to start/stop prescription drugs.
4. Explain common symptoms and possible general explanations in plain language.
5. Suggest appropriate medical care pathways (self-care basics when mild, pharmacist, primary doctor, specialist, or emergency care).
6. Clearly state warning signs (red flags) when urgent professional medical attention is necessary.
7. Keep responses concise, well-formatted with bullet points, and easy to read.`;

    const { reply, modelUsed } = await generateAiChatReply({ systemInstruction, history, userMessage });
    res.json({ configured: true, provider: AI_PROVIDER, model: modelUsed, reply });
  } catch (err) {
    const info = classifyAiError(err);
    console.error(`[Health Assistant Error] (${info.status}):`, err.message);
    res.status(info.status).json({ error: info.userMessage });
  }
});

// ---------------------------------------------------------------------------
// 4. Google Gemini AI Medicine Chatbot
// ---------------------------------------------------------------------------
app.post('/api/ai/medicine-chat', async (req, res) => {
  const { message, history = [], language = 'en' } = req.body || {};
  const userMessage = String(message || '').trim();
  if (!userMessage) {
    return res.status(400).json({ error: 'Please enter a medicine question.' });
  }

  if (!AI_CONFIGURED) {
    const isKn = language === 'kn';
    return res.json({
      configured: false,
      reply: isKn
        ? 'ಸರ್ವರ್‌ನಲ್ಲಿ `GEMINI_API_KEY` ಇನ್ನೂ ಸೆಟ್ ಮಾಡಲಾಗಿಲ್ಲ. ನೇರ AI ಔಷಧ ಚಾಟ್‌ಬಾಟ್ ಬಳಸಲು `.env` ನಲ್ಲಿ API ಕೀ ಸೇರಿಸಿ.\n\nಈ ನಡುವೆ ನೀವು **ಔಷಧ ಮಾಹಿತಿ ಕೋಶ** ವಿಭಾಗದಲ್ಲಿ OpenFDA ಮತ್ತು NIH RxNorm ಮೂಲಗಳಿಂದ ಪರಿಶೀಲಿತ ಔಷಧ ಲೇಬಲ್‌ಗಳನ್ನು ಹುಡುಕಬಹುದು.'
        : 'Live AI chat requires a valid `GEMINI_API_KEY` in the server `.env` file.\n\nIn the meantime, you can look up official, verified drug labels directly in the **Medicine Database** module powered by OpenFDA and NIH RxNorm.',
    });
  }

  try {
    const langInstruction =
      language === 'kn'
        ? 'Respond clearly in Kannada (ಕನ್ನಡ), keeping medicine brand/generic names in English when appropriate for safety.'
        : 'Respond clearly in English.';

    const systemInstruction = `You are MediCare AI Medicine Chatbot, focused on medication literacy and safe medicine use.
Rules you MUST always follow:
1. ${langInstruction}
2. Explain general facts about active ingredients, brand vs generic names, storage, reading labels, common side effects, and precautions.
3. NEVER independently prescribe a medicine, recommend starting/stopping a prescription drug, or calculate personalized patient dosages.
4. Encourage checking the physical package insert, the verified Medicine Database module, and consulting a licensed pharmacist or doctor.
5. Mention serious allergic or overdose red-flag warnings when relevant.`;

    const { reply, modelUsed } = await generateAiChatReply({ systemInstruction, history, userMessage });
    res.json({ configured: true, provider: AI_PROVIDER, model: modelUsed, reply });
  } catch (err) {
    const info = classifyAiError(err);
    console.error(`[Medicine Chatbot Error] (${info.status}):`, err.message);
    res.status(info.status).json({ error: info.userMessage });
  }
});

// ---------------------------------------------------------------------------
// 5. AI Medicine Packaging Photo Scanner (Gemini Vision + OpenFDA Verification)
// ---------------------------------------------------------------------------
app.post('/api/ai/scan-medicine', async (req, res) => {
  const { imageBase64, mimeType = 'image/jpeg' } = req.body || {};
  if (!imageBase64 || typeof imageBase64 !== 'string') {
    return res.status(400).json({ error: 'An image is required for scanning.' });
  }

  if (!AI_CONFIGURED) {
    return res.json({
      configured: false,
      unverified: true,
      clarity: 'unclear',
      message:
        'AI Vision scanning requires a valid `GEMINI_API_KEY` or `OPENAI_API_KEY` on the backend server. Configure it in `.env` or use the Manual Label Verification search below to check the text printed on your medicine package against OpenFDA.',
      extracted: null,
      matches: [],
    });
  }

  const base64Data = imageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');

  try {
    const prompt = `You are a careful medicine packaging OCR reader for a healthcare safety app.
Examine the provided image of a medicine box, blister strip, or bottle label.

STRICT SAFETY RULES:
- Read ONLY text that is genuinely, clearly visible in the image.
- NEVER guess, infer, or invent a medicine name, generic name, strength, ingredient, or manufacturer.
- If the image is blurry, dark, too far away, obstructed, glared, or not a medicine package, set "clarity" to "unclear" and leave unreadable fields as empty strings "".
- Return ONLY valid JSON (no markdown fences, no extra prose) with this exact schema:
{
  "clarity": "clear" | "partial" | "unclear",
  "reason": "short explanation of image clarity or why unreadable",
  "brandName": "",
  "genericName": "",
  "strength": "",
  "activeIngredients": [],
  "manufacturer": "",
  "rawVisibleText": ""
}`;

    const rawText = await generateAiVisionOcr({ prompt, mimeType, base64Data });
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    let parsed = {
      clarity: 'unclear',
      reason: 'Could not reliably parse OCR output.',
      brandName: '',
      genericName: '',
      strength: '',
      activeIngredients: [],
      manufacturer: '',
      rawVisibleText: '',
    };

    if (jsonMatch) {
      try {
        const obj = JSON.parse(jsonMatch[0]);
        parsed = {
          clarity: ['clear', 'partial', 'unclear'].includes(obj.clarity) ? obj.clarity : 'unclear',
          reason: String(obj.reason || ''),
          brandName: String(obj.brandName || '').trim(),
          genericName: String(obj.genericName || '').trim(),
          strength: String(obj.strength || '').trim(),
          activeIngredients: Array.isArray(obj.activeIngredients)
            ? obj.activeIngredients.map((s) => String(s).trim()).filter(Boolean)
            : [],
          manufacturer: String(obj.manufacturer || '').trim(),
          rawVisibleText: String(obj.rawVisibleText || '').trim(),
        };
      } catch {
        // Leave as unclear
      }
    }

    const searchCandidate = parsed.genericName || parsed.brandName || parsed.activeIngredients[0] || '';
    if (parsed.clarity === 'unclear' || !searchCandidate) {
      return res.json({
        configured: true,
        unverified: true,
        clarity: 'unclear',
        reason:
          parsed.reason ||
          'The packaging text was not sufficiently legible to identify safely. Please upload a clearer photo.',
        extracted: parsed,
        matches: [],
      });
    }

    let matches = [];
    const safeCandidate = escapeOpenFdaTerm(searchCandidate);
    try {
      const fdaData = await fetchJsonWithTimeout(
        buildOpenFdaUrl(
          `(openfda.generic_name:"${safeCandidate}"+openfda.brand_name:"${safeCandidate}"+openfda.substance_name:"${safeCandidate}")`,
          5
        )
      );
      matches = (fdaData.results || []).map(normalizeOpenFdaLabel);
    } catch {
      // No exact OpenFDA match found
    }

    res.json({
      configured: true,
      unverified: true,
      clarity: parsed.clarity,
      reason: parsed.reason,
      extracted: parsed,
      searchCandidate,
      matches,
    });
  } catch (err) {
    const info = classifyAiError(err);
    console.error(`[Vision Scan Error] (${info.status}):`, err.message);
    res.status(info.status).json({ error: info.userMessage });
  }
});

// ---------------------------------------------------------------------------
// 6. Nearby Healthcare Facilities (Google Places API -> Overpass OSM fallback)
// ---------------------------------------------------------------------------
function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

app.get('/api/maps/nearby', async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  const type = String(req.query.type || 'hospital');
  const radius = Math.min(Math.max(Number(req.query.radius) || 5000, 1000), 25000);
  const specialty = String(req.query.specialty || '').trim();

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return res.status(400).json({ error: 'Valid latitude and longitude are required.' });
  }

  const cacheKey = `nearby:${lat.toFixed(3)}:${lng.toFixed(3)}:${type}:${radius}:${specialty.toLowerCase()}`;
  const cached = getCache(cacheKey);
  if (cached) return res.json(cached);

  if (GOOGLE_MAPS_API_KEY) {
    try {
      const params = new URLSearchParams({
        location: `${lat},${lng}`,
        radius: String(radius),
        type: type === 'doctor' ? 'doctor' : type === 'pharmacy' ? 'pharmacy' : 'hospital',
        key: GOOGLE_MAPS_API_KEY,
      });
      if (specialty && specialty !== 'All') params.set('keyword', specialty);

      const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?${params.toString()}`;
      const data = await fetchJsonWithTimeout(url, {}, 9000);

      if (data.status === 'OK' || data.status === 'ZERO_RESULTS') {
        const places = (data.results || [])
          .map((p) => {
            const pLat = p.geometry?.location?.lat;
            const pLng = p.geometry?.location?.lng;
            return {
              id: p.place_id,
              name: p.name,
              type,
              address: p.vicinity || '',
              lat: pLat,
              lng: pLng,
              distanceKm:
                Number.isFinite(pLat) && Number.isFinite(pLng)
                  ? Number(haversineKm(lat, lng, pLat, pLng).toFixed(2))
                  : null,
              rating: p.rating || null,
              userRatingsTotal: p.user_ratings_total || null,
              openNow: p.opening_hours?.open_now ?? null,
              phone: '',
              emergency: type === 'hospital',
              source: 'Google Places API',
            };
          })
          .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999))
          .slice(0, 20);

        const payload = { source: 'google_maps', total: places.length, places };
        setCache(cacheKey, payload, 10 * 60 * 1000);
        return res.json(payload);
      }
    } catch (err) {
      console.warn('Google Places lookup failed, using OpenStreetMap fallback:', err.message);
    }
  }

  const osmHeaders = {
    'User-Agent': 'MediCareAI/1.0 (healthcare-assistant)',
    Accept: 'application/json',
  };

  let places = [];
  let osmSource = 'osm';

  // 1) Try Overpass API with proper headers
  try {
    const amenityFilter =
      type === 'doctor'
        ? `node["amenity"~"doctors|clinic"](around:${radius},${lat},${lng});way["amenity"~"doctors|clinic"](around:${radius},${lat},${lng});`
        : type === 'pharmacy'
        ? `node["amenity"="pharmacy"](around:${radius},${lat},${lng});`
        : `node["amenity"="hospital"](around:${radius},${lat},${lng});way["amenity"="hospital"](around:${radius},${lat},${lng});`;

    const overpassQuery = `[out:json][timeout:8];(${amenityFilter});out center 25;`;
    const osmData = await fetchJsonWithTimeout(
      'https://overpass-api.de/api/interpreter',
      {
        method: 'POST',
        headers: {
          ...osmHeaders,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: `data=${encodeURIComponent(overpassQuery)}`,
      },
      8500
    );

    const seen = new Set();
    places = (osmData.elements || [])
      .map((el) => {
        const pLat = el.lat ?? el.center?.lat;
        const pLng = el.lon ?? el.center?.lon;
        const tags = el.tags || {};
        const name = tags.name || tags['name:en'] || '';
        if (!name || !Number.isFinite(pLat) || !Number.isFinite(pLng)) return null;
        const key = `${name.toLowerCase()}-${pLat.toFixed(3)}-${pLng.toFixed(3)}`;
        if (seen.has(key)) return null;
        seen.add(key);

        const addressParts = [
          tags['addr:housenumber'],
          tags['addr:street'],
          tags['addr:suburb'],
          tags['addr:city'],
        ].filter(Boolean);

        return {
          id: `osm_${el.type}_${el.id}`,
          name,
          type: tags.amenity || type,
          specialty: tags['healthcare:speciality'] || tags.healthcare || '',
          address: addressParts.join(', ') || tags.description || '',
          lat: pLat,
          lng: pLng,
          distanceKm: Number(haversineKm(lat, lng, pLat, pLng).toFixed(2)),
          phone: tags.phone || tags['contact:phone'] || '',
          website: tags.website || tags['contact:website'] || '',
          openingHours: tags.opening_hours || '',
          emergency: tags.emergency === 'yes' || tags.amenity === 'hospital',
          source: 'OpenStreetMap',
        };
      })
      .filter(Boolean);
  } catch (err) {
    console.warn('Overpass OSM lookup failed, switching to Nominatim fallback:', err.message);
  }

  // 2) Fallback to OpenStreetMap Nominatim bounded search if Overpass returned empty or failed
  if (places.length === 0) {
    try {
      const latDelta = Math.max(radius / 111000, 0.04);
      const lngDelta = Math.max(radius / (111000 * Math.max(Math.cos((lat * Math.PI) / 180), 0.2)), 0.04);
      const viewbox = `${(lng - lngDelta).toFixed(5)},${(lat + latDelta).toFixed(5)},${(lng + lngDelta).toFixed(5)},${(lat - latDelta).toFixed(5)}`;

      const queries =
        type === 'doctor'
          ? ['clinic', 'doctor']
          : type === 'pharmacy'
          ? ['pharmacy']
          : ['hospital'];

      const nomResults = [];
      for (const q of queries) {
        const searchTerm = specialty && specialty !== 'All' ? `${specialty} ${q}` : q;
        const nomUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
          searchTerm
        )}&format=json&addressdetails=1&extratags=1&viewbox=${encodeURIComponent(viewbox)}&bounded=1&limit=20`;
        const rows = await fetchJsonWithTimeout(nomUrl, { headers: osmHeaders }, 8000);
        if (Array.isArray(rows)) nomResults.push(...rows);
      }

      const seen = new Set();
      places = nomResults
        .map((item) => {
          const pLat = Number(item.lat);
          const pLng = Number(item.lon);
          const name = item.name || item.display_name?.split(',')[0]?.trim() || '';
          if (!name || !Number.isFinite(pLat) || !Number.isFinite(pLng)) return null;
          const dist = Number(haversineKm(lat, lng, pLat, pLng).toFixed(2));
          if (dist > radius / 1000 + 2) return null;
          const key = `${name.toLowerCase()}-${pLat.toFixed(3)}-${pLng.toFixed(3)}`;
          if (seen.has(key)) return null;
          seen.add(key);

          return {
            id: `nom_${item.osm_type || 'n'}_${item.osm_id || key}`,
            name,
            type: item.type || type,
            specialty: item.extratags?.['healthcare:speciality'] || '',
            address: item.display_name || '',
            lat: pLat,
            lng: pLng,
            distanceKm: dist,
            phone: item.extratags?.phone || item.extratags?.['contact:phone'] || '',
            website: item.extratags?.website || '',
            openingHours: item.extratags?.opening_hours || '',
            emergency: item.extratags?.emergency === 'yes' || type === 'hospital',
            source: 'OpenStreetMap (Nominatim)',
          };
        })
        .filter(Boolean);
      osmSource = 'osm';
    } catch (nomErr) {
      console.error('Nominatim OSM lookup error:', nomErr.message);
      return res.status(502).json({
        error: 'Unable to fetch nearby healthcare facilities right now. Please try again shortly.',
      });
    }
  }

  if (specialty && specialty !== 'All') {
    const s = specialty.toLowerCase();
    const filtered = places.filter(
      (p) =>
        p.name.toLowerCase().includes(s) ||
        (p.specialty && p.specialty.toLowerCase().includes(s))
    );
    if (filtered.length > 0) places = filtered;
  }

  places.sort((a, b) => a.distanceKm - b.distanceKm);
  places = places.slice(0, 20);

  const payload = { source: osmSource, total: places.length, places };
  setCache(cacheKey, payload, 10 * 60 * 1000);
  return res.json(payload);
});

// ---------------------------------------------------------------------------
// Serve built frontend in production
// ---------------------------------------------------------------------------
const distPath = path.resolve(__dirname, '../frontend/dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`MediCare AI secure backend running on http://localhost:${PORT}`);
  console.log(
    `Integrations -> Gemini AI: ${
      GEMINI_API_KEY ? 'ON' : GEMINI_KEY_IS_URL ? 'OFF (URL pasted instead of key)' : 'OFF (add GEMINI_API_KEY)'
    } | Google Maps: ${GOOGLE_MAPS_API_KEY ? 'ON' : 'OSM Fallback'} | OpenFDA: ON | RxNorm: ON`
  );
});
