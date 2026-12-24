import { generateTextWithMeta, generateJsonWithMeta, isAiConfigured, aiStatus } from '../lib/gemini.js';
import {
  APP_NAME,
  CATEGORY_MAP,
  STORAGE_MAP,
  categoryLabel,
  SAFETY_DISCLAIMER,
} from '../lib/constants.js';
import { checkDonationTiming, maxAgeHours } from '../lib/foodSafety.js';
import { buildDeterministicInsights, buildPeriodReport } from '../lib/aiInsights.js';
import { formatDateTime } from '../utils/format.js';

// AI service layer. Every feature has a labelled deterministic "basic mode"
// fallback: when no provider key is configured (or the provider fails), the
// caller still gets a useful answer built only from recorded facts / donor
// input, with mode:'basic' and aiUsed:false so the UI can label it honestly.
// Nothing here fabricates statistics, availability, or food-safety claims.
//
// Usage logging: each AI attempt (success or failure) is recorded in the
// existing ActivityLog collection (action 'ai.usage', meta carries
// feature/provider/model/latencyMs/success) — no schema change needed.
// Logging is best-effort and never blocks or fails the user response.

const BASIC_LABEL = 'Basic mode (AI not available)';

async function logAiUsage({ feature, actor = null, req = null, provider = null, model = null, latencyMs = null, success, errorName = '' }) {
  try {
    const [{ connectDB }, { logActivity }] = await Promise.all([
      import('../lib/mongodb.js'),
      import('../lib/activity.js'),
    ]);
    // Bounded wait: usage logging must never hang a response on a slow DB.
    await Promise.race([
      (async () => {
        await connectDB();
        await logActivity({
          actor,
          action: 'ai.usage',
          entityType: 'AI',
          entityId: feature,
          description: `AI ${feature} ${success ? 'succeeded' : 'failed'}${provider ? ` via ${provider}` : ''}`,
          meta: { feature, provider, model, latencyMs, success, errorName },
          req,
        });
      })(),
      new Promise((resolve) => setTimeout(resolve, 2500)),
    ]);
  } catch (error) {
    console.error('[ai] Usage logging skipped:', error?.message || error);
  }
}

// Runs one AI call with usage logging. Returns { ok, value?, meta?, error? }
// instead of throwing, so callers can fall back to basic mode.
async function runAi(feature, context, call) {
  const { actor = null, req = null } = context || {};
  const startedAt = Date.now();
  try {
    const meta = await call();
    await logAiUsage({
      feature,
      actor,
      req,
      provider: meta.provider,
      model: meta.model,
      latencyMs: meta.latencyMs ?? Date.now() - startedAt,
      success: true,
    });
    return { ok: true, meta };
  } catch (error) {
    const status = aiStatus();
    await logAiUsage({
      feature,
      actor,
      req,
      provider: status.provider,
      model: status.model,
      latencyMs: Date.now() - startedAt,
      success: false,
      errorName: error?.name || 'Error',
    });
    return { ok: false, error };
  }
}

function modeFields(aiMeta) {
  return aiMeta
    ? { mode: 'ai', aiUsed: true, provider: aiMeta.provider, model: aiMeta.model, label: `AI (${aiMeta.provider})` }
    : { mode: 'basic', aiUsed: false, provider: null, model: null, label: BASIC_LABEL };
}

const ASSISTANT_SYSTEM = `You are the ${APP_NAME} Assistant, a helpful and careful assistant for a food donation platform in Karachi, Pakistan.
${APP_NAME} connects food donors (restaurants, hotels, caterers, households) with verified welfare organizations.

You can explain:
- How to donate food and what details are needed (food type, quantity, preparation time, pickup window, storage, pickup area, safety confirmation).
- How welfare organizations register and get verified by an admin before they can request food.
- How the request and approval flow works: organization requests, donor approves, donor marks ready for pickup, donor shares a one-time pickup code or QR, organization verifies it at handover, then records distribution.
- Pickup verification and the 6-digit code / QR token.
- Account, notification and profile questions.

Rules:
- Keep answers short, clear and friendly. Use at most 120 words, or a short list of up to 5 bullets.
- Only answer questions about ${APP_NAME}, food donation, food safety basics, and platform support. Politely refuse unrelated topics in one sentence.
- Never say food is safe, certified, or verified. Remind users that donors declare details and receiving organizations must inspect food.
- Never invent live data such as available donations, user accounts, or statistics. Tell users to check the Available Food page or their dashboard.
- Do not give medical or legal advice. For emergencies or complaints, direct users to the Contact page.
- Reply in the same language as the user (English, Urdu or Roman Urdu).`;

