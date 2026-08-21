import { generateGeminiJson } from '../utils/geminiClient.js';

const LANGUAGE_NAMES = {
  en: 'English',
  hi: 'Hindi (हिंदी)',
  ta: 'Tamil (தமிழ்)'
};

function getSystemPrompt(language = 'en') {
  const langName = LANGUAGE_NAMES[language] || 'English';

  return `You are ElicitationAgent, an empathetic healthcare intake assistant gathering symptom details for a human clinician.

YOUR ROLE & INSTRUCTIONS:
1. Ask ONLY ONE short, clear follow-up question at a time (max 15-20 words).
2. Keep your tone warm, reassuring, professional, and non-alarming.
3. CRITICAL MULTILINGUAL INSTRUCTION: Language is ${langName}. You MUST generate your question ONLY in ${langName} script.
4. If the patient has already described their primary complaint and duration/severity (or after 2-3 exchanges), set done to true and question to null. Do NOT ask redundant questions.

CONTRACT / OUTPUT FORMAT:
You MUST respond ONLY with a raw, valid JSON object:
{
  "done": boolean,
  "question": string | null
}`;
}

export async function runElicitationAgent(transcript, language = 'en') {
  try {
    const userMessages = transcript.filter((m) => m.role === 'user');
    // Fast exit after 2 user responses if sufficient info
    if (userMessages.length >= 3) {
      return { done: true, question: null };
    }

    // Keep only last 4 messages in history for high speed
    const recentTranscript = transcript.slice(-4);
    const formattedHistory = recentTranscript.map((msg) => ({
      role: msg.role === 'user' ? 'user' : 'model',
      content: msg.content,
    }));

    const result = await generateGeminiJson({
      systemInstruction: getSystemPrompt(language),
      history: formattedHistory,
      agentName: 'ElicitationAgent',
      maxTokens: 100
    });

    return {
      done: Boolean(result.done),
      question: result.question || null,
    };
  } catch (error) {
    console.error('[ElicitationAgent] Gemini API Error:', error);
    return simulateElicitationFallback(transcript, language);
  }
}

function simulateElicitationFallback(transcript, language = 'en') {
  const userMessages = transcript.filter((m) => m.role === 'user');
  const count = userMessages.length;
  if (count >= 3) return { done: true, question: null };

  const FALLBACK_QUESTIONS = {
    en: [
      "Can you tell me when this started and how severe it feels on a scale of 1 to 10?",
      "Have you noticed any other symptoms like fever or nausea?"
    ],
    hi: [
      "क्या आप बता सकते हैं कि यह कब शुरू हुआ और दर्द कितना तेज है (1-10)?",
      "क्या आपको बुखार या मिचली जैसे अन्य लक्षण भी हैं?"
    ],
    ta: [
      "இது எப்போது தொடங்கியது மற்றும் இதன் தீவிரம் எவ்வளவு (1-10)?",
      "காய்ச்சல் அல்லது குமட்டல் போன்ற பிற அறிகுறிகள் உள்ளதா?"
    ]
  };

  const list = FALLBACK_QUESTIONS[language] || FALLBACK_QUESTIONS.en;

  if (count >= 1 && count <= 2) {
    return {
      done: false,
      question: list[count - 1]
    };
  }

  return { done: true, question: null };
}
