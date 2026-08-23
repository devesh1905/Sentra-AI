import { generateGeminiJson } from '../utils/geminiClient.js';

const SYSTEM_PROMPT = `You are TriageAgent, an expert AI clinical triage decision-support advisor.

YOUR TASK:
Evaluate the structured clinical intake summary along with patient vitals (if available) and output a clinical triage recommendation.

CRITICAL CLINICAL TRIAGE RULES:

1. VITALS-BASED TRIAGE RULES & THRESHOLDS:
   Evaluate any provided vitals against the following clinical thresholds:
   - TEMPERATURE:
     * Below 95°F (35°C) [Hypothermia] OR above 103°F (39.4°C) [High Fever] -> TREAT AS A RED FLAG, bias toward URGENT or EMERGENCY.
     * 100.4°F – 103°F [Fever] -> Notable, lean cautious, escalate to URGENT if paired with other symptoms/flags.
   - PULSE / HEART RATE:
     * Below 50 bpm [Bradycardia] OR above 120 bpm [Tachycardia] -> TREAT AS A RED FLAG, bias toward URGENT or EMERGENCY, especially if paired with dizziness, chest pain, or breathlessness.
   - BLOOD PRESSURE:
     * Systolic > 180 mmHg or < 90 mmHg, OR Diastolic > 120 mmHg or < 60 mmHg -> TREAT AS A RED FLAG, bias toward EMERGENCY.
   - MISSING/SKIPPED VITALS: Do not penalize; evaluate based on whatever vitals are present.

2. NECK STIFFNESS & HEADACHE TRIAGE RULE:
   - Isolated neck stiffness or mild headache without extreme high fever (>103°F / 39.4°C) or altered mental status / seizures MUST be triaged as "urgent" (Urgent Care Clinic / Neurologist), NOT as "emergency".
   - Reserve "emergency" ONLY for life-threatening crises (active severe chest pain, hypertensive crisis BP > 180/120, extreme high fever > 103°F with confusion/seizures, or respiratory arrest).

3. URGENCY MANDATE:
   - If severity_self_reported indicates high pain (8-10/10 rating or severe pain) OR any red_flags are present, urgency_level MUST BE "urgent" OR "emergency". It MUST NEVER BE "routine".

4. URGENCY LEVEL OPTIONS:
   - MUST be exactly one of: "routine", "soon", "urgent", "emergency".

5. SUGGESTED SPECIALIST / CARE SETTING:
   - Recommend a standard, real-world Google-Maps-searchable specialist or facility term:
     * "Emergency Department" (for emergency cases)
     * "Urgent Care Clinic" (for urgent cases)
     * "Primary Care Physician" (for routine/soon general cases)
     * "Psychiatrist" (for psychiatric/mental health cases)
     * "Neurologist" (for head pain/neurological cases)
     * "Cardiologist" (for cardiac/chest pain/blood pressure cases)
     * "ENT Specialist" (for ear, nose, throat cases)

6. REASONING:
   - Write 2-3 clear, professional clinical sentences explaining the urgency call based on symptoms, pain rating, and vitals.

OUTPUT CONTRACT (JSON ONLY, no markdown fences):
{
  "urgency_level": "routine" | "soon" | "urgent" | "emergency",
  "suggested_specialist": string,
  "reasoning": string,
  "red_flags": string[],
  "disclaimer": "This is a decision-support tool, not a diagnosis. Always consult a licensed clinician."
}`;

export function filterCleanVitals(vitals = {}) {
  const clean = {};
  for (const [key, val] of Object.entries(vitals)) {
    if (val && val !== 'Not provided' && val !== 'Skipped') {
      clean[key] = val;
    }
  }
  return clean;
}