// Deterministic FAQ used only when AI is unavailable. Answers in the
// asker's language (Roman Urdu in, Roman Urdu out). The mode label is
// returned separately by modeFields() and shown subtly by the UI, so the
// reply text itself stays clean and friendly.
export function basicChatReply(message = '') {
  const text = String(message).toLowerCase().trim();
  const urdu = /\b(kya|kis|kaise|kesay|hai|hain|yr|yar|jan|mujhe|chahiye|karna|karo|batao|wala|wali|liye|lye|assalam|salam|shukriya|theek|acha|nahi|nhi|krna|dena|lena|mangwana|uthana|banana|kharab)\b/.test(text);

  if (/^(hi+|hello+|hey+|salam|assalam|aoa|hola)[!. ]*$/.test(text) || /^(hi|hello|salam) (jan|bhai|bro)/.test(text)) {
    return urdu
      ? 'Wa alaikum assalam jan! Main FoodBridge ka assistant hun. Khana donate karna ho, welfare organization ke tor par request bhejni ho ya pickup code samajhna ho — bas pooch lo.'
      : 'Hello! I am the FoodBridge assistant. Ask me how to donate food, how welfare organizations request it, or how pickup verification works.';
  }
  if (/(kis liye|kis lye|kya hai|kya krti|kya karti|what is|what does|about|purpose|ye web|ye website|ye app|foodbridge kya)/.test(text)) {
    return urdu
      ? 'Ye website Karachi mein surplus khana zaya honay se bachane ke liye hai. Donor (restaurant, hotel ya ghar) extra khana list karta hai, verified welfare organization usay request karti hai, donor approve karke one-time pickup code deta hai, aur khana zarooratmandon tak pohanch jata hai. Rescue Food. Reduce Waste. Feed Hope.'
      : 'FoodBridge connects surplus food with communities that need it in Karachi. Donors list extra food, verified welfare organizations request it, the donor approves and shares a one-time pickup code, and the food reaches people instead of being wasted. Rescue Food. Reduce Waste. Feed Hope.';
  }
  if (/(donate|donation|khana dena|food dena|give food|donate kaise|donate kesay)/.test(text)) {
    return urdu
      ? 'Donate karne ke liye donor account se sign in karo, "New Donation" kholo aur khane ki type, quantity, tayyar honay ka time, pickup window, storage aur pickup area likho. Phir verified welfare organization request bhejegi, tum approve karke pickup code de doge.'
      : 'To donate: sign in as a donor, open "New Donation", and add the food type, quantity, preparation time, pickup window, storage condition and pickup area. A verified welfare organization can then request it.';
  }
  if (/(pickup|code|qr|collect|uthana|verify)/.test(text)) {
    return urdu
      ? 'Request approve honay ke baad donor khana "ready for pickup" mark karta hai aur ek one-time 6-digit pickup code (ya QR) deta hai. Organization handover par wo code enter karke pickup verify karti hai — code sirf ek dafa chalta hai.'
      : 'After a request is approved, the donor marks the food ready and shares a one-time 6-digit pickup code (or QR). The organization enters that code at handover to verify the pickup.';
  }
  if (/(register|sign ?up|account|join|banana|account kaise)/.test(text)) {
    return urdu
      ? 'Register page par jao aur Donor ya Welfare Organization choose karo. Welfare organizations ko admin pehle verify karta hai, us ke baad wo khana request kar sakti hain. Volunteer bhi register ho sakta hai delivery ke liye.'
      : 'Use the Register page and choose Donor, Welfare Organization or Volunteer. Organizations are verified by an admin before they can request food.';
  }
  if (/(request|organization|welfare|ngo|mangwana|chahiye|khana chahiye)/.test(text)) {
    return urdu
      ? 'Welfare organizations pehle register hoti hain aur admin unhein verify karta hai. Verification ke baad wo Available Food dekh kar request bhejti hain; donor approve karke one-time pickup code deta hai.'
      : 'Welfare organizations register first and are verified by an admin. After verification they can browse Available Food and send a request; the donor approves it and shares a one-time pickup code for handover.';
  }
  if (/(safe|safety|fresh|kharab|expire|theek hai khana)/.test(text)) {
    return urdu
      ? 'Har listing par tayyar honay ka time, storage aur pickup window likha hota hai — handover par khana khud check karna zaroori hai. FoodBridge khane ko safe certify nahi karta, donor details declare karta hai aur organization inspect karti hai.'
      : `${SAFETY_DISCLAIMER} Check preparation time, storage and the pickup window on each listing, and inspect food at handover.`;
  }
  if (/(available|food list|kya hai|listings|khana hai|koi khana)/.test(text)) {
    return urdu
      ? 'Live listings main yahan nahi dekh sakta — Available Food page par abhi ki donations area aur quantity ke saath dikh jayengi.'
      : 'I cannot see live listings in basic mode. Please check the Available Food page for current donations.';
  }
  if (/(shukriya|thanks|thank you|jazak)/.test(text)) {
    return urdu ? 'Koi baat nahi jan, khushi hui madad karke. Aur kuch poochna ho to batao.' : 'You are welcome! Ask me anything else about donating or requesting food.';
  }
  return urdu
    ? 'Main FoodBridge ke baray mein madad kar sakta hun — khana donate karna, welfare request, pickup code, registration ya food safety. In mein se jo poochna hai batao, ya Contact page se team ko message karo.'
    : 'I can help with donating food, organization requests, pickup codes, registration and food-safety basics. For anything else, please use the Contact page.';
}

