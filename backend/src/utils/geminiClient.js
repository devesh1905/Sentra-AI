import { GoogleGenerativeAI } from '@google/generative-ai';

let genAI = null;

function getGenAIInstance() {
  if (!genAI) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not set in environment.');
    }
    genAI = new GoogleGenerativeAI(apiKey);
  }
  return genAI;
}

/**
 * Call Gemini model (gemini-2.0-flash for high speed) and parse JSON output reliably.
 */
export async function generateGeminiJson({
  systemInstruction,
  prompt,
  history = [],
  agentName = 'GeminiAgent',
  maxTokens = 1500,
  modelOverride = null
}) {
  const ai = getGenAIInstance();
  // Using gemini-3.6-flash for fast, high-quality responses
  const modelName = modelOverride || 'gemini-3.6-flash';
  
  console.log(`\n=================== [${agentName} REQUEST] ===================`);
  console.log(`Model: ${modelName}`);

  const model = ai.getGenerativeModel({
    model: modelName,
    systemInstruction: systemInstruction,
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.1,
      maxOutputTokens: maxTokens
    }
  });

  let contents = [];
  if (history && history.length > 0) {
    contents = history.map((msg) => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }]
    }));
  } else {
    contents = [{ role: 'user', parts: [{ text: prompt }] }];
  }

  let result;
  try {
    result = await model.generateContent({ contents });
  } catch (err) {
    console.warn(`[${agentName}] gemini-3.6-flash failed, retrying with gemini-2.5-flash:`, err.message);
    const fallbackModel = ai.getGenerativeModel({
      model: 'gemini-2.5-flash-lite',
      systemInstruction: systemInstruction,
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.1,
        maxOutputTokens: maxTokens
      }
    });
    result = await fallbackModel.generateContent({ contents });
  }

  const rawText = result.response.text();

  console.log(`\n------------------- [${agentName} RAW LLM RESPONSE] -------------------`);
  console.log(rawText);

  // Robust JSON extraction: strip markdown fences, find first {...} or [...] block
  let cleanedText = rawText
    .replace(/^```(?:json)?\s*/im, '')
    .replace(/\s*```\s*$/im, '')
    .trim();

  // If still not parseable, try to extract first JSON object or array
  if (cleanedText[0] !== '{' && cleanedText[0] !== '[') {
    const objMatch = cleanedText.match(/\{[\s\S]*\}/);
    const arrMatch = cleanedText.match(/\[[\s\S]*\]/);
    if (objMatch) cleanedText = objMatch[0];
    else if (arrMatch) cleanedText = arrMatch[0];
  }

  const parsed = JSON.parse(cleanedText);
  console.log(`\n------------------- [${agentName} PARSED OBJECT] -------------------`);
  console.log(JSON.stringify(parsed, null, 2));
  console.log(`===================================================================\n`);

  return parsed;
}