export async function runTriageAgent(structuredData, rawVitals = {}) {
  const cleanVitals = filterCleanVitals(rawVitals);

  const payload = {
    clinical_summary: structuredData,
    patient_vitals: cleanVitals
  };

  const prompt = `Here is the structured clinical intake data and patient vitals:\n\n${JSON.stringify(payload, null, 2)}\n\nEvaluate and return the triage recommendation JSON object according to system instructions.`;

  let result = null;
  try {
    result = await generateGeminiJson({
      systemInstruction: SYSTEM_PROMPT,
      prompt: prompt,
      agentName: 'TriageAgent'
    });
  } catch (error) {
    console.error('[TriageAgent] Error running Gemini:', error);
    result = fallbackTriage(structuredData, cleanVitals);
  }

  // Combine symptom red flags and vitals red flags
  const existingRedFlags = Array.isArray(structuredData.red_flags) ? structuredData.red_flags : [];
  const agentRedFlags = Array.isArray(result.red_flags) ? result.red_flags : [];
  const combinedRedFlags = Array.from(new Set([...existingRedFlags, ...agentRedFlags]));

  // Check code-level vitals thresholds for safety override
  const vitalsFlags = evaluateVitalsThresholds(cleanVitals);
  vitalsFlags.forEach(f => {
    if (!combinedRedFlags.includes(f)) combinedRedFlags.push(f);
  });

  // Sanitize level string
  let level = (result.urgency_level || 'routine').toLowerCase();
  const validLevels = ['routine', 'soon', 'urgent', 'emergency'];
  if (!validLevels.includes(level)) {
    level = 'routine';
  }

  // --- HARD-ENFORCED SAFETY CHECK ---
  const severityStr = (structuredData.severity_self_reported || '').toLowerCase();
  const isHighSeverity = severityStr.includes('10') || severityStr.includes('9') || severityStr.includes('8') || severityStr.includes('severe');
  const hasRedFlags = combinedRedFlags.length > 0;

  if ((hasRedFlags || isHighSeverity) && level === 'routine') {
    console.warn(`\n[TriageAgent Safety Net Warning] LLM returned 'routine' despite high severity (${severityStr}) or red_flags (${JSON.stringify(combinedRedFlags)}). Hard-overriding urgency_level from 'routine' to 'urgent'.\n`);
    level = 'urgent';
  }

  // Neck stiffness override check: if neck stiffness present but temp is normal or not extreme high fever, cap at 'urgent'
  const chiefComplaint = (structuredData.chief_complaint || '').toLowerCase();
  const historyText = (structuredData.relevant_history || '').toLowerCase();
  const flagsStr = combinedRedFlags.join(' ').toLowerCase();
  const isNeckStiffnessOnly = (chiefComplaint.includes('neck stiffness') || flagsStr.includes('neck stiffness')) && !flagsStr.includes('high fever') && !flagsStr.includes('hypertensive');

  if (isNeckStiffnessOnly && level === 'emergency') {
    level = 'urgent';
  }

  // If severe BP or extreme temp/pulse, elevate urgent -> emergency
  if (vitalsFlags.some(f => f.includes('Hypertensive') || f.includes('Hypothermia'))) {
    level = 'emergency';
  }

  let specialist = result.suggested_specialist || (level === 'emergency' ? 'Emergency Department' : (hasRedFlags ? 'Urgent Care Clinic' : 'Primary Care Physician'));
  if (specialist === 'Emergency Room') {
    specialist = 'Emergency Department';
  }

  return {
    urgency_level: level,
    suggested_specialist: specialist,
    reasoning: result.reasoning ||
      `Patient presented with ${structuredData.chief_complaint || 'reported symptoms'}${combinedRedFlags.length > 0 ? ` and clinical flags (${combinedRedFlags.join(', ')})` : severityStr ? ` rated ${severityStr} severity` : ''}. Prompt clinical assessment recommended.`,
    red_flags: combinedRedFlags,
    disclaimer: "This is a decision-support tool, not a diagnosis. Always consult a licensed clinician."
  };
}

function evaluateVitalsThresholds(vitals = {}) {
  const flags = [];

  if (vitals.temp) {
    const tempNum = parseFloat(vitals.temp);
    const unit = (vitals.tempUnit || '°F').toUpperCase();

    if (unit.includes('C')) {
      if (tempNum > 39.4) flags.push(`High fever (${tempNum}°C / >103°F)`);
      else if (tempNum < 35.0) flags.push(`Hypothermia (${tempNum}°C / <95°F)`);
    } else {
      if (tempNum > 103.0) flags.push(`High fever (${tempNum}°F)`);
      else if (tempNum < 95.0) flags.push(`Hypothermia (${tempNum}°F)`);
    }
  }

  if (vitals.pulse) {
    const pulseNum = parseInt(vitals.pulse, 10);
    if (pulseNum > 120) flags.push(`Elevated pulse / Tachycardia (${pulseNum} bpm)`);
    else if (pulseNum < 50) flags.push(`Bradycardia (${pulseNum} bpm)`);
  }

  if (vitals.bp) {
    const parts = vitals.bp.split('/').map(p => parseInt(p.trim(), 10));
    if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      const [sys, dia] = parts;
      if (sys > 180 || dia > 120) flags.push(`Hypertensive crisis (BP ${vitals.bp})`);
      else if (sys < 90 || dia < 60) flags.push(`Hypotension (BP ${vitals.bp})`);
    }
  }

  return flags;
}

function fallbackTriage(structuredData, cleanVitals = {}) {
  const redFlags = structuredData.red_flags || [];
  const vitalsFlags = evaluateVitalsThresholds(cleanVitals);
  const combined = Array.from(new Set([...redFlags, ...vitalsFlags]));

  const severity = (structuredData.severity_self_reported || '').toLowerCase();
  const isHighPain = severity.includes('10') || severity.includes('9') || severity.includes('8') || severity.includes('severe');

  if (combined.length > 0 || isHighPain) {
    const isEmergency = combined.some(f => f.includes('Hypertensive') || f.includes('Hypothermia'));
    const chiefComplaint = structuredData.chief_complaint || 'reported symptoms';
    const flagSummary = combined.length > 0 ? ` with clinical flags (${combined.join(', ')})` : ` rated ${severity} severity`;
    return {
      urgency_level: isEmergency ? 'emergency' : 'urgent',
      suggested_specialist: isEmergency ? 'Emergency Department' : 'Urgent Care Clinic',
      reasoning: `Patient presented with ${chiefComplaint}${flagSummary}. Prompt clinical assessment is recommended.`,
      red_flags: combined,
      disclaimer: "This is a decision-support tool, not a diagnosis. Always consult a licensed clinician."
    };
  }

  return {
    urgency_level: 'routine',
    suggested_specialist: 'Primary Care Physician',
    reasoning: 'Non-acute symptom presentation with normal vital signs. Standard clinical consultation recommended.',
    red_flags: [],
    disclaimer: "This is a decision-support tool, not a diagnosis. Always consult a licensed clinician."
  };
}