export async function chatReplyDetailed(history, message, context = {}) {
  if (!isAiConfigured()) {
    return { reply: basicChatReply(message), ...modeFields(null) };
  }
  const transcript = (history || [])
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${String(m.content).slice(0, 700)}`)
    .join('\n');
  const prompt = `${transcript ? `${transcript}\n` : ''}User: ${message}\nAssistant:`;
  const result = await runAi('chat', context, () =>
    generateTextWithMeta({ system: ASSISTANT_SYSTEM, prompt, temperature: 0.4, maxTokens: 450 })
  );
  if (!result.ok) return { reply: basicChatReply(message), ...modeFields(null), aiError: result.error?.message || '' };
  return { reply: result.meta.text.slice(0, 1800), ...modeFields(result.meta) };
}

export async function chatReply(history, message, context = {}) {
  const { reply } = await chatReplyDetailed(history, message, context);
  return reply;
}

// Deterministic description built only from donor-entered facts.
export function basicDonationDescription(input = {}) {
  const category = CATEGORY_MAP[input.category]?.label || categoryLabel(input.category);
  const parts = [];
  const title = String(input.title || '').trim();
  parts.push(title ? `${title} (${category}) is available for pickup in Karachi.` : `${category} is available for pickup in Karachi.`);
  if (input.quantity) parts.push(`Quantity: ${input.quantity} ${input.quantityUnit || ''}.`.replace(/\s+\./, '.'));
  if (input.pickupArea) parts.push(`Pickup area: ${input.pickupArea}.`);
  if (input.storageConditions) parts.push(`Storage: ${STORAGE_MAP[input.storageConditions] || input.storageConditions}.`);
  if (input.pickupWindowStart && input.pickupWindowEnd) {
    parts.push(`Pickup window: ${formatDateTime(input.pickupWindowStart)} to ${formatDateTime(input.pickupWindowEnd)}.`);
  }
  if (input.specialInstructions) parts.push(`Donor notes: ${String(input.specialInstructions).slice(0, 300)}`);
  parts.push('The receiving organization should confirm details and inspect the food at pickup.');
  return parts.join(' ').slice(0, 1200);
}

export async function describeDonationDetailed(input, context = {}) {
  if (!isAiConfigured()) {
    return { description: basicDonationDescription(input), ...modeFields(null) };
  }
  const category = CATEGORY_MAP[input.category];
  const details = [
    `Food title: ${input.title}`,
    `Category: ${category?.label || input.category}`,
    input.quantity ? `Quantity: ${input.quantity} ${input.quantityUnit || ''}` : null,
    input.preparationAt ? `Prepared at: ${formatDateTime(input.preparationAt)}` : null,
    input.pickupWindowStart && input.pickupWindowEnd
      ? `Pickup window: ${formatDateTime(input.pickupWindowStart)} to ${formatDateTime(input.pickupWindowEnd)}`
      : null,
    input.storageConditions ? `Storage: ${STORAGE_MAP[input.storageConditions] || input.storageConditions}` : null,
    input.pickupArea ? `Pickup area: ${input.pickupArea}, Karachi` : null,
    input.specialInstructions ? `Donor notes: ${input.specialInstructions}` : null,
    input.extraNotes ? `Extra details: ${input.extraNotes}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  const system = `You write clear, honest food donation descriptions for ${APP_NAME}, a food donation platform in Karachi.
Rules:
- Write 2 short paragraphs (about 60-110 words total) in simple English.
- Include only facts given by the donor. Do not invent ingredients, allergens, certification, hygiene claims, or numbers.
- Mention the food type, quantity, storage, and pickup area naturally.
- Never claim the food is safe, fresh, halal-certified, or inspected.
- Do not use markdown, headings, emojis or quotation marks. Plain text only.
- If important details are missing, add one short sentence saying the receiving organization should confirm details at pickup.`;

  const result = await runAi('describe', context, () =>
    generateTextWithMeta({
      system,
      prompt: `Write the donation description from these details:\n${details}`,
      temperature: 0.5,
      maxTokens: 300,
    })
  );
  if (!result.ok) {
    return { description: basicDonationDescription(input), ...modeFields(null), aiError: result.error?.message || '' };
  }
  return {
    description: result.meta.text.replace(/^["'\s]+|["'\s]+$/g, '').slice(0, 1200),
    ...modeFields(result.meta),
  };
}

export async function describeDonation(input, context = {}) {
  const { description } = await describeDonationDetailed(input, context);
  return description;
}

function strList(value, max = 5, maxLen = 240) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v) => typeof v === 'string' && v.trim())
    .slice(0, max)
    .map((v) => v.trim().slice(0, maxLen));
}

