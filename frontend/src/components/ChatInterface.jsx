import React, { useState, useRef, useEffect } from 'react';
import {
  Send, Bot, User, Stethoscope, Sparkles, RefreshCw, SkipForward, Thermometer,
  Mic, MicOff, Volume2, Globe, VolumeX, ChevronUp, ChevronDown, MessageSquare
} from 'lucide-react';

export const INTAKE_QUESTIONS_BY_LANG = {
  en: [
    { key: 'name', label: "What's the patient's full name?", required: true, type: 'text', placeholder: 'e.g. John Doe' },
    { key: 'age', label: "Age?", required: true, type: 'number', placeholder: 'e.g. 34' },
    { key: 'gender', label: "Gender?", required: true, type: 'gender', placeholder: 'Select gender below...' },
    { key: 'contact', label: "Contact number?", required: false, type: 'text', placeholder: 'e.g. +1 555-0192 (or click Skip)' },
    { key: 'temp', label: "Temperature?", required: false, type: 'temp', placeholder: 'e.g. 98.6 (or click Skip)' },
    { key: 'height', label: "Height (cm)?", required: false, type: 'number', placeholder: 'e.g. 175 (or click Skip)' },
    { key: 'weight', label: "Weight (kg)?", required: false, type: 'number', placeholder: 'e.g. 70 (or click Skip)' },
    { key: 'bp', label: "Blood pressure? (e.g. 120/80)", required: false, type: 'text', placeholder: 'e.g. 120/80 (or click Skip)' },
    { key: 'pulse', label: "Pulse/heart rate (bpm)?", required: false, type: 'number', placeholder: 'e.g. 72 (or click Skip)' },
    { key: 'symptoms', label: "Thank you! Demographics and vitals recorded. What symptoms or health concerns bring you in today?", required: true, type: 'text', placeholder: 'Describe your symptoms...' }
  ],
  hi: [
    { key: 'name', label: "मरीज़ का पूरा नाम क्या है?", required: true, type: 'text', placeholder: 'जैसे: रमेश कुमार' },
    { key: 'age', label: "उम्र कितनी है?", required: true, type: 'number', placeholder: 'जैसे: 34' },
    { key: 'gender', label: "लिंग (Gender)?", required: true, type: 'gender', placeholder: 'नीचे लिंग चुनें...' },
    { key: 'contact', label: "संपर्क नंबर?", required: false, type: 'text', placeholder: 'जैसे: +91 9876543210 (या Skip दबाएं)' },
    { key: 'temp', label: "शरीर का तापमान?", required: false, type: 'temp', placeholder: 'जैसे: 98.6 (या Skip दबाएं)' },
    { key: 'height', label: "लंबाई (सेमी)?", required: false, type: 'number', placeholder: 'जैसे: 175 (या Skip दबाएं)' },
    { key: 'weight', label: "वजन (किग्रा)?", required: false, type: 'number', placeholder: 'जैसे: 70 (या Skip दबाएं)' },
    { key: 'bp', label: "रक्तचाप (BP)?", required: false, type: 'text', placeholder: 'जैसे: 120/80 (या Skip दबाएं)' },
    { key: 'pulse', label: "पल्स / हृदय गति (bpm)?", required: false, type: 'number', placeholder: 'जैसे: 72 (या Skip दबाएं)' },
    { key: 'symptoms', label: "धन्यवाद! जनसांख्यिकी और महत्वपूर्ण आंकड़े दर्ज किए गए। आज क्या लक्षण या स्वास्थ्य चिंताएं हैं?", required: true, type: 'text', placeholder: 'अपने लक्षणों का वर्णन करें...' }
  ],
  ta: [
    { key: 'name', label: "நோயாளியின் முழுப் பெயர் என்ன?", required: true, type: 'text', placeholder: 'எ.கா. குமார்' },
    { key: 'age', label: "வயது?", required: true, type: 'number', placeholder: 'எ.கா. 34' },
    { key: 'gender', label: "பாலினம் (Gender)?", required: true, type: 'gender', placeholder: 'கீழே தேர்ந்தெடுக்கவும்...' },
    { key: 'contact', label: "தொடர்பு எண்?", required: false, type: 'text', placeholder: 'எ.கா. +91 9876543210 (அல்லது Skip அழுத்தவும்)' },
    { key: 'temp', label: "உடல் வெப்பநிலை?", required: false, type: 'temp', placeholder: 'எ.கா. 98.6 (அல்லது Skip அழுத்தவும்)' },
    { key: 'height', label: "உயரம் (செ.மீ)?", required: false, type: 'number', placeholder: 'எ.கா. 175 (அல்லது Skip அழுத்தவும்)' },
    { key: 'weight', label: "எடை (கிலோ)?", required: false, type: 'number', placeholder: 'எ.கா. 70 (அல்லது Skip அழுத்தவும்)' },
    { key: 'bp', label: "இரத்த அழுத்தம் (BP)?", required: false, type: 'text', placeholder: 'எ.கா. 120/80 (அல்லது Skip அழுத்தவும்)' },
    { key: 'pulse', label: "நாடித் துடிப்பு (Pulse bpm)?", required: false, type: 'number', placeholder: 'எ.கா. 72 (அல்லது Skip அழுத்தவும்)' },
    { key: 'symptoms', label: "நன்றி! விவரங்கள் பதிவு செய்யப்பட்டன. இன்று உங்களுக்கு என்ன அறிகுறிகள் அல்லது சுகாதார கவலைகள் உள்ளன?", required: true, type: 'text', placeholder: 'உங்கள் அறிகுறிகளை விவரிக்கவும்...' }
  ]
};

