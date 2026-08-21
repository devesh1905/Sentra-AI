import { getOrCreateSession, updateSession, addMessage } from '../store/sessionStore.js';
import { runElicitationAgent } from './elicitationAgent.js';
import { runStructuringAgent } from './structuringAgent.js';
import { runTriageAgent } from './triageAgent.js';

export async function processUserMessage(sessionId, userMessage, language = 'en') {
  const session = getOrCreateSession(sessionId);

  // Store language in session state
  if (language) {
    updateSession(session.sessionId, { language });
  }

  // 1. Append user message
  if (userMessage) {
    addMessage(session.sessionId, 'user', userMessage);
  }

  // 2. Execute ElicitationAgent with selected language
  const elicitationResult = await runElicitationAgent(session.transcript, session.language || language || 'en');

  if (!elicitationResult.done && elicitationResult.question) {
    // Stage remains eliciting
    addMessage(session.sessionId, 'assistant', elicitationResult.question);
    updateSession(session.sessionId, { stage: 'eliciting' });

    return {
      sessionId: session.sessionId,
      reply: elicitationResult.question,
      stage: 'eliciting',
      summary: null,
      triage: null
    };
  }

  // 3. Elicitation is done -> Immediately run StructuringAgent then TriageAgent in sequence (same turn)
  updateSession(session.sessionId, { stage: 'structuring' });

  // Run StructuringAgent (which translates output ALWAYS to Clean English)
  const summaryOutput = await runStructuringAgent(session.transcript);
  
  // Run TriageAgent passing structured summary AND clean vitals
  const triageOutput = await runTriageAgent(summaryOutput, session.vitals || {});

  // Synchronize unified red flags array between summary & triage objects
  if (triageOutput.red_flags && Array.isArray(triageOutput.red_flags)) {
    summaryOutput.red_flags = triageOutput.red_flags;
  }

  const CLOSING_REPLIES = {
    en: "Thank you, I have gathered all necessary information. Here is the structured summary for your clinical visit.",
    hi: "धन्यवाद, मैंने आपकी सभी आवश्यक जानकारी एकत्र कर ली है। आपकी नैदानिक यात्रा का विवरण तैयार है।",
    ta: "நன்றி, தேவையான அனைத்து தகவல்களையும் சேகரித்துவிட்டேன். உங்கள் மருத்துவ விவரங்கள் தயார்."
  };

  const currentLang = session.language || language || 'en';
  const closingReply = CLOSING_REPLIES[currentLang] || CLOSING_REPLIES.en;
  addMessage(session.sessionId, 'assistant', closingReply);

  updateSession(session.sessionId, {
    stage: 'done',
    summary: summaryOutput,
    triage: triageOutput
  });

  return {
    sessionId: session.sessionId,
    reply: closingReply,
    stage: 'done',
    summary: summaryOutput,
    triage: triageOutput
  };
}