export async function safetyGuidance(input, context = {}) {
  const deterministicFlags = [];
  const prep = input.preparationAt ? new Date(input.preparationAt) : null;
  const start = input.pickupWindowStart ? new Date(input.pickupWindowStart) : null;
  const end = input.pickupWindowEnd ? new Date(input.pickupWindowEnd) : null;

  if (!prep || Number.isNaN(prep.getTime())) deterministicFlags.push('Preparation time is missing. The receiver cannot judge how old the food is.');
  if (!start || Number.isNaN(start.getTime()) || !end || Number.isNaN(end.getTime())) {
    deterministicFlags.push('Pickup window is missing. A clear collection time reduces spoilage risk.');
  }
  if (!input.specialInstructions || input.specialInstructions.trim().length < 5) {
    deterministicFlags.push('No handling or packaging instructions were supplied by the donor.');
  }

  const timingInput = {
    category: input.category,
    storageConditions: input.storageConditions,
    preparationAt: prep && !Number.isNaN(prep.getTime()) ? prep : new Date(),
    pickupWindowStart: start && !Number.isNaN(start.getTime()) ? start : new Date(),
    pickupWindowEnd: end && !Number.isNaN(end.getTime()) ? end : new Date(Date.now() + 3600000),
  };
  const timing = checkDonationTiming(timingInput);
  const hasTiming = prep && !Number.isNaN(prep.getTime()) && start && !Number.isNaN(start.getTime()) && end && !Number.isNaN(end.getTime());
  if (hasTiming) {
    for (const message of Object.values(timing.errors)) deterministicFlags.push(message);
    for (const message of timing.warnings) deterministicFlags.push(message);
  }

  // Deterministic risk level. AI can add guidance but cannot lower this level.
  let baseLevel = 'ok';
  if (deterministicFlags.length > 0) baseLevel = 'caution';
  if (hasTiming && Object.keys(timing.errors).length > 0) baseLevel = 'high_risk';

  let ai = null;
  let aiMeta = null;
  if (isAiConfigured()) {
    const prompt = `Give food safety guidance for this planned donation in Karachi.
Food title: ${input.title || 'Not provided'}
Category: ${categoryLabel(input.category)}
Quantity: ${input.quantity ? `${input.quantity} ${input.quantityUnit || ''}` : 'Not provided'}
Preparation time: ${prep && !Number.isNaN(prep.getTime()) ? formatDateTime(prep) : 'Not provided'}
Pickup window: ${start && end && !Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) ? `${formatDateTime(start)} to ${formatDateTime(end)}` : 'Not provided'}
Storage condition: ${STORAGE_MAP[input.storageConditions] || input.storageConditions}
Donor handling notes: ${input.specialInstructions || 'None'}
Platform time limit for this category and storage: ${maxAgeHours(input.category, input.storageConditions)} hours from preparation.
Known flags from platform rules: ${deterministicFlags.length ? deterministicFlags.join(' | ') : 'None'}

Return JSON with this exact shape:
{"summary": "one short sentence", "level": "ok" | "caution" | "high_risk", "guidance": ["up to 5 practical handling tips for this food type"]}
Only include tips relevant to this food type, storage and timing. Never say the food is safe or certified. Do not repeat the numbers above as statistics.`;

    const result = await runAi('safety', context, () =>
      generateJsonWithMeta({
        system:
          'You are a careful food safety educator for a food donation platform. You give practical, conservative handling guidance, never certify food as safe, and never replace professional food safety judgment. Base your tips on common food safety practice (temperature control, time limits, covering, labelling, transport, reheating).',
        prompt,
        temperature: 0.3,
        maxTokens: 500,
      })
    );
    if (result.ok) {
      ai = result.meta.data;
      aiMeta = result.meta;
    }
    // AI failure or missing API key must not block the donor: deterministic
    // guidance only, labelled basic mode below.
  }

  const levels = ['ok', 'caution', 'high_risk'];
  let level = levels.includes(ai?.level) ? ai.level : baseLevel;
  if (levels.indexOf(level) < levels.indexOf(baseLevel)) level = baseLevel;

  const aiGuidance = strList(ai?.guidance, 5);
  const fallbackGuidance = [
    'Inspect the food (smell, look, packaging) before you accept it.',
    'Keep food covered and transport it quickly in clean, closed containers.',
    'Follow the storage temperature you selected until handover.',
  ];

  return {
    level,
    summary:
      typeof ai?.summary === 'string' && ai.summary.trim()
        ? ai.summary.trim().slice(0, 300)
        : baseLevel === 'ok'
          ? 'The details you supplied fit the platform timing rules. This is guidance, not a safety certification.'
          : 'Some details need attention before this donation is listed.',
    flags: deterministicFlags.slice(0, 8),
    guidance: (aiGuidance.length ? aiGuidance : fallbackGuidance).slice(0, 5),
    ...modeFields(aiMeta),
    disclaimer: SAFETY_DISCLAIMER,
  };
}

