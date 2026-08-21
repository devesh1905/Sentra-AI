import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
dotenv.config();

const apiKey = process.env.GEMINI_API_KEY;
console.log('Testing API key:', apiKey ? apiKey.substring(0, 10) + '...' : 'NONE');

const ai = new GoogleGenerativeAI(apiKey);

async function testModel(modelName) {
  try {
    const model = ai.getGenerativeModel({ model: modelName });
    const result = await model.generateContent('Say hello in JSON {"hello":"world"}');
    console.log(`✅ Model SUCCESS: ${modelName}`);
    console.log(result.response.text());
    return true;
  } catch (err) {
    console.log(`❌ Model FAILED: ${modelName} -> ${err.message}`);
    return false;
  }
}

async function run() {
  await testModel('gemini-3.6-flash');
}

run();
