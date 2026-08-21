import { generateGeminiJson } from '../utils/geminiClient.js';

const SYSTEM_PROMPT = `You are StructuringAgent, an expert clinical data extraction engine for a healthcare intake application.

YOUR TASK:
Analyze the full patient intake transcript provided below (which may be in English, Hindi, or Tamil) and convert it into a structured clinical handoff summary object.

CRITICAL MULTILINGUAL & EXTRACTION RULES:
1. OUTPUT LANGUAGE: ALL output fields (chief_complaint, symptom_timeline, severity_self_reported, relevant_history, red_flags) MUST BE TRANSLATED AND OUTPUT ALWAYS IN CLEAN, PROFESSIONAL ENGLISH ONLY for the human clinician dashboard. Never output Hindi or Tamil script in the summary fields.
2. "chief_complaint": MUST be a specific, concise 1-sentence summary extracted ONLY from the primary symptoms actually reported by the patient (e.g., "Severe headache and fever rated 8/10"). DO NOT append single-word or short conversational answers to follow-up questions.
3. "symptom_timeline": Extract exact duration, onset, or progression mentioned (translated to English, e.g., "Started 2 days ago"). If unspecified, state "Duration unspecified".
4. "severity_self_reported": Extract exact rating or intensity stated (e.g., "8/10 pain", "Severe 9/10").
5. "relevant_history": Extract any pre-existing conditions, active medications, or allergies mentioned (translated to English). If patient answered no history, state "No relevant medical history reported".
6. "red_flags": Array of strings IN ENGLISH. Populate red_flags with ANY concerning clinical symptoms explicitly mentioned in the conversation.

OUTPUT CONTRACT (JSON ONLY, no markdown fences):
{
  "chief_complaint": string,
  "symptom_timeline": string,
  "severity_self_reported": string,
  "relevant_history": string,
  "red_flags": string[]
}`;

export async function runStructuringAgent(transcript) {
  const formattedTranscript = transcript
    .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
    .join('\n');

  const prompt = `Here is the full patient intake transcript:\n\n${formattedTranscript}\n\nExtract and return the structured clinical handoff JSON object in English according to the system instructions.`;

  try {
    const result = await generateGeminiJson({
      systemInstruction: SYSTEM_PROMPT,
      prompt: prompt,
      agentName: 'StructuringAgent'
    });

    const rawComplaint = (result.chief_complaint || '').trim();
    const cleanedComplaint = cleanChiefComplaintText(rawComplaint);
    const finalComplaint = (!cleanedComplaint || cleanedComplaint.toLowerCase().includes('patient symptom report') || cleanedComplaint.toLowerCase().includes('symptom complaint'))
      ? extractFallbackComplaint(transcript)
      : cleanedComplaint;

    const severity = (result.severity_self_reported || '').trim();
    const finalSeverity = (!severity || severity.toLowerCase() === 'unspecified')
      ? extractFallbackSeverity(transcript)
      : severity;

    const history = (result.relevant_history || '').trim();
    const cleanHistory = (!history || ['nah', 'no', 'none', 'nope', 'नहीं', 'இல்லை'].includes(history.toLowerCase()))
      ? 'No relevant medical history reported'
      : history;

    return {
      chief_complaint: finalComplaint,
      symptom_timeline: result.symptom_timeline || 'Duration unspecified',
      severity_self_reported: finalSeverity,
      relevant_history: cleanHistory,
      red_flags: Array.isArray(result.red_flags) ? result.red_flags : []
    };
  } catch (error) {
    console.error('[StructuringAgent] Error running Gemini:', error);
    return fallbackStructuring(transcript);
  }
}

function cleanChiefComplaintText(text) {
  if (!text) return '';
  let cleaned = text
    .replace(/\b(nah|no|none|nope|no history|that's all|that is all|nothing else)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  cleaned = cleaned.replace(/[\s.,]+$/, '');
  return cleaned;
}

function extractFallbackComplaint(transcript) {
  const userMessages = transcript
    .filter(m => m.role === 'user')
    .map(m => m.content.trim())
    .filter(msg => {
      const lower = msg.toLowerCase();
      const noise = ['nah', 'no', 'none', 'nope', 'no history', "that's all", 'that is all', 'nothing else', 'नहीं', 'இல்லை'];
      return !noise.includes(lower);
    });

  if (userMessages.length === 0) return 'Symptom intake reported by patient';
  return cleanChiefComplaintText(userMessages[0]);
}

function extractFallbackSeverity(transcript) {
  const userText = transcript.filter(m => m.role === 'user').map(m => m.content).join(' ');
  const match = userText.match(/\b([1-9]|10)(\/10)?\b/);
  if (match) {
    return `${match[1]}/10`;
  }
  return 'Unspecified rating';
}

function fallbackStructuring(transcript) {
  const userMessages = transcript
    .filter((m) => m.role === 'user')
    .map((m) => m.content.trim())
    .filter(msg => !['nah', 'no', 'none', 'nope', "that's all", 'that is all', 'नहीं', 'இல்லை'].includes(msg.toLowerCase()));
  
  const fullText = userMessages.join(' ');
  const lowerText = fullText.toLowerCase();

  const redFlags = [];
  if (lowerText.includes('10') || lowerText.includes('9') || lowerText.includes('8') || lowerText.includes('severe pain') || lowerText.includes('दर्द') || lowerText.includes('வலி')) {
    redFlags.push('Severe pain rating');
  }
  if (lowerText.includes('nose bleed') || lowerText.includes('nosebleed') || lowerText.includes('bleeding') || lowerText.includes('खून') || lowerText.includes('இரத்தம்')) {
    redFlags.push('Active bleeding / Epistaxis');
  }
  if (lowerText.includes('chest pain') || lowerText.includes('छाती') || lowerText.includes('நெஞ்சு')) redFlags.push('Chest pain reported');
  if (lowerText.includes('breathing') || lowerText.includes('सांस') || lowerText.includes('மூச்சு')) redFlags.push('Respiratory discomfort');

  return {
    chief_complaint: userMessages[0] || 'Patient symptom intake',
    symptom_timeline: 'Recent onset',
    severity_self_reported: extractFallbackSeverity(transcript),
    relevant_history: 'No history provided',
    red_flags: redFlags
  };
}