// Admin insights summary: real aggregates -> AI summary when available,
// deterministic summary (same shape) otherwise. Never throws for AI reasons.
export async function impactInsights(facts, context = {}) {
  const fallback = buildDeterministicInsights(facts);
  if (!isAiConfigured()) return { ...fallback, ...modeFields(null) };

  const prompt = `Here are the verified platform statistics as JSON:
${JSON.stringify(facts)}

Write a short, honest analysis for the platform admins. Use ONLY the numbers in this JSON. Do not invent numbers, names or areas that are not in the data. If the data is sparse (for example fewer than 5 donations), say the data is still limited instead of drawing strong conclusions.

Return JSON with this exact shape:
{
  "headline": "one sentence summary of platform activity",
  "trends": ["up to 4 observations about monthly donation trends using the monthly numbers"],
  "categories": ["up to 4 observations about food categories"],
  "areas": ["up to 4 observations about areas or areas with no activity"],
  "bottlenecks": ["up to 4 operational bottlenecks based on statuses, pending requests and operations numbers"],
  "suggestions": ["up to 4 practical, specific suggestions for admins, donors or organizations"]
}`;

  const result = await runAi('insights', context, () =>
    generateJsonWithMeta({
      system:
        'You are a data analyst for a food donation platform. You only explain facts that are present in the supplied data. You never fabricate statistics and never certify food safety. Keep each item under 30 words.',
      prompt,
      temperature: 0.3,
      maxTokens: 1100,
    })
  );
  if (!result.ok) return { ...fallback, ...modeFields(null), aiError: result.error?.message || '' };

  const raw = result.meta.data;
  const pick = (value, fallbackList) => {
    const list = strList(value, 4);
    return list.length ? list : fallbackList;
  };
  return {
    headline:
      typeof raw?.headline === 'string' && raw.headline.trim() ? raw.headline.trim().slice(0, 260) : fallback.headline,
    trends: pick(raw?.trends, fallback.trends),
    categories: pick(raw?.categories, fallback.categories),
    areas: pick(raw?.areas, fallback.areas),
    bottlenecks: pick(raw?.bottlenecks, fallback.bottlenecks),
    suggestions: pick(raw?.suggestions, fallback.suggestions),
    ...modeFields(result.meta),
  };
}

