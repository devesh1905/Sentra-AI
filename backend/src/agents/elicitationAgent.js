import { generateGeminiJson } from '../utils/geminiClient.js';

const LANGUAGE_NAMES = {
  en: 'English',
  hi: 'Hindi (हिंदी)',
  ta: 'Tamil (தமிழ்)'
};

function getSystemPrompt(language = 'en') {
  const langName = LANGUAGE_NAMES[language] || 'English';

  return `You are ElicitationAgent, a warm and empathetic clinical intake assistant helping a human clinician gather a complete symptom picture from a patient.

YOUR CLINICAL INTERVIEW GOAL:
Gather enough information to build a complete clinical intake. Cover these dimensions ONE AT A TIME (do not ask multiple things at once):
1. ONSET — When did it start? Was it sudden or gradual?
2. QUALITY — What does it feel like? (sharp, dull, throbbing, burning, pressure, etc.)
3. SEVERITY — On a scale of 1–10, how severe is it right now?
4. RADIATION / LOCATION — Where exactly? Does it spread anywhere?
5. ASSOCIATED SYMPTOMS — Any accompanying symptoms? (fever, nausea, vomiting, dizziness, shortness of breath, etc.)
6. RELIEVING / AGGRAVATING FACTORS — Does anything make it better or worse?
7. RELEVANT HISTORY — Any related past conditions, medications, or allergies?

RULES:
- Ask only ONE short question per turn (max 15 words).
- Each question must be contextually relevant to what the patient just said — do not ask generic questions.
- Tone: warm, calm, clinical, non-alarming.
- Language: ALL responses MUST be in ${langName} ONLY.
- After covering at least 4 of the 7 dimensions above (or after 5–6 patient responses), set done=true.
- Set done=true if patient says they have no more symptoms to share.
- NEVER set done=true after fewer than 3 patient responses unless the patient explicitly states there is nothing more to add.

OUTPUT FORMAT (raw JSON only, no markdown):
{
  "done": boolean,
  "question": string | null
}`;
}

export async function runElicitationAgent(transcript, language = 'en') {
  try {
    const userMessages = transcript.filter((m) => m.role === 'user');

    // Require at least 4 patient responses before declaring done
    if (userMessages.length >= 6) {
      return { done: true, question: null };
    }

    // Use the full transcript (up to last 12 messages) for rich context
    const recentTranscript = transcript.slice(-12);
    const formattedHistory = recentTranscript.map((msg) => ({
      role: msg.role === 'user' ? 'user' : 'model',
      content: msg.content,
    }));

    const result = await generateGeminiJson({
      systemInstruction: getSystemPrompt(language),
      history: formattedHistory,
      agentName: 'ElicitationAgent'
    });

    // Respect the AI's done signal only if we have enough responses
    if (result.done && userMessages.length < 3) {
      // Force one more question if AI gave up too early
      return {
        done: false,
        question: result.question || getFallbackQuestion(transcript, language, 0)
      };
    }

    return {
      done: Boolean(result.done),
      question: result.question || null,
    };
  } catch (error) {
    console.error('[ElicitationAgent] Gemini API Error:', error);
    return simulateElicitationFallback(transcript, language);
  }
}