export const INTAKE_QUESTIONS = INTAKE_QUESTIONS_BY_LANG.en;

const SAMPLE_PROMPTS_BY_LANG = {
  en: [
    "I've had a severe headache for 3 days",
    "Severe chest discomfort radiating to left arm",
    "Sharp abdominal pain & nausea after meals"
  ],
  hi: [
    "मुझे 3 दिनों से बहुत तेज सिरदर्द है",
    "सीने में तेज दर्द जो बाएं हाथ तक जा रहा है",
    "खाने के बाद पेट में तेज दर्द और उल्टी जैसा लग रहा है"
  ],
  ta: [
    "எனக்கு 3 நாட்களாக கடுமையான தலைவலி உள்ளது",
    "இடது கை வரை பரவும் கடுமையான நெஞ்சு வலி",
    "சாப்பிட்ட பிறகு கடுமையான வயிற்று வலி மற்றும் குமட்டல்"
  ]
};

export default function ChatInterface({
  messages,
  stage,
  intakeStep,
  demographics,
  vitals,
  selectedLanguage,
  onSelectLanguage,
  isLoading,
  onIntakeSubmit,
  onIntakeSkip,
  onSendMessage,
  onReset,
  isClinicianView = false
}) {
  const [inputMessage, setInputMessage] = useState('');
  const [tempUnit, setTempUnit] = useState('°F');
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [isMuted, setIsMuted] = useState(true); // Voice OFF by default
  const [usedMicForLastMsg, setUsedMicForLastMsg] = useState(false);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [isChatExpanded, setIsChatExpanded] = useState(false);
  const [lastSubmittedText, setLastSubmittedText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const currentAudioRef = useRef(null);
  const inputMessageRef = useRef('');
  const submitTimerRef = useRef(null);
  const lastSubmittedStepRef = useRef(null);
  // Prevents onend from double-submitting when toggleListening already handled the result
  const handledByToggleRef = useRef(false);
  // Prevents late onresult callbacks from re-filling the buffer after manual stop
  const stopReceivingResultsRef = useRef(false);

  const currentLang = selectedLanguage || 'en';
  const intakeQuestions = INTAKE_QUESTIONS_BY_LANG[currentLang] || INTAKE_QUESTIONS_BY_LANG.en;
  const samplePrompts = SAMPLE_PROMPTS_BY_LANG[currentLang] || SAMPLE_PROMPTS_BY_LANG.en;

  const isIntakePhase = stage === 'intake';
  const currentQuestion = isIntakePhase && intakeStep >= 0 ? intakeQuestions[intakeStep] : null;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading, intakeStep, stage]);

  useEffect(() => {
    return () => {
      if (submitTimerRef.current) clearTimeout(submitTimerRef.current);
    };
  }, []);

  // Wipe speech buffer and reset submit lock when moving to next intake question
  useEffect(() => {
    inputMessageRef.current = '';
    setInputMessage('');
    setIsListening(false);
    lastSubmittedStepRef.current = null;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (_) {}
    }
  }, [intakeStep, stage]);

  const processSubmissionRef = useRef(null);

  // Speech Recognition Setup & Language Binding (Skip if clinician view)
  useEffect(() => {
    if (isClinicianView) return;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;

      const langCodeMap = { en: 'en-US', hi: 'hi-IN', ta: 'ta-IN' };
      recognition.lang = langCodeMap[currentLang] || 'en-US';

      recognition.onresult = (event) => {
        // Skip late-arriving results after a manual stop
        if (stopReceivingResultsRef.current) return;
        let transcript = '';
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setInputMessage(transcript);
        inputMessageRef.current = transcript;
      };

      recognition.onerror = (event) => {
        console.warn('Speech recognition error:', event.error);
        
        if (event.error === 'not-allowed') {
          alert('Microphone access was denied. Please allow microphone access in your browser settings (or address bar) to use voice intake.');
        } else if (event.error === 'network') {
          alert('A network error occurred. Speech recognition requires an active internet connection to Google servers.');
        } else if (event.error === 'no-speech') {
          // just let it naturally turn off, no need to alert for silence
        } else if (event.error !== 'aborted') {
          alert(`Speech recognition stopped due to an error: ${event.error}`);
        }

        setIsListening(false);
        stopReceivingResultsRef.current = false;
        handledByToggleRef.current = false;
      };

      recognition.onend = () => {
        setIsListening(false);
        stopReceivingResultsRef.current = false;
        // If toggleListening already handled the submission, skip onend auto-submit
        if (handledByToggleRef.current) {
          handledByToggleRef.current = false;
          inputMessageRef.current = '';
          setInputMessage('');
          return;
        }
        if (inputMessageRef.current.trim()) {
          const textToSubmit = inputMessageRef.current.trim();
          inputMessageRef.current = '';
          setInputMessage('');
          if (processSubmissionRef.current) {
            processSubmissionRef.current(textToSubmit, true);
          }
        }
      };

      recognitionRef.current = recognition;
    } else {
      setSpeechSupported(false);
    }
  }, [currentLang, isClinicianView]);

  // Helper to instantly kill all running HTML5 & Web Speech audio output
  const stopAllAudio = () => {
    if (currentAudioRef.current) {
      try {
        currentAudioRef.current.pause();
        currentAudioRef.current.currentTime = 0;
      } catch (err) {
        console.warn('Error pausing audio:', err);
      }
      currentAudioRef.current = null;
    }
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsAudioPlaying(false);
  };

  const toggleMute = () => {
    setIsMuted((prev) => {
      const nextState = !prev;
      if (nextState) {
        stopAllAudio();
      }
      return nextState;
    });
  };

  useEffect(() => {
    if (isMuted) {
      stopAllAudio();
    }
  }, [isMuted]);

  // TEXT-TO-SPEECH (ElevenLabs Flash v2.5 API with SpeechSynthesis Fallback)
  const speakText = async (text) => {
    if (isClinicianView || isMuted || !text) return;

    stopAllAudio();

    try {
      setIsAudioPlaying(true);
      const response = await fetch('http://localhost:5000/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, language: currentLang })
      });

      if (isMuted) {
        setIsAudioPlaying(false);
        return;
      }

      if (response.ok && response.headers.get('content-type')?.includes('audio/mpeg')) {
        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        const audio = new Audio(audioUrl);
        currentAudioRef.current = audio;
        audio.onended = () => setIsAudioPlaying(false);
        audio.onerror = () => fallbackSpeechSynthesis(text);
        audio.play().catch(() => fallbackSpeechSynthesis(text));
        return;
      }
    } catch (err) {
      console.warn('ElevenLabs TTS failed, using fallback:', err);
    }

    if (!isMuted) {
      fallbackSpeechSynthesis(text);
    }
  };

  const fallbackSpeechSynthesis = (text) => {
    if (isClinicianView || isMuted || !window.speechSynthesis) {
      setIsAudioPlaying(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    const langCodeMap = { en: 'en-US', hi: 'hi-IN', ta: 'ta-IN' };
    utterance.lang = langCodeMap[currentLang] || 'en-US';
    utterance.onend = () => setIsAudioPlaying(false);
    utterance.onerror = () => setIsAudioPlaying(false);
    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    if (!isClinicianView && messages.length > 0 && selectedLanguage && usedMicForLastMsg && !isMuted) {
      const lastMsg = messages[messages.length - 1];
      if (lastMsg.role === 'assistant') {
        speakText(lastMsg.content);
      }
    }
  }, [messages.length, selectedLanguage, isClinicianView, isMuted, usedMicForLastMsg]);

  const processSubmission = (text, isFromMic = false) => {
    if (!text || !text.trim() || isLoading || stage === 'done') return;
    const cleanText = text.trim();
    const lowerText = cleanText.toLowerCase();

    // Prevent trailing speech buffer from submitting twice for the same intake step
    if (isIntakePhase && lastSubmittedStepRef.current === intakeStep) {
      inputMessageRef.current = '';
      setInputMessage('');
      return;
    }

    setInputMessage('');
    inputMessageRef.current = '';

    // Voice / Text Skip command check for optional intake questions
    if (isIntakePhase && currentQuestion && !currentQuestion.required) {
      if (['skip', 'pass', 'next', 'skip question', 'pass question', 'skip it', 'next question'].includes(lowerText)) {
        handleSkip();
        return;
      }
    }

    setLastSubmittedText(cleanText);
    setIsSubmitting(true);

    if (submitTimerRef.current) clearTimeout(submitTimerRef.current);
    submitTimerRef.current = setTimeout(() => {
      setIsSubmitting(false);
    }, 1200);

    if (isFromMic) {
      setUsedMicForLastMsg(true);
      setIsMuted(false);
    } else {
      setUsedMicForLastMsg(false);
    }

    if (isIntakePhase && currentQuestion) {
      lastSubmittedStepRef.current = intakeStep;
      if (typeof onIntakeSubmit === 'function') {
        onIntakeSubmit(currentQuestion.key, cleanText, tempUnit);
      }
    } else {
      if (typeof onSendMessage === 'function') {
        onSendMessage(cleanText);
      }
    }
  };

  // Keep processSubmissionRef fresh on every render to eliminate stale closure bugs in Web Speech listeners
  processSubmissionRef.current = processSubmission;

  const toggleListening = () => {
    if (!recognitionRef.current || isClinicianView) return;

    if (isListening) {
      // Signal: we are handling the result manually — onend should skip auto-submit
      handledByToggleRef.current = true;
      stopReceivingResultsRef.current = true;
      try {
        recognitionRef.current.stop();
      } catch (_) {}
      setIsListening(false);
      if (inputMessageRef.current.trim()) {
        const textToSubmit = inputMessageRef.current.trim();
        inputMessageRef.current = '';
        setInputMessage('');
        if (processSubmissionRef.current) {
          processSubmissionRef.current(textToSubmit, true);
        }
      } else {
        // Nothing to submit — reset the flag so onend doesn't block next time
        handledByToggleRef.current = false;
        stopReceivingResultsRef.current = false;
      }
    } else {
      // Starting a new recording — reset all guards
      handledByToggleRef.current = false;
      stopReceivingResultsRef.current = false;
      try {
        inputMessageRef.current = '';
        setInputMessage('');
        recognitionRef.current.start();
        setIsListening(true);
      } catch (err) {
        console.warn('Could not start recognition:', err);
        try {
          recognitionRef.current.stop();
        } catch (_) {}
        setIsListening(false);
      }
    }
  };

  const handleSubmit = (e) => {
    if (e) e.preventDefault();
    const textToSubmit = inputMessage.trim() || inputMessageRef.current.trim();
    if (!textToSubmit || isLoading || stage === 'done') return;

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }

    processSubmission(textToSubmit, false);
  };

  const handleGenderSelect = (genderValue) => {
    if (!isIntakePhase) return;
    processSubmission(genderValue, false);
  };

  const handleSkip = () => {
    if (!isIntakePhase || !currentQuestion || currentQuestion.required) return;
    onIntakeSkip(currentQuestion.key);
    setInputMessage('');
    inputMessageRef.current = '';
  };

  const handlePromptClick = (text) => {
    if (isLoading || stage === 'done' || isIntakePhase) return;
    processSubmission(text, false);
  };

  // Extract latest assistant message or intake question label
  const activePromptText = isIntakePhase && currentQuestion
    ? currentQuestion.label
    : [...messages].reverse().find((m) => m.role === 'assistant')?.content || 'Describe symptoms or health concerns...';

  return (
    <div className="panel-card" style={{ height: '100%', display: 'flex', flexDirection: 'column', borderRadius: '16px' }}>
      <div className="panel-header">
        <div className="panel-title">
          <Stethoscope size={18} color="#0F6B5C" />
          <span>
            {isClinicianView
              ? 'Receptionist Patient Intake Workspace'
              : !selectedLanguage
              ? 'Patient Language Selection'
              : isIntakePhase
              ? `Patient Demographics & Vitals (${intakeStep + 1}/${intakeQuestions.length})`
              : 'Patient Symptom Conversation'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {!isClinicianView && (
            <button
              type="button"
              className="reset-btn"
              onClick={toggleMute}
              title={isMuted ? 'Unmute AI Voice' : 'Mute AI Voice'}
            >
              {isMuted ? <VolumeX size={13} color="#B42318" /> : <Volume2 size={13} color="#0F6B5C" />}
              <span>{isMuted ? 'Muted' : isAudioPlaying ? 'Speaking...' : 'Voice On'}</span>
            </button>
          )}

          {onReset && (
            <button className="reset-btn" onClick={onReset} title="Start new session">
              <RefreshCw size={12} /> Reset Intake
            </button>
          )}
        </div>
      </div>

      {/* LIVE AGENT PIPELINE STEPPER */}
      <div className="agent-stepper">
        <div className={`stepper-step ${stage === 'intake' ? 'active' : ''}`}>
          <div className="stepper-node">1</div>
          <span>INTAKE ENGINE</span>
        </div>

        <div className={`stepper-line ${stage === 'eliciting' || stage === 'structuring' || stage === 'done' ? 'active' : ''}`} />

        <div className={`stepper-step ${stage === 'eliciting' ? 'active' : ''}`}>
          <div className="stepper-node">2</div>
          <span>ELICITATION AGENT</span>
        </div>

        <div className={`stepper-line ${stage === 'structuring' || stage === 'done' ? 'active' : ''}`} />

        <div className={`stepper-step ${stage === 'structuring' || stage === 'done' ? 'active' : ''}`}>
          <div className="stepper-node">3</div>
          <span>TRIAGE AGENT</span>
        </div>
      </div>

      {/* RECEPTIONIST CLINICIAN VIEW (TEXT-ONLY CHAT WORKSPACE) */}
      {isClinicianView ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: '16px', background: '#FAFAFA' }}>
          {/* Chat Messages Stream */}
          <div className="chat-messages-container" style={{ flex: 1, overflowY: 'auto', paddingRight: '4px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {messages.map((msg, index) => (
              <div key={index} className={`message-bubble ${msg.role}`}>
                <div className="avatar">
                  {msg.role === 'assistant' ? <Bot size={15} /> : <User size={15} />}
                </div>
                <div className="bubble-content" style={{ fontSize: '0.88rem' }}>
                  {msg.content}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="message-bubble assistant">
                <div className="avatar"><Bot size={15} /></div>
                <div className="bubble-content" style={{ fontSize: '0.85rem', color: '#5C6B64' }}>
                  Sentra AI is processing...
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* QUICK TAP CHIPS FOR RECEPTIONIST */}
          {isIntakePhase && currentQuestion?.type === 'gender' && (
            <div className="quick-prompts" style={{ margin: '8px 0', justifyContent: 'flex-start', gap: '8px' }}>
              {['Male', 'Female', 'Other'].map((g) => (
                <button
                  key={g}
                  type="button"
                  className="quick-chip gender-chip"
                  style={{ padding: '6px 14px', borderRadius: '10px', fontSize: '0.85rem' }}
                  onClick={() => handleGenderSelect(g)}
                >
                  {g}
                </button>
              ))}
            </div>
          )}

          {isIntakePhase && currentQuestion?.type === 'temp' && (
            <div style={{ display: 'flex', gap: '8px', margin: '8px 0' }}>
              <button
                type="button"
                className="skip-btn mono-text"
                style={{ padding: '6px 12px', borderRadius: '10px' }}
                onClick={() => setTempUnit(tempUnit === '°F' ? '°C' : '°F')}
              >
                <Thermometer size={14} />
                <span>Unit: {tempUnit}</span>
              </button>
              {!currentQuestion.required && (
                <button type="button" className="skip-btn" style={{ padding: '6px 12px', borderRadius: '10px' }} onClick={handleSkip}>
                  <SkipForward size={14} />
                  <span>Skip</span>
                </button>
              )}
            </div>
          )}

          {/* INPUT FORM BAR FOR RECEPTIONIST */}
          <form className="chat-input-area" onSubmit={handleSubmit} style={{ marginTop: '8px', borderRadius: '12px', background: '#FFFFFF', border: '1px solid var(--border-color)', padding: '6px 10px' }}>
            <input
              type="text"
              className="chat-input"
              placeholder={isIntakePhase && currentQuestion ? currentQuestion.placeholder || "Type receptionist response..." : "Type symptoms or intake details..."}
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              disabled={isLoading}
              autoFocus
            />

            {isIntakePhase && currentQuestion && !currentQuestion.required && (
              <button type="button" className="skip-btn" onClick={handleSkip}>
                <SkipForward size={14} />
                <span>Skip</span>
              </button>
            )}

            <button
              type="submit"
              className="send-btn"
              disabled={isLoading || !inputMessage.trim()}
            >
              <Send size={14} />
              <span>Send</span>
            </button>
          </form>
        </div>
      ) : !selectedLanguage ? (
        <div style={{ padding: '32px 24px', background: '#FAFAFA', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', textAlign: 'center', flex: 1, justifyContent: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#0F6B5C', fontWeight: 700, fontSize: '1.05rem' }}>
            <Globe size={20} />
            <span>Select Preferred Language for Patient Intake</span>
          </div>
          <p style={{ fontSize: '0.86rem', color: '#5C6B64', maxWidth: '440px', lineHeight: 1.5 }}>
            Choose your language below to begin voice-first intake. The AI assistant will speak and auto-detect your spoken speech.
          </p>

          <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
            <button
              type="button"
              className="send-btn"
              style={{ padding: '12px 24px', fontSize: '0.95rem', borderRadius: '12px' }}
              onClick={() => onSelectLanguage('en')}
            >
              English
            </button>
            <button
              type="button"
              className="send-btn"
              style={{ padding: '12px 24px', fontSize: '0.95rem', borderRadius: '12px' }}
              onClick={() => onSelectLanguage('hi')}
            >
              हिंदी (Hindi)
            </button>
            <button
              type="button"
              className="send-btn"
              style={{ padding: '12px 24px', fontSize: '0.95rem', borderRadius: '12px' }}
              onClick={() => onSelectLanguage('ta')}
            >
              தமிழ் (Tamil)
            </button>
          </div>
        </div>
      ) : (
        /* PRIMARY VOICE-FIRST CENTRAL MIC INTERFACE (FOR PATIENT PORTAL ONLY) */
        <div className="symptom-voice-container">
          {/* 1. LIVE TRANSCRIPTION & AI PROMPT BOX ABOVE MIC */}
          <div className="transcription-box-top">
            <div className="transcription-label">
              <Sparkles size={14} color="#0F6B5C" />
              <span>
                {isListening
                  ? (currentLang === 'hi' ? 'आवाज़ ट्रांसक्रिप्शन (सुन रहा है...)' : currentLang === 'ta' ? 'குரல் உரை (கேட்கிறது...)' : 'Voice Transcription Active')
                  : (currentLang === 'hi' ? 'सेंट्रा सहायक प्रश्न' : currentLang === 'ta' ? 'சென்ட்ரா உதவி கேள்வி' : 'Sentra Intake Prompt')}
              </span>
            </div>

            <div className="transcription-text">
              {isListening
                ? inputMessage || (currentLang === 'hi' ? 'बोलें... आपका वाक्य यहाँ दिखाई देगा' : currentLang === 'ta' ? 'பேசுங்கள்... உங்கள் உரை இங்கு தோன்றும்' : 'Speak now... your speech will transcribe live here')
                : isSubmitting
                ? `✓ Recorded: "${lastSubmittedText}"`
                : activePromptText}
            </div>

            {isListening && (
              <div className="transcription-live-indicator">
                ● Live Speech Recognition Active ({currentLang.toUpperCase()})
              </div>
            )}
          </div>

          {/* 2. CENTRAL BIG MICROPHONE BUTTON — or AI THINKING INDICATOR */}
          <div className="central-mic-wrapper">
            {isLoading ? (
              /* AI THINKING LOADER — replaces mic while waiting for AI response */
              <div className="ai-thinking-loader" title="Sentra AI is processing your response...">
                <div className="ai-thinking-ring" />
                <div className="ai-waveform">
                  {[0.6, 1, 0.7, 1.2, 0.5, 1.1, 0.8, 1.3, 0.6, 1].map((h, i) => (
                    <span
                      key={i}
                      className="ai-wave-bar"
                      style={{ animationDelay: `${i * 0.1}s`, transform: `scaleY(${h})` }}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <button
                type="button"
                className={`central-mic-btn ${isListening ? 'listening' : ''}`}
                onClick={toggleListening}
                disabled={isLoading}
                title={isListening ? 'Stop recording' : 'Tap to speak answer'}
              >
                {isListening ? <MicOff size={40} /> : <Mic size={40} />}
              </button>
            )}
            <span className="central-mic-caption">
              {isLoading
                ? (currentLang === 'hi' ? 'सेंट्रा AI सोच रहा है...' : currentLang === 'ta' ? 'சென்ட்ரா AI யோசிக்கிறது...' : 'Sentra AI is thinking...')
                : isListening
                ? (currentLang === 'hi' ? 'रोकने के लिए दबाएं' : currentLang === 'ta' ? 'நிறுத்த அழுத்தவும்' : 'Recording... Tap to stop')
                : (currentLang === 'hi' ? 'बोलने के लिए माइक दबाएं' : currentLang === 'ta' ? 'பேச மைக்கை அழுத்தவும்' : 'Tap microphone to speak')}
            </span>
          </div>

          {/* QUICK TAP CHIPS (Gender, Temp unit, Skip Question for all optional steps) */}
          {isIntakePhase && currentQuestion && (
            <div style={{ display: 'flex', gap: '8px', marginBottom: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
              {currentQuestion.type === 'gender' && (
                (currentLang === 'hi'
                  ? ['पुरुष', 'महिला', 'अन्य']
                  : currentLang === 'ta'
                  ? ['ஆண்', 'பெண்', 'மற்றவை']
                  : ['Male', 'Female', 'Other']
                ).map((g) => (
                  <button
                    key={g}
                    type="button"
                    className="quick-chip gender-chip"
                    style={{ padding: '8px 16px', borderRadius: '12px', fontSize: '0.88rem' }}
                    onClick={() => handleGenderSelect(g)}
                  >
                    {g}
                  </button>
                ))
              )}

              {currentQuestion.type === 'temp' && (
                <button
                  type="button"
                  className="skip-btn mono-text"
                  style={{ padding: '6px 14px', borderRadius: '10px' }}
                  onClick={() => setTempUnit(tempUnit === '°F' ? '°C' : '°F')}
                >
                  <Thermometer size={14} />
                  <span>Unit: {tempUnit}</span>
                </button>
              )}

              {!currentQuestion.required && (
                <button
                  type="button"
                  className="skip-btn"
                  style={{ padding: '6px 14px', borderRadius: '10px', backgroundColor: '#EBF3F0', color: '#0F6B5C', fontWeight: 600 }}
                  onClick={handleSkip}
                >
                  <SkipForward size={14} />
                  <span>Skip Question</span>
                </button>
              )}
            </div>
          )}

          {!isIntakePhase && stage === 'eliciting' && messages.length <= 4 && (
            <div className="quick-prompts" style={{ margin: '0 auto 8px auto' }}>
              {samplePrompts.map((prompt, idx) => (
                <button
                  key={idx}
                  className="quick-chip"
                  onClick={() => handlePromptClick(prompt)}
                  disabled={isLoading}
                >
                  "{prompt}"
                </button>
              ))}
            </div>
          )}

          {/* 3. ROUNDED EDGE CHAT BUTTON & EXPANDABLE DRAWER BELOW MIC */}
          <div className={`collapsible-chat-wrapper ${isChatExpanded ? 'expanded' : ''}`}>
            <div
              className="collapsible-chat-header"
              onClick={() => setIsChatExpanded(!isChatExpanded)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <MessageSquare size={16} color="#0F6B5C" />
                <span>Conversation Log ({messages.length} messages)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.78rem', color: '#0F6B5C', fontWeight: 600 }}>
                <span>{isChatExpanded ? 'Collapse Chat' : 'Open Chat & Type'}</span>
                {isChatExpanded ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
              </div>
            </div>

            {/* EXPANDABLE CHAT BODY */}
            {isChatExpanded && (
              <div className="collapsible-chat-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {messages.map((msg, index) => (
                    <div key={index} className={`message-bubble ${msg.role}`}>
                      <div className="avatar">
                        {msg.role === 'assistant' ? <Bot size={15} /> : <User size={15} />}
                      </div>
                      <div className="bubble-content" style={{ fontSize: '0.85rem' }}>
                        {msg.content}
                      </div>
                    </div>
                  ))}
                </div>

                <form className="chat-input-area" onSubmit={handleSubmit} style={{ marginTop: '8px', borderRadius: '12px' }}>
                  <input
                    type="text"
                    className="chat-input"
                    placeholder="Or type response here..."
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    disabled={isLoading}
                  />

                  {isIntakePhase && currentQuestion && !currentQuestion.required && (
                    <button type="button" className="skip-btn" onClick={handleSkip}>
                      <SkipForward size={14} />
                      <span>Skip</span>
                    </button>
                  )}

                  <button
                    type="submit"
                    className="send-btn"
                    disabled={isLoading || !inputMessage.trim()}
                  >
                    <Send size={14} />
                    <span>Send</span>
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