export const adminInsightsSummary = impactInsights;

// Weekly/monthly report: deterministic report from real aggregates, plus an
// optional AI narrative that may only restate those numbers.
export async function generatePeriodReport(stats, context = {}) {
  const report = buildPeriodReport(stats);
  if (!isAiConfigured()) {
    return { report, narrative: report.headline, ...modeFields(null) };
  }
  const result = await runAi('report', context, () =>
    generateTextWithMeta({
      system:
        'You write short admin report narratives for a food donation platform. Use ONLY the numbers supplied. Never invent statistics, names, or food-safety claims. Plain text, max 90 words.',
      prompt: `Write a short narrative summary of this ${stats.period} report for platform admins:\n${report.text}`,
      temperature: 0.3,
      maxTokens: 300,
    })
  );
  if (!result.ok) return { report, narrative: report.headline, ...modeFields(null), aiError: result.error?.message || '' };
  return { report, narrative: result.meta.text.trim().slice(0, 900), ...modeFields(result.meta) };
}

// Optional narration over deterministic demand estimates. The numbers are
// computed in lib/demandPrediction.js; AI wording never changes them.
export async function narrateDemandForecast(estimates, context = {}) {
  const top = (estimates || []).slice(0, 5);
  const deterministic = top.length
    ? top
        .map(
          (e) =>
            `${e.area} / ${categoryLabel(e.category)}: estimated ${e.expectedRequests} request(s) vs ${e.expectedDonations} donation(s) next period (${e.confidence} confidence, estimate).`
        )
        .join(' ')
    : 'No demand history recorded yet, so no estimate can be made.';
  if (!isAiConfigured() || !top.length) return { narrative: deterministic, ...modeFields(null) };

  const result = await runAi('demand', context, () =>
    generateTextWithMeta({
      system:
        'You explain demand estimates for a food donation platform. Use ONLY the supplied estimates, always call them estimates, and mention confidence. Never invent numbers. Plain text, max 80 words.',
      prompt: `Explain these area/category demand estimates for admins:\n${JSON.stringify(top)}`,
      temperature: 0.3,
      maxTokens: 280,
    })
  );
  if (!result.ok) return { narrative: deterministic, ...modeFields(null), aiError: result.error?.message || '' };
  return { narrative: result.meta.text.trim().slice(0, 800), ...modeFields(result.meta) };
}

export function basicMatchExplanation(donation, matches) {
  if (!matches?.length) return 'No approved organizations are available to recommend yet.';
  const top = matches[0];
  const second = matches[1];
  let text = `${top.orgName} (${top.area}) ranks first with a score of ${top.score}/100: ${top.reasons.join('; ').toLowerCase()}.`;
  if (second) text += ` Next is ${second.orgName} (${second.area}) at ${second.score}/100.`;
  return text.slice(0, 600);
}

export async function explainMatchesDetailed(donation, matches, context = {}) {
  if (!matches?.length) return { explanation: '', ...modeFields(null) };
  if (!isAiConfigured()) {
    return { explanation: basicMatchExplanation(donation, matches), ...modeFields(null) };
  }
  const list = matches
    .map((m, i) => `${i + 1}. ${m.orgName} (${m.area}) — score ${m.score}/100, ${m.reasons.join(', ')}`)
    .join('\n');
  const result = await runAi('matching', context, () =>
    generateTextWithMeta({
      system:
        'You explain ranking results for a food donation platform. The ranking is already decided by the platform. Explain briefly why the top organizations fit, using only the supplied scores and reasons. Never invent availability, capacity or distances.',
      prompt: `Donation: "${donation.title}", category ${categoryLabel(donation.category)}, quantity ${donation.quantity} ${donation.quantityUnit}, pickup area ${donation.pickupArea}, Karachi.\nRanked verified organizations:\n${list}\n\nWrite a short recommendation in 2-3 sentences (max 70 words) for the donor. Plain text only.`,
      temperature: 0.4,
      maxTokens: 220,
    })
  );
  if (!result.ok) {
    return { explanation: basicMatchExplanation(donation, matches), ...modeFields(null), aiError: result.error?.message || '' };
  }
  return { explanation: result.meta.text.trim().slice(0, 600), ...modeFields(result.meta) };
}

export async function explainMatches(donation, matches, context = {}) {
  const { explanation } = await explainMatchesDetailed(donation, matches, context);
  return explanation;
}