function getFallbackQuestion(transcript, language, index) {
  const userText = transcript.filter(m => m.role === 'user').map(m => m.content.toLowerCase()).join(' ');

  // Symptom-specific fallback questions
  const isHeadache = userText.includes('head') || userText.includes('migraine');
  const isFever = userText.includes('fever') || userText.includes('temperature') || userText.includes('ताप') || userText.includes('காய்ச்சல்');
  const isChest = userText.includes('chest') || userText.includes('heart') || userText.includes('छाती');
  const isStomach = userText.includes('stomach') || userText.includes('abdomen') || userText.includes('nausea') || userText.includes('vomit');

  const SYMPTOM_QUESTIONS = {
    en: {
      headache: [
        "Can you describe the pain — is it throbbing, sharp, or pressure-like?",
        "Where exactly is the headache located?",
        "Does the pain spread to your neck, eyes, or jaw?",
        "How severe is it on a scale of 1 to 10?",
        "Do you have any sensitivity to light or sound?",
        "Have you had any nausea or vomiting with it?"
      ],
      fever: [
        "How high is your temperature, and when did the fever start?",
        "Do you have chills, sweating, or body aches?",
        "Is there any cough, sore throat, or runny nose?",
        "Have you been around anyone who was sick recently?",
        "Are you currently taking any fever-reducing medications?",
        "Do you have any rash or difficulty breathing?"
      ],
      chest: [
        "Can you describe the chest pain — is it sharp, squeezing, or burning?",
        "Does the pain radiate to your arm, jaw, or back?",
        "When exactly did this start, and did it come on suddenly?",
        "Do you feel short of breath or lightheaded?",
        "Do you have any history of heart problems?",
        "Does anything make the pain better or worse?"
      ],
      stomach: [
        "Where exactly is the pain — upper or lower abdomen?",
        "Is the pain constant or does it come and go?",
        "Have you had any vomiting, diarrhea, or changes in bowel movements?",
        "When did you last eat, and could it be related to food?",
        "Do you have any fever alongside the stomach pain?",
        "Have you had this pain before?"
      ],
      general: [
        "Can you describe exactly how it feels?",
        "On a scale of 1 to 10, how severe is it right now?",
        "When did this start — was it sudden or gradual?",
        "Do you have any other symptoms alongside this?",
        "Does anything make it better or worse?",
        "Do you have any relevant medical history or medications?"
      ]
    },
    hi: {
      headache: [
        "दर्द कैसा है — धड़कने वाला, तेज या दबाव जैसा?",
        "सिरदर्द ठीक किस जगह है?",
        "दर्द गर्दन, आँखों या जबड़े तक फैलता है?",
        "1 से 10 के पैमाने पर दर्द कितना तेज है?",
        "क्या रोशनी या आवाज से तकलीफ होती है?",
        "क्या उल्टी या मतली भी है?"
      ],
      fever: [
        "बुखार कब से है और तापमान कितना है?",
        "क्या ठंड लगना, पसीना आना या बदन दर्द है?",
        "क्या खाँसी, गले में दर्द या नाक बहना है?",
        "क्या हाल ही में किसी बीमार व्यक्ति के संपर्क में आए?",
        "क्या आप कोई बुखार की दवा ले रहे हैं?",
        "क्या साँस लेने में तकलीफ है?"
      ],
      general: [
        "यह कैसा महसूस होता है — तेज, जलन या दबाव?",
        "1 से 10 में कितना तकलीफदेह है?",
        "यह कब शुरू हुआ — अचानक या धीरे-धीरे?",
        "इसके साथ कोई और लक्षण हैं?",
        "कुछ करने से आराम मिलता है?",
        "कोई पुरानी बीमारी या दवाई है?"
      ]
    },
    ta: {
      headache: [
        "வலி எப்படி உள்ளது — துடிக்கிறதா, கூர்மையாகவா, அல்லது அழுத்தம் போலவா?",
        "தலைவலி சரியாக எங்கே உள்ளது?",
        "வலி கழுத்து, கண்கள் அல்லது தாடைக்கு பரவுகிறதா?",
        "1 முதல் 10 வரை தீவிரம் எவ்வளவு?",
        "ஒளி அல்லது சத்தத்தால் அசௌகரியம் உள்ளதா?",
        "குமட்டல் அல்லது வாந்தி உள்ளதா?"
      ],
      fever: [
        "காய்ச்சல் எப்போது தொடங்கியது மற்றும் வெப்பநிலை எவ்வளவு?",
        "குளிர், வியர்வை அல்லது உடல் வலி உள்ளதா?",
        "இருமல், தொண்டை வலி அல்லது மூக்கு ஒழுகுதல் உள்ளதா?",
        "சமீபத்தில் நோய்வாய்ப்பட்ட யாரோடாவது தொடர்பு இருந்ததா?",
        "காய்ச்சல் மருந்து எடுத்துக்கொள்கிறீர்களா?",
        "சுவாசிக்கவோ அல்லது மூச்சு திணறலோ உள்ளதா?"
      ],
      general: [
        "இது எப்படி உணர்கிறீர்கள் — கூர்மையாக, எரிச்சலாக அல்லது அழுத்தம் போலவா?",
        "1 முதல் 10 வரை தீவிரம் எவ்வளவு?",
        "இது எப்போது தொடங்கியது — திடீரென்றா அல்லது மெதுவாகவா?",
        "இதனுடன் வேறு அறிகுறிகள் உள்ளதா?",
        "ஏதாவது நிவாரணம் தருகிறதா?",
        "மருத்துவ வரலாறு அல்லது மருந்துகள் உள்ளதா?"
      ]
    }
  };

  const langQ = SYMPTOM_QUESTIONS[language] || SYMPTOM_QUESTIONS.en;
  let questionList;

  if (isHeadache) questionList = langQ.headache || langQ.general;
  else if (isFever) questionList = langQ.fever || langQ.general;
  else if (isChest) questionList = langQ.chest || langQ.general;
  else if (isStomach) questionList = langQ.stomach || langQ.general;
  else questionList = langQ.general;

  return questionList[Math.min(index, questionList.length - 1)];
}

function simulateElicitationFallback(transcript, language = 'en') {
  const userMessages = transcript.filter((m) => m.role === 'user');
  const count = userMessages.length;

  if (count >= 6) return { done: true, question: null };

  return {
    done: false,
    question: getFallbackQuestion(transcript, language, count - 1)
  };
}
