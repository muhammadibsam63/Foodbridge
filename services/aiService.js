import { generateText, generateJson } from '../lib/gemini.js';
import {
  APP_NAME,
  CATEGORY_MAP,
  STORAGE_MAP,
  categoryLabel,
  SAFETY_DISCLAIMER,
} from '../lib/constants.js';
import { checkDonationTiming, maxAgeHours } from '../lib/foodSafety.js';
import { formatDateTime } from '../utils/format.js';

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

export async function chatReply(history, message) {
  const transcript = history
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${String(m.content).slice(0, 700)}`)
    .join('\n');
  const prompt = `${transcript ? `${transcript}\n` : ''}User: ${message}\nAssistant:`;
  const reply = await generateText({
    system: ASSISTANT_SYSTEM,
    prompt,
    temperature: 0.4,
    maxTokens: 450,
  });
  return reply.slice(0, 1800);
}

export async function describeDonation(input) {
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

  const text = await generateText({
    system,
    prompt: `Write the donation description from these details:\n${details}`,
    temperature: 0.5,
    maxTokens: 300,
  });
  return text.replace(/^["'\s]+|["'\s]+$/g, '').slice(0, 1200);
}

function strList(value, max = 5, maxLen = 240) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v) => typeof v === 'string' && v.trim())
    .slice(0, max)
    .map((v) => v.trim().slice(0, maxLen));
}

export async function safetyGuidance(input) {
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

  let ai = null;
  try {
    ai = await generateJson({
      system:
        'You are a careful food safety educator for a food donation platform. You give practical, conservative handling guidance, never certify food as safe, and never replace professional food safety judgment. Base your tips on common food safety practice (temperature control, time limits, covering, labelling, transport, reheating).',
      prompt,
      temperature: 0.3,
      maxTokens: 500,
    });
  } catch {
    // AI failure or missing API key must not block the donor: return deterministic guidance only.
    ai = null;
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
    aiUsed: Boolean(ai),
    disclaimer: SAFETY_DISCLAIMER,
  };
}

export async function impactInsights(facts) {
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

  const raw = await generateJson({
    system:
      'You are a data analyst for a food donation platform. You only explain facts that are present in the supplied data. You never fabricate statistics and never certify food safety. Keep each item under 30 words.',
    prompt,
    temperature: 0.3,
    maxTokens: 1100,
  });

  return {
    headline: typeof raw?.headline === 'string' ? raw.headline.trim().slice(0, 260) : '',
    trends: strList(raw?.trends, 4),
    categories: strList(raw?.categories, 4),
    areas: strList(raw?.areas, 4),
    bottlenecks: strList(raw?.bottlenecks, 4),
    suggestions: strList(raw?.suggestions, 4),
  };
}

export async function explainMatches(donation, matches) {
  if (!matches.length) return '';
  const list = matches
    .map((m, i) => `${i + 1}. ${m.orgName} (${m.area}) — score ${m.score}/100, ${m.reasons.join(', ')}`)
    .join('\n');
  const text = await generateText({
    system:
      'You explain ranking results for a food donation platform. The ranking is already decided by the platform. Explain briefly why the top organizations fit, using only the supplied scores and reasons. Never invent availability, capacity or distances.',
    prompt: `Donation: "${donation.title}", category ${categoryLabel(donation.category)}, quantity ${donation.quantity} ${donation.quantityUnit}, pickup area ${donation.pickupArea}, Karachi.\nRanked verified organizations:\n${list}\n\nWrite a short recommendation in 2-3 sentences (max 70 words) for the donor. Plain text only.`,
    temperature: 0.4,
    maxTokens: 220,
  });
  return text.trim().slice(0, 600);
}
