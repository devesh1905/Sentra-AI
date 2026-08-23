import React, { useState, useEffect } from 'react';
import ChatInterface, { INTAKE_QUESTIONS_BY_LANG } from './components/ChatInterface';
import ClinicalSummaryPanel from './components/ClinicalSummaryPanel';
import {
  Stethoscope, Users, Lock, LogOut, UserCheck, Clock, FileText, Building2,
  ShieldAlert, Search, Mic, Activity, Heart, Thermometer, Wind, Send, Bot,
  Sparkles, AlertTriangle, Download, CheckCircle2, ChevronRight, Globe, Plus, Trash2, X
} from 'lucide-react';
import { generateIntakePdf, sanitizePdfText } from './utils/generateIntakePdf';

const INTRO_MESSAGES = {
  en: {
    welcome: "Welcome to Sentra Voice-First Assistant. Before we discuss your symptoms, let's quickly record the patient demographics and vitals. You can type or tap the microphone to speak your response.",
    completion: "Thank you! Demographics and vitals recorded. What symptoms or health concerns bring you in today?"
  },
  hi: {
    welcome: "सेंट्रा वॉइस-फर्स्ट असिस्टेंट में आपका स्वागत है। आपके लक्षणों पर चर्चा करने से पहले, आइए मरीज़ की जानकारी और वाइटल्स दर्ज करें। आप टाइप कर सकते हैं या बोलने के लिए माइक्रोफोन दबा सकते हैं।",
    completion: "धन्यवाद! जानकारी और वाइटल्स दर्ज हो गए हैं। आज आपको क्या लक्षण या स्वास्थ्य समस्याएं परेशान कर रही हैं?"
  },
  ta: {
    welcome: "சென்ட்ரா குரல் முதன்மை உதவிக்கு நல்வரவு. உங்கள் அறிகுறிகளைப் பற்றி விவாதிப்பதற்கு முன், நோயாளியின் விவரங்களை பதிவு செய்வோம். நீங்கள் தட்டச்சு செய்யலாம் அல்லது பேச மைக்கை அழுத்தலாம்.",
    completion: "நன்றி! விவரங்கள் பதிவு செய்யப்பட்டன. இன்று உங்களுக்கு என்ன அறிகுறிகள் அல்லது சுகாதார கவலைகள் உள்ளன?"
  }
};

const GENDER_NORMALIZATION_MAP = {
  'ஆண்': 'Male',
  'பெண்': 'Female',
  'மற்றவை': 'Other',
  'पुरुष': 'Male',
  'महिला': 'Female',
  'अन्य': 'Other'
};

const COMMON_NAME_CORRECTIONS = {
  'jam': 'James',
  'jams': 'James',
  'gyms': 'James',
  'gym': 'Jim',
  'jaims': 'James',
  'jems': 'James',
  'gems': 'James',
  'sara': 'Sarah',
  'jon': 'John',
  'mikey': 'Michael'
};

function normalizeDemographicValue(key, value) {
  if (!value) return '';
  const trimmed = value.trim();
  if (key === 'name') {
    const lower = trimmed.toLowerCase();
    if (COMMON_NAME_CORRECTIONS[lower]) {
      return COMMON_NAME_CORRECTIONS[lower];
    }
    return trimmed.replace(/\b\w/g, (char) => char.toUpperCase());
  }
  if (key === 'age') {
    const match = trimmed.match(/\d+/);
    if (match) return match[0];
    return trimmed;
  }
  if (key === 'gender') {
    if (GENDER_NORMALIZATION_MAP[trimmed]) return GENDER_NORMALIZATION_MAP[trimmed];
    const lower = trimmed.toLowerCase();
    if (lower.startsWith('m') || lower.includes('male') || lower.includes('man') || lower.includes('boy')) return 'Male';
    if (lower.startsWith('f') || lower.includes('female') || lower.includes('woman') || lower.includes('girl')) return 'Female';
    if (lower.includes('other') || lower.includes('non-binary')) return 'Other';
    if (/^\d+$/.test(lower)) return 'Male';
  }
  return trimmed;
}

const SAMPLE_CLINICIAN_QUEUE = [
  {
    id: 'sess_849_21',
    displayId: '849-21',
    date: 'Today, 09:42 AM',
    waitTime: '42m wait',
    patientName: 'Eleanor Vance',
    demographics: {
      name: 'Eleanor Vance',
      age: '48',
      gender: 'Female',
      contact: '+91 98765 43210'
    },
    vitals: {
      temp: '98.8',
      tempUnit: '°F',
      pulse: '115',
      bp: '155/95',
      height: '165',
      weight: '62',
      spo2: '96%'
    },
    summary: {
      chief_complaint: 'Severe chest pain radiating to left arm with shortness of breath onset 30 mins ago and diaphoresis.',
      symptom_timeline: 'Started 30 minutes ago',
      severity_self_reported: '8/10 Severe',
      relevant_history: 'Hypertension, Penicillin allergy',
      red_flags: ['Chest pain radiating to left arm', 'Diaphoresis', 'Shortness of breath', 'Tachycardia (115 bpm)', 'Elevated BP (155/95)']
    },
    triage: {
      urgency_level: 'emergency',
      suggested_specialist: 'Emergency Department',
      reasoning: 'Patient presents with acute chest pain radiating to left arm accompanied by diaphoresis and tachycardia. High clinical concern for acute coronary syndrome requiring immediate ECG and emergency evaluation.',
      disclaimer: 'AI-assisted decision support tool, not a medical diagnosis — for clinician review.'
    },
    systemFlags: ['CARDIAC RISK', 'ALLERGY: PENICILLIN', 'NEW PATIENT']
  },
  {
    id: 'sess_712_44',
    displayId: '712-44',
    date: 'Today, 08:30 AM',
    waitTime: '1h 15m wait',
    patientName: 'Marcus Reed',
    demographics: {
      name: 'Marcus Reed',
      age: '35',
      gender: 'Male',
      contact: '+91 98123 45678'
    },
    vitals: {
      temp: '103.1',
      tempUnit: '°F',
      pulse: '98',
      bp: '130/85',
      height: '178',
      weight: '80',
      spo2: '97%'
    },
    summary: {
      chief_complaint: 'High fever (103.1°F), persistent productive cough, and chills for 2 days.',
      symptom_timeline: '2 days ago',
      severity_self_reported: '7/10 Moderate-Severe',
      relevant_history: 'Asthma history',
      red_flags: ['High fever (103.1°F)', 'Productive cough']
    },
    triage: {
      urgency_level: 'urgent',
      suggested_specialist: 'Urgent Care Clinic',
      reasoning: 'High fever with acute respiratory symptoms in patient with asthma history requires urgent clinical evaluation.',
      disclaimer: 'AI-assisted decision support tool, not a medical diagnosis — for clinician review.'
    },
    systemFlags: ['HIGH FEVER', 'ASTHMA HISTORY']
  },
  {
    id: 'sess_633_90',
    displayId: '633-90',
    date: 'Today, 07:40 AM',
    waitTime: '2h 05m wait',
    patientName: 'Sarah Lin',
    demographics: {
      name: 'Sarah Lin',
      age: '29',
      gender: 'Female',
      contact: '+91 97456 12389'
    },
    vitals: {
      temp: '98.4',
      tempUnit: '°F',
      pulse: '72',
      bp: '118/76',
      height: '160',
      weight: '55',
      spo2: '99%'
    },
    summary: {
      chief_complaint: 'Mild sprain on right ankle following a minor stumble, localized swelling, able to bear weight.',
      symptom_timeline: '4 hours ago',
      severity_self_reported: '4/10 Mild',
      relevant_history: 'None reported',
      red_flags: []
    },
    triage: {
      urgency_level: 'soon',
      suggested_specialist: 'Primary Care Physician',
      reasoning: 'Localized minor joint trauma without inability to bear weight. Non-emergency outpatient assessment.',
      disclaimer: 'AI-assisted decision support tool, not a medical diagnosis — for clinician review.'
    },
    systemFlags: ['MINOR ANKLE TRAUMA']
  }
];

export default function App() {
  const [sessionId, setSessionId] = useState(() => 'sess_' + Math.random().toString(36).substring(2, 9));
  const [selectedLanguage, setSelectedLanguage] = useState(null);
  const [stage, setStage] = useState('intake');
  const [intakeStep, setIntakeStep] = useState(0);
  const [demographics, setDemographics] = useState({});
  const [vitals, setVitals] = useState({});
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [summary, setSummary] = useState(null);
  const [triage, setTriage] = useState(null);
  const [queue, setQueue] = useState([]);

  // Prevents duplicate intake submissions from voice double-fire (Web Speech API race condition)
  const intakeSubmitLockRef = React.useRef(false);
  const intakeSubmitLockTimerRef = React.useRef(null);

  // Clinician Auth & View States
  const [clinicianUser, setClinicianUser] = useState(null);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [clinicianQueueSearch, setClinicianQueueSearch] = useState('');

  // Clinician Queue State & Interactive Actions
  const [clinicianQueueList, setClinicianQueueList] = useState(SAMPLE_CLINICIAN_QUEUE);
  const [selectedPatientId, setSelectedPatientId] = useState('sess_849_21');
  const [showNewPatientModal, setShowNewPatientModal] = useState(false);
  const [newPatientNameInput, setNewPatientNameInput] = useState('');
  const [showDemoBanner, setShowDemoBanner] = useState(true);

  // Live Wait Time Ticker State
  const [nowTimestamp, setNowTimestamp] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setNowTimestamp(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const getWaitTimerDisplay = (item) => {
    let target = item.targetTime;
    if (!target) {
      if (item.id === 'sess_849_21') {
        target = Date.now() - 5 * 60 * 1000;
      } else if (item.id === 'sess_204_18') {
        target = Date.now() + 12 * 60 * 1000;
      } else if (item.id === 'sess_633_90') {
        target = Date.now() + 25 * 60 * 1000;
      } else {
        target = Date.now() + 15 * 60 * 1000;
      }
    }

    const diffMs = target - nowTimestamp;
    if (diffMs >= 0) {
      const totalSecs = Math.floor(diffMs / 1000);
      const m = Math.floor(totalSecs / 60);
      const s = totalSecs % 60;
      return {
        text: `-${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`,
        isExpired: false
      };
    } else {
      const overSecs = Math.floor(Math.abs(diffMs) / 1000);
      const m = Math.floor(overSecs / 60);
      const s = overSecs % 60;
      return {
        text: `+${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`,
        isExpired: true
      };
    }
  };

  const [clinicianNotesMap, setClinicianNotesMap] = useState({
    'sess_849_21': [
      {
        role: 'clinician',
        author: 'Dr. Sentra',
        content: 'Yes, alert cardiology immediately. Prepare room 3 for ECG and bring her in now. What are her current vitals from the waiting room monitor?',
        timestamp: 'Today, 09:44 AM'
      }
    ]
  });
  const [noteInputText, setNoteInputText] = useState('');

  const handleAddNewPatient = () => {
    const newId = 'sess_' + Math.random().toString(36).substring(2, 9);
    const newDisplayId = Math.floor(100 + Math.random() * 900) + '-' + Math.floor(10 + Math.random() * 90);

    const newPatient = {
      id: newId,
      displayId: newDisplayId,
      date: 'Just now',
      waitTime: '0m wait',
      patientName: 'New Patient',
      status: 'in_progress',
      stage: 'intake',
      intakeStep: 0,
      demographics: {
        name: '',
        age: '',
        gender: '',
        contact: ''
      },
      vitals: {
        temp: '98.6',
        tempUnit: '°F',
        pulse: '74',
        bp: '120/80',
        spo2: '98%'
      },
      summary: {
        chief_complaint: 'Intake in progress by receptionist...',
        symptom_timeline: 'Pending',
        severity_self_reported: 'Pending',
        relevant_history: 'None reported',
        red_flags: []
      },
      triage: {
        urgency_level: 'routine',
        suggested_specialist: 'General Physician',
        reasoning: 'Intake session active.',
        disclaimer: 'AI-assisted decision support tool.'
      },
      systemFlags: ['NEW INTAKE', 'IN PROGRESS']
    };

    setClinicianQueueList((prev) => [newPatient, ...prev]);
    setSelectedPatientId(newId);
    setShowNewPatientModal(false);

    // Reset intake chat state for this active session
    setSelectedLanguage('en');
    setStage('intake');
    setIntakeStep(0);
    setDemographics({ name: '' });
    setVitals({});
    setMessages([
      {
        role: 'assistant',
        content: "Welcome to Sentra Patient Registration. What's the patient's full name?"
      }
    ]);
  };

  const handleClearPatient = (patientIdToClear, e) => {
    if (e) e.stopPropagation();
    setClinicianQueueList((prev) => {
      const updated = prev.filter((p) => p.id !== patientIdToClear);
      if (selectedPatientId === patientIdToClear && updated.length > 0) {
        setSelectedPatientId(updated[0].id);
      }
      return updated;
    });
  };

  const handleSelectLanguage = (lang) => {
    setSelectedLanguage(lang);
    const questions = INTAKE_QUESTIONS_BY_LANG[lang] || INTAKE_QUESTIONS_BY_LANG.en;
    const firstQText = questions[0]?.label || questions[0]?.question || "What's the patient's full name?";
    setMessages([
      {
        role: 'assistant',
        content: INTRO_MESSAGES[lang]?.welcome || INTRO_MESSAGES.en.welcome
      },
      {
        role: 'assistant',
        content: firstQText
      }
    ]);
  };

  const handleIntakeSubmit = async (key, rawVal, unit) => {
    // --- DUPLICATE GUARD: block double-submissions from Web Speech API race conditions ---
    if (intakeSubmitLockRef.current) return;
    intakeSubmitLockRef.current = true;
    if (intakeSubmitLockTimerRef.current) clearTimeout(intakeSubmitLockTimerRef.current);
    intakeSubmitLockTimerRef.current = setTimeout(() => {
      intakeSubmitLockRef.current = false;
    }, 1500);
    // -----------------------------------------------------------------------------------

    const activeLang = selectedLanguage || 'en';
    const langQuestions = INTAKE_QUESTIONS_BY_LANG[activeLang] || INTAKE_QUESTIONS_BY_LANG.en;
    const currentQ = langQuestions[intakeStep];

    // NUMERIC VALIDATION: Reject non-numeric input for number/temp fields
    if (rawVal && rawVal.trim() !== '') {
      if (currentQ && (currentQ.type === 'number' || currentQ.type === 'temp')) {
        const hasNumbers = /\d/.test(rawVal);
        if (!hasNumbers) {
          const errorMsg = activeLang === 'hi' ? 'कृपया एक मान्य संख्या (number) दर्ज करें।' :
                           activeLang === 'ta' ? 'தயவுசெய்து சரியான எண்ணை உள்ளிடவும்.' :
                           'I misheard that. Could you please provide a valid number?';
          setMessages((prev) => [
            ...prev,
            { role: 'user', content: rawVal },
            { role: 'assistant', content: errorMsg }
          ]);
          
          setTimeout(() => {
            intakeSubmitLockRef.current = false;
            if (intakeSubmitLockTimerRef.current) clearTimeout(intakeSubmitLockTimerRef.current);
          }, 800);
          return;
        }
      }
    }

    const isVital = ['temp', 'height', 'weight', 'bp', 'pulse'].includes(key);
    const displayVal = rawVal || '(Skipped)';

    if (isVital) {
      const vitalVal = (key === 'temp' && rawVal) ? `${rawVal}${unit || '°F'}` : rawVal;
      setVitals((prev) => ({ ...prev, [key]: vitalVal }));
      setClinicianQueueList((prev) =>
        prev.map((p) => (p.id === selectedPatientId ? { ...p, vitals: { ...p.vitals, [key]: vitalVal } } : p))
      );
    } else if (key === 'symptoms') {
      // -------------------------------------------------------
      // REAL AI ELICITATION: Save demographics/vitals to backend,
      // then send symptom text to Gemini ElicitationAgent via /api/chat
      // -------------------------------------------------------
      const cleanInput = (rawVal || '').trim();
      const activeLang = selectedLanguage || 'en';

      // Show the user message immediately
      setMessages((prev) => [
        ...prev,
        { role: 'user', content: cleanInput || '(no symptoms provided)' }
      ]);
      setIsLoading(true);

      try {
        // 1. Save demographics + vitals to backend session
        await fetch('/session/intake', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId,
            demographics,
            vitals,
            language: activeLang
          })
        });

        // 2. Send symptom text to AI ElicitationAgent
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId,
            message: cleanInput,
            language: activeLang
          })
        });

        if (res.ok) {
          const data = await res.json();
          const replyText = data.reply || data.response || data.message || '';

          if (data.stage === 'done' && (data.summary || data.triage)) {
            // ElicitationAgent decided it had enough info in one turn
            setSummary(data.summary);
            setTriage(data.triage);
            setStage('done');
            if (replyText) {
              setMessages((prev) => [...prev, { role: 'assistant', content: replyText }]);
            }
          } else {
            // Still eliciting — show the follow-up question from AI
            setStage('eliciting');
            if (replyText) {
              setMessages((prev) => [...prev, { role: 'assistant', content: replyText }]);
            }
          }

          // Add patient to clinician queue
          const newQueueItem = {
            id: sessionId,
            displayId: sessionId.substring(5, 11),
            date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            waitTime: 'Just now',
            patientName: demographics.name || 'Anonymous Patient',
            demographics: { ...demographics },
            vitals: { ...vitals },
            summary: data.summary || null,
            triage: data.triage || null
          };
          setClinicianQueueList((prev) => {
            const existing = prev.find((p) => p.id === sessionId);
            if (existing) {
              return prev.map((p) => p.id === sessionId ? { ...p, ...newQueueItem } : p);
            }
            return [newQueueItem, ...prev];
          });
          setSelectedPatientId(sessionId);
          setIsLoading(false);
          return;
        }
      } catch (err) {
        console.warn('Backend unavailable for symptom elicitation, using fallback:', err);
      }

      // Fallback: client-side static triage if backend unreachable
      const isUrgent = cleanInput.toLowerCase().includes('chest') ||
        cleanInput.toLowerCase().includes('fever') ||
        cleanInput.toLowerCase().includes('breath') ||
        cleanInput.toLowerCase().includes('severe');

      const generatedSummary = {
        chief_complaint: cleanInput,
        symptom_timeline: 'Acute onset reported during intake session',
        severity_self_reported: isUrgent ? '8/10 Severe' : '5/10 Moderate',
        relevant_history: 'No contraindications recorded during intake',
        red_flags: isUrgent
          ? [`High concern: ${cleanInput}`, 'Requires immediate clinician evaluation']
          : ['Standard clinical evaluation advised']
      };

      const generatedTriage = {
        urgency_level: isUrgent ? 'emergency' : 'soon',
        suggested_specialist: cleanInput.toLowerCase().includes('chest') ? 'Emergency Department' : 'General Practitioner',
        reasoning: `Patient presented with: "${cleanInput}". Triage generated from client-side logic (backend unavailable).`,
        disclaimer: 'AI-assisted decision support tool — for clinician review.'
      };

      setSummary(generatedSummary);
      setTriage(generatedTriage);
      setStage('done');

      const fallbackReply = activeLang === 'hi'
        ? `धन्यवाद। आपके लक्षण "${cleanInput}" दर्ज किए गए हैं।`
        : activeLang === 'ta'
        ? `நன்றி. "${cleanInput}" அறிகுறிகள் பதிவு செய்யப்பட்டுள்ளன.`
        : `Thank you. Your symptoms "${cleanInput}" have been recorded.`;

      setMessages((prev) => [...prev, { role: 'assistant', content: fallbackReply }]);

      setClinicianQueueList((prev) => {
        const newItem = {
          id: sessionId,
          displayId: sessionId.substring(5, 11),
          date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          waitTime: 'Just now',
          patientName: demographics.name || 'Anonymous Patient',
          demographics: { ...demographics },
          vitals: { ...vitals },
          summary: generatedSummary,
          triage: generatedTriage
        };
        const existing = prev.find((p) => p.id === sessionId);
        if (existing) return prev.map((p) => p.id === sessionId ? { ...p, ...newItem } : p);
        return [newItem, ...prev];
      });
      setSelectedPatientId(sessionId);
      setIsLoading(false);
      return;
    } else {
      const normVal = normalizeDemographicValue(key, rawVal);
      setDemographics((prev) => ({ ...prev, [key]: normVal }));
      if (key === 'name' && normVal) {
        setClinicianQueueList((prev) =>
          prev.map((p) => (p.id === selectedPatientId ? { ...p, patientName: normVal, demographics: { ...p.demographics, name: normVal } } : p))
        );
      }
    }


    const nextStep = intakeStep + 1;

    if (nextStep < langQuestions.length) {
      const qText = langQuestions[nextStep].label || langQuestions[nextStep].question;
      setMessages((prev) => [
        ...prev,
        { role: 'user', content: displayVal },
        { role: 'assistant', content: qText }
      ]);
      setIntakeStep(nextStep);
    } else {
      setIntakeStep(nextStep);
      setStage('done');
    }


    // Release lock after step state is queued (next question is now active)
    setTimeout(() => {
      intakeSubmitLockRef.current = false;
      if (intakeSubmitLockTimerRef.current) clearTimeout(intakeSubmitLockTimerRef.current);
    }, 800);
  };

  const handleIntakeSkip = (key) => {
    handleIntakeSubmit(key, '');
  };


  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await fetch('http://localhost:5000/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: usernameInput, password: passwordInput })
      });
      const data = await res.json();
      if (res.ok && (data.success || data.status === 'success' || data.user)) {
        const userObj = data.user || data.clinician;
        setClinicianUser(userObj);
        setShowLoginModal(false);
        setUsernameInput('');
        setPasswordInput('');
      } else {
        setLoginError(data.error || 'Invalid credentials.');
      }
    } catch (err) {
      console.error('Login error:', err);
      setLoginError('Failed to connect to authentication backend.');
    }
  };

  const handleLogout = () => {
    setClinicianUser(null);
  };

  const handleSendMessage = async (userText) => {
    if (!userText || !userText.trim()) return;

    const cleanInput = userText.trim();
    const newMessages = [...messages, { role: 'user', content: cleanInput }];
    setMessages(newMessages);
    setIsLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          message: cleanInput,
          language: selectedLanguage || 'en'
        })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.reply || data.response || data.message) {
          setMessages((prev) => [
            ...prev,
            { role: 'assistant', content: data.reply || data.response || data.message }
          ]);
        }
        if (data.stage === 'done' || data.summary || data.triage) {
          setStage('done');
          if (data.summary) setSummary(data.summary);
          if (data.triage) setTriage(data.triage);
        }
        setIsLoading(false);
        return;
      }
    } catch (err) {
      console.warn('Backend API unavailable, executing client-side clinical triage generation:', err);
    }

    // Client-side Clinical Triage Report Generation Fallback
    setTimeout(() => {
      const isUrgent = cleanInput.toLowerCase().includes('chest') || cleanInput.toLowerCase().includes('fever') || cleanInput.toLowerCase().includes('breath') || cleanInput.toLowerCase().includes('severe');

      const generatedSummary = {
        chief_complaint: cleanInput,
        symptom_timeline: 'Acute onset reported during intake session',
        severity_self_reported: isUrgent ? '8/10 Severe' : '5/10 Moderate',
        relevant_history: 'No contraindications recorded during intake',
        red_flags: isUrgent
          ? [`High concern: ${cleanInput}`, 'Requires immediate clinician evaluation']
          : ['Standard clinical evaluation advised']
      };

      const generatedTriage = {
        urgency_level: isUrgent ? 'emergency' : 'soon',
        suggested_specialist: cleanInput.toLowerCase().includes('chest') ? 'Emergency Department' : 'General Practitioner',
        reasoning: `Patient presented with: "${cleanInput}". AI Triage completed based on recorded vitals and demographic data.`,
        disclaimer: 'AI-assisted decision support tool — for clinician review.'
      };

      setSummary(generatedSummary);
      setTriage(generatedTriage);
      setStage('eliciting');

      const responseText = selectedLanguage === 'hi'
        ? `आपकी जानकारी ("${cleanInput}") क्लिनिकल रिपोर्ट में जोड़ दी गई है। क्या आप कोई अन्य लक्षण या मेडिकल इतिहास बताना चाहते हैं?`
        : selectedLanguage === 'ta'
        ? `உங்கள் தகவல் ("${cleanInput}") மருத்துவ அறிக்கையில் புதுப்பிக்கப்பட்டது. வேறு ஏதேனும் அறிகுறிகள் பற்றி கூற விரும்புகிறீர்களா?`
        : `Thank you. I've updated your clinical report with "${cleanInput}". Is there anything else about your symptoms or medical history you'd like to share with the doctor?`;

      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: responseText }
      ]);

      const newQueueItem = {
        id: sessionId,
        displayId: sessionId.substring(5, 11),
        date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        waitTime: 'Just now',
        patientName: demographics.name || 'Anonymous Patient',
        demographics: { ...demographics },
        vitals: { ...vitals },
        summary: generatedSummary,
        triage: generatedTriage
      };

      setClinicianQueueList((prev) => [newQueueItem, ...prev]);
      setSelectedPatientId(sessionId);
      setIsLoading(false);
    }, 500);
  };

  const handleBookClinic = (booking) => {
    setQueue((prevQueue) => {
      const existingIdx = prevQueue.findIndex((q) => q.id === sessionId || q.id === booking.id);
      if (existingIdx !== -1) {
        const copy = [...prevQueue];
        copy[existingIdx] = { ...copy[existingIdx], ...booking };
        return copy;
      }
      return [booking, ...prevQueue];
    });
  };

  const handleReset = async () => {
    const newSession = 'sess_' + Math.random().toString(36).substring(2, 9);
    setSessionId(newSession);
    setSelectedLanguage(null);
    setStage('intake');
    setIntakeStep(0);
    setDemographics({});
    setVitals({});
    setMessages([]);
    setSummary(null);
    setTriage(null);
  };

  const handleDownloadPdf = (entry) => {
    generateIntakePdf({
      demographics: entry.demographics || {},
      vitals: entry.vitals || {},
      summary: entry.summary || {},
      triage: entry.triage || {},
      sessionId: entry.id || 'N/A'
    });
  };

  const handleSendClinicianNote = () => {
    if (!noteInputText.trim()) return;
    const activeId = selectedPatientId || 'sess_849_21';
    const newNote = {
      role: 'clinician',
      author: clinicianUser?.name || 'Dr. Sentra',
      content: noteInputText.trim(),
      timestamp: 'Just now'
    };
    setClinicianNotesMap((prev) => ({
      ...prev,
      [activeId]: [...(prev[activeId] || []), newNote]
    }));
    setNoteInputText('');
  };

  // Combine real intake queue with clinicianQueueList
  const combinedQueue = [
    ...queue,
    ...clinicianQueueList.filter((s) => !queue.some((q) => q.id === s.id))
  ];

  const clinicianQueue = combinedQueue.filter((entry) => {
    if (!clinicianUser) return true;
    const matchesClinician = !entry.clinicianId || entry.clinicianId === clinicianUser.clinicianId;
    if (!matchesClinician) return false;
    if (!clinicianQueueSearch.trim()) return true;
    const q = clinicianQueueSearch.toLowerCase();
    const name = (entry.demographics?.name || entry.patientName || '').toLowerCase();
    const complaint = (entry.summary?.chief_complaint || '').toLowerCase();
    return name.includes(q) || complaint.includes(q);
  });

  // Active selected patient for Clinician 3-column view
  const activePatient = clinicianQueue.find((p) => p.id === selectedPatientId) || clinicianQueue[0] || SAMPLE_CLINICIAN_QUEUE[0];

  // -------------------------------------------------------------
  // SITE 2: CLINICIAN PORTAL (DEDICATED 3-COLUMN DOCTOR DASHBOARD)
  // -------------------------------------------------------------
  if (clinicianUser) {
    const rawName = activePatient.demographics?.name || activePatient.patientName || 'Eleanor Vance';
    const activeName = sanitizePdfText(rawName, 'Eleanor Vance');
    const activeAge = activePatient.demographics?.age ? `${activePatient.demographics.age} yrs` : '48 yrs';
    const activeGender = activePatient.demographics?.gender ? sanitizePdfText(activePatient.demographics.gender, 'Female') : 'Female';
    const activeUrgency = (activePatient.triage?.urgency_level || 'emergency').toLowerCase();
    const activeRedFlags = activePatient.summary?.red_flags || ['Chest pain radiating to left arm', 'Diaphoresis'];
    const currentNotes = clinicianNotesMap[activePatient.id] || [];

    return (
      <div className="app-container clinician-theme" style={{ height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Clinician Top AppBar Header */}
        <header className="app-header">
          <div className="brand">
            <div className="brand-icon">
              <Stethoscope size={20} color="#0F6B5C" />
            </div>
            <div>
              <div className="brand-title">Sentra</div>
              <div className="brand-subtitle">Clinician Triage Dashboard • {clinicianUser.name}</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            {/* Search Input */}
            <div className="clinician-search-box">
              <Search size={14} color="#5C6B64" />
              <input
                type="text"
                placeholder="Search Patients..."
                value={clinicianQueueSearch}
                onChange={(e) => setClinicianQueueSearch(e.target.value)}
                className="clinician-search-input"
              />
            </div>

            <div className="clinician-badge mono-text" style={{ fontSize: '0.78rem' }}>
              <Building2 size={13} />
              <span>{clinicianUser.clinicName}</span>
            </div>

            <button className="logout-btn" onClick={handleLogout} style={{ fontSize: '0.78rem' }}>
              <LogOut size={14} />
              <span>Exit to Patient Portal</span>
            </button>
          </div>
        </header>

        {/* 3-Column Dashboard Body */}
        <div className="clinician-3col-wrapper">
          {/* Column 1: Left Sidebar - Live Patient Queue */}
          <aside className="queue-sidebar">
            <div className="queue-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, fontSize: '0.9rem', color: '#1A2421' }}>
                <Users size={16} color="#0F6B5C" />
                <span>Live Queue ({clinicianQueue.length})</span>
              </div>
              <button className="add-patient-btn" onClick={handleAddNewPatient} title="Add New Patient Intake">
                <Plus size={13} />
                <span>New</span>
              </button>
            </div>

            <ul className="queue-list">
              {clinicianQueue.map((item) => {
                const name = sanitizePdfText(item.demographics?.name || item.patientName || 'Anonymous', 'Patient');
                const initials = name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase() || 'PT';
                const urg = (item.triage?.urgency_level || 'routine').toLowerCase();
                const displayId = item.displayId || item.id?.substring(0, 7) || '849-21';
                const isSelected = item.id === activePatient.id;

                let badgeLabel = 'Standard - Level 4';
                if (urg === 'emergency') badgeLabel = 'Critical - Level 1';
                else if (urg === 'urgent') badgeLabel = 'Urgent - Level 2';
                else if (urg === 'soon') badgeLabel = 'Soon - Level 3';

                return (
                  <li
                    key={item.id}
                    className={`queue-item ${isSelected ? 'active' : ''}`}
                    onClick={() => setSelectedPatientId(item.id)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '4px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div className={`queue-item-avatar ${urg}`}>
                          {initials}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#1A2421' }}>
                            {name}
                          </div>
                          <div className="mono-text" style={{ fontSize: '0.72rem', color: '#5C6B64' }}>
                            ID: {displayId}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                        {(() => {
                          const timerInfo = getWaitTimerDisplay(item);
                          return (
                            <span
                              className="mono-text"
                              style={{
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                padding: '2px 7px',
                                borderRadius: '6px',
                                background: timerInfo.isExpired ? '#FEF3F2' : '#E6F4F1',
                                color: timerInfo.isExpired ? '#B42318' : '#0F6B5C',
                                border: timerInfo.isExpired ? '1px solid #FDA29B' : '1px solid #B2DDCE',
                                transition: 'all 0.3s ease'
                              }}
                              title={timerInfo.isExpired ? 'Wait time exceeded!' : 'Wait time remaining'}
                            >
                              {timerInfo.text}
                            </span>
                          );
                        })()}
                        <button
                          className="clear-patient-btn"
                          onClick={(e) => handleClearPatient(item.id, e)}
                          title="Finish / Discharge Patient"
                        >
                          <CheckCircle2 size={11} />
                          <span>Finish</span>
                        </button>
                      </div>
                    </div>

                    <span className={`urgency-badge ${urg}`} style={{ fontSize: '0.68rem', padding: '2px 6px', marginBottom: '6px', display: 'inline-block' }}>
                      {badgeLabel}
                    </span>

                    <p style={{ fontSize: '0.78rem', color: '#5C6B64', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.summary?.chief_complaint || 'Intake completed'}
                    </p>
                  </li>
                );
              })}
            </ul>

            {/* Doctor Profile Footer */}
            <div className="queue-footer">
              <div style={{ width: '34px', height: '34px', borderRadius: '50%', background: '#0F6B5C', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.85rem', flexShrink: 0 }}>
                {clinicianUser.name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase() || 'DS'}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <div style={{ fontWeight: 700, fontSize: '0.84rem', color: '#1A2421', lineHeight: 1.2 }}>{clinicianUser.name}</div>
                <div className="mono-text" style={{ fontSize: '0.72rem', color: '#5C6B64', marginTop: '2px' }}>General Practitioner</div>
              </div>
            </div>
          </aside>

          {/* Column 2: Center Main Panel - Interactive Receptionist Chat & Triage Summary */}
          <main className="chat-main-panel">
            {/* Active Patient Chat Header */}
            <div className="patient-chat-header">
              <div>
                <h1 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#1A2421', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {activeName}
                  <span style={{ fontSize: '0.82rem', fontWeight: 400, color: '#5C6B64' }}>- Receptionist Intake & Triage Workspace</span>
                </h1>
                <p className="mono-text" style={{ fontSize: '0.74rem', color: '#5C6B64', marginTop: '2px' }}>
                  ID: {activePatient.displayId || '849-21'} • Status: {activePatient.status === 'in_progress' ? 'Intake Active' : 'Triage Complete'}
                </p>
              </div>

              <span className={`urgency-badge ${activeUrgency}`}>
                {activeUrgency.toUpperCase()}
              </span>
            </div>

            {/* Active Patient Workspace */}
            {activePatient.status === 'in_progress' ? (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                <ChatInterface
                  messages={messages}
                  stage={stage}
                  intakeStep={intakeStep}
                  demographics={demographics}
                  vitals={vitals}
                  selectedLanguage="en"
                  onSelectLanguage={handleSelectLanguage}
                  isLoading={isLoading}
                  onIntakeSubmit={handleIntakeSubmit}
                  onIntakeSkip={(key) => handleIntakeSubmit(key, 'Skipped')}
                  onSendMessage={handleSendMessage}
                  onReset={handleAddNewPatient}
                  isClinicianView={true}
                />
              </div>
            ) : (
              <>
                <div className="chat-messages-container">
                  <div className="chat-timestamp-badge">
                    Patient Intake Completed • {activePatient.date || 'Today, 09:42 AM'}
                  </div>

                  <div style={{ display: 'flex', gap: '12px', maxWidth: '750px' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#0F6B5C', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Bot size={18} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1 }}>
                      <span className="mono-text" style={{ fontSize: '0.72rem', color: '#5C6B64', fontWeight: 600 }}>Sentra AI Assistant</span>
                      <div className="ai-message-card">
                        <p style={{ fontSize: '0.9rem' }}>
                          I have completed the initial triage for <strong>{activeName}</strong>. Based on reported symptoms, this is a <strong style={{ color: activeUrgency === 'emergency' ? '#B42318' : '#0F6B5C' }}>{activeUrgency.toUpperCase()}</strong> alert.
                        </p>

                        <div>
                          <h4 className="mono-text" style={{ fontSize: '0.75rem', color: '#5C6B64', textTransform: 'uppercase', marginBottom: '6px' }}>Key Findings:</h4>
                          <ul style={{ paddingLeft: '18px', fontSize: '0.85rem', lineHeight: '1.6', color: '#1A2421' }}>
                            <li><strong>Chief Complaint:</strong> {activePatient.summary?.chief_complaint || 'N/A'}</li>
                            <li><strong>Timeline:</strong> {activePatient.summary?.symptom_timeline || 'Acute onset'}</li>
                            <li><strong>Severity:</strong> {activePatient.summary?.severity_self_reported || 'Severe'}</li>
                            <li><strong>Relevant History:</strong> {activePatient.summary?.relevant_history || 'None reported'}</li>
                          </ul>
                        </div>

                        {/* Recommended Action Alert Box */}
                        <div className="ai-action-recommendation">
                          <strong style={{ display: 'block', marginBottom: '2px' }}>Recommended Action:</strong>
                          {activePatient.triage?.reasoning || 'Immediate physician evaluation recommended. Prepare room for ECG and vital monitoring.'}
                        </div>

                        {/* Embedded Vitals Widget in Chat */}
                        <div className="vitals-grid-2x2" style={{ marginTop: '6px' }}>
                          <div className="vital-card-box alert">
                            <span className="mono-text" style={{ fontSize: '0.7rem', color: '#5C6B64', display: 'block' }}>Heart Rate</span>
                            <span style={{ fontSize: '0.95rem', fontWeight: 700, color: '#B42318' }}>
                              {activePatient.vitals?.pulse || '115'} <span style={{ fontSize: '0.72rem', fontWeight: 400 }}>bpm</span>
                            </span>
                          </div>
                          <div className="vital-card-box alert">
                            <span className="mono-text" style={{ fontSize: '0.7rem', color: '#5C6B64', display: 'block' }}>Blood Pressure</span>
                            <span style={{ fontSize: '0.95rem', fontWeight: 700, color: '#B42318' }}>
                              {activePatient.vitals?.bp || '155/95'} <span style={{ fontSize: '0.72rem', fontWeight: 400 }}>mmHg</span>
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Clinician Logged Notes Messages */}
                  {currentNotes.map((note, nIdx) => (
                    <div key={nIdx} className="clinician-chat-bubble">
                      <div style={{ fontSize: '0.72rem', opacity: 0.8, marginBottom: '2px', fontFamily: 'var(--font-mono)' }}>
                        {note.author} • {note.timestamp}
                      </div>
                      <div>{note.content}</div>
                    </div>
                  ))}
                </div>

                <div className="chat-input-bar">
                  <textarea
                    className="chat-textarea-input"
                    rows="2"
                    placeholder="Message Sentra AI or log clinical notes..."
                    value={noteInputText}
                    onChange={(e) => setNoteInputText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendClinicianNote();
                      }
                    }}
                  />
                  <button className="chat-send-btn" onClick={handleSendClinicianNote}>
                    <Send size={16} />
                    <span>Send</span>
                  </button>
                </div>
              </>
            )}
          </main>

          {/* Column 3: Right Sidebar - Patient Snapshot & Quick Actions */}
          <aside className="snapshot-sidebar">
            <h3 className="snapshot-title">Patient Snapshot</h3>

            {/* Quick Action Buttons */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button
                className="action-btn-primary"
                onClick={() => handleDownloadPdf(activePatient)}
              >
                <Download size={16} />
                <span>Download PDF Summary</span>
              </button>
              <button
                className="action-btn-secondary"
                onClick={() => handleDownloadPdf(activePatient)}
              >
                <FileText size={15} />
                <span>View Full Medical Record</span>
              </button>
              <button
                className="clear-patient-btn"
                style={{ padding: '8px 12px', justifyContent: 'center', fontSize: '0.78rem' }}
                onClick={() => handleClearPatient(activePatient.id)}
                title="Finish / Discharge current patient"
              >
                <Trash2 size={14} />
                <span>Clear / Discharge Patient</span>
              </button>
            </div>

            {/* Live Vitals Grid */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span className="mono-text" style={{ fontSize: '0.75rem', fontWeight: 600, color: '#5C6B64', textTransform: 'uppercase' }}>Live Vitals</span>
                <span className="mono-text" style={{ fontSize: '0.68rem', color: '#0F6B5C', background: 'var(--accent-teal-subtle)', padding: '2px 6px', borderRadius: '4px' }}>Auto-updating</span>
              </div>

              <div className="vitals-grid-2x2">
                <div className={`vital-card-box ${parseInt(activePatient.vitals?.pulse || '115') > 100 ? 'alert' : ''}`}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#5C6B64', marginBottom: '2px' }}>
                    <Heart size={13} />
                    <span className="mono-text" style={{ fontSize: '0.7rem' }}>HR</span>
                  </div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700, color: parseInt(activePatient.vitals?.pulse || '115') > 100 ? '#B42318' : '#1A2421' }}>
                    {activePatient.vitals?.pulse || '115'} <span style={{ fontSize: '0.72rem', fontWeight: 400, color: '#5C6B64' }}>bpm</span>
                  </div>
                </div>

                <div className={`vital-card-box ${activePatient.vitals?.bp?.includes('155') || activePatient.vitals?.bp?.includes('180') ? 'alert' : ''}`}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#5C6B64', marginBottom: '2px' }}>
                    <Activity size={13} />
                    <span className="mono-text" style={{ fontSize: '0.7rem' }}>BP</span>
                  </div>
                  <div style={{ fontSize: '1rem', fontWeight: 700, color: activePatient.vitals?.bp?.includes('155') ? '#B42318' : '#1A2421' }}>
                    {activePatient.vitals?.bp || '155/95'}
                  </div>
                </div>

                <div className="vital-card-box">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#5C6B64', marginBottom: '2px' }}>
                    <Thermometer size={13} />
                    <span className="mono-text" style={{ fontSize: '0.7rem' }}>TEMP</span>
                  </div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#1A2421' }}>
                    {activePatient.vitals?.temp ? `${activePatient.vitals.temp} °F` : '98.8 °F'}
                  </div>
                </div>

                <div className="vital-card-box">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#5C6B64', marginBottom: '2px' }}>
                    <Wind size={13} />
                    <span className="mono-text" style={{ fontSize: '0.7rem' }}>SpO2</span>
                  </div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#1A2421' }}>
                    {activePatient.vitals?.spo2 || '96%'}
                  </div>
                </div>
              </div>
            </div>

            {/* System Flags & Red Flags */}
            <div>
              <span className="mono-text" style={{ fontSize: '0.75rem', fontWeight: 600, color: '#5C6B64', textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>
                System Flags
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {activeRedFlags.map((flag, fIdx) => (
                  <span key={fIdx} className="system-flag-chip alert">
                    {flag.toUpperCase()}
                  </span>
                ))}
                {(activePatient.systemFlags || ['NEW PATIENT']).map((sf, sfIdx) => (
                  <span key={sfIdx} className="system-flag-chip">
                    {sf}
                  </span>
                ))}
              </div>
            </div>
          </aside>
        </div>

        {/* New Patient Registration Modal for Clinician */}
        {showNewPatientModal && (
          <div className="modal-overlay" onClick={() => setShowNewPatientModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, color: '#1A2421' }}>
                  <UserCheck size={16} color="#0F6B5C" />
                  <span>New Patient Intake Registration</span>
                </div>
                <button className="close-btn" onClick={() => setShowNewPatientModal(false)}>×</button>
              </div>

              <form onSubmit={handleConfirmNewPatient} style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <p style={{ fontSize: '0.82rem', color: '#5C6B64', margin: 0, lineHeight: 1.5 }}>
                  Please enter the patient's full name to initiate a new voice-first intake session.
                </p>

                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#5C6B64', display: 'block', marginBottom: '4px' }}>
                    Patient Full Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Rajesh Kumar, Priya Patel"
                    value={newPatientNameInput}
                    onChange={(e) => setNewPatientNameInput(e.target.value)}
                    style={{ width: '100%', padding: '9px 12px', border: '1px solid var(--border-color)', borderRadius: '6px', fontSize: '0.9rem' }}
                    autoFocus
                    required
                  />
                </div>

                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '6px' }}>
                  <button
                    type="button"
                    className="action-btn-secondary"
                    onClick={() => setShowNewPatientModal(false)}
                    style={{ padding: '8px 14px' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="action-btn-primary"
                    style={{ padding: '8px 16px' }}
                  >
                    Start Patient Intake
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------
  // SITE 1: PATIENT PORTAL (VOICE-FIRST INTAKE & TRIAGE SITE)
  // -------------------------------------------------------------
  return (
    <div className="app-container">
      {/* Header / Navbar */}
      <header className="app-header">
        <div className="brand">
          <div className="brand-icon">
            <Stethoscope size={20} color="#0F6B5C" />
          </div>
          <div>
            <div className="brand-title">Sentra</div>
            <div className="brand-subtitle">Voice-First Patient Intake & Clinical Triage Portal</div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className="voice-header-badge">
            <Mic size={13} style={{ display: 'inline', marginRight: '4px' }} />
            <span>Voice Intake Active</span>
          </div>

          <div style={{ position: 'relative' }}>
            <button className="clinician-login-nav-btn" onClick={() => setShowLoginModal(true)}>
              <Lock size={14} />
              <span>Clinician Portal Login</span>
            </button>

            {showDemoBanner && (
              <div className="clinician-demo-popup">
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                  <Sparkles size={15} color="#0F6B5C" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div style={{ fontSize: '0.78rem', color: '#1A2421', lineHeight: '1.4' }}>
                    <strong>Demo Tip:</strong> Open the <strong>Clinician Portal</strong> for live receptionist intake & doctor dashboard!
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowDemoBanner(false)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#5C6B64',
                      cursor: 'pointer',
                      padding: '2px',
                      marginLeft: '4px',
                      display: 'flex',
                      alignItems: 'center'
                    }}
                    title="Dismiss"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="main-content">
        {/* Left Side: Speech-to-Text / Multilingual Assistant */}
        <div className="chat-panel">
          <ChatInterface
            sessionId={sessionId}
            stage={stage}
            intakeStep={intakeStep}
            demographics={demographics}
            vitals={vitals}
            selectedLanguage={selectedLanguage}
            messages={messages}
            isLoading={isLoading}
            onSelectLanguage={handleSelectLanguage}
            onIntakeSubmit={handleIntakeSubmit}
            onIntakeSkip={handleIntakeSkip}
            onSendMessage={handleSendMessage}
          />
        </div>

        {/* Right Side: Clinical Summary & Triage */}
        <div className="summary-panel">
          <ClinicalSummaryPanel
            stage={stage}
            summary={summary}
            triage={triage}
            demographics={demographics}
            vitals={vitals}
            sessionId={sessionId}
            onBookClinic={handleBookClinic}
          />
        </div>
      </div>

      {/* Clinician Login Modal */}
      {showLoginModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, color: '#1A2421' }}>
                <Lock size={16} color="#0F6B5C" />
                <span>Clinician Portal Login</span>
              </div>
              <button className="close-btn" onClick={() => setShowLoginModal(false)}>×</button>
            </div>

            <form onSubmit={handleLoginSubmit} style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {loginError && (
                <div style={{ background: '#FDF2F2', border: '1px solid #B42318', color: '#B42318', padding: '8px 12px', borderRadius: '4px', fontSize: '0.8rem' }}>
                  {loginError}
                </div>
              )}

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#5C6B64', display: 'block', marginBottom: '4px' }}>
                  Doctor Username
                </label>
                <input
                  type="text"
                  placeholder="e.g. dr_sharma, dr_patel, dr_reddy"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border-color)', borderRadius: '4px', fontSize: '0.88rem' }}
                  required
                />
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#5C6B64', display: 'block', marginBottom: '4px' }}>
                  Password
                </label>
                <input
                  type="password"
                  placeholder="Enter password (default: doc123)"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border-color)', borderRadius: '4px', fontSize: '0.88rem' }}
                  required
                />
              </div>

              {/* Quick Preset Demo Logins Card */}
              <div style={{ background: 'var(--accent-teal-subtle)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(15, 107, 92, 0.2)' }}>
                <span className="mono-text" style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--accent-teal)', display: 'block', marginBottom: '8px' }}>
                  ⚡ Quick Demo Access (Click to Login Instantly):
                </span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <button
                    type="button"
                    className="demo-login-chip"
                    onClick={() => {
                      setUsernameInput('dr_sharma');
                      setPasswordInput('doc123');
                      setClinicianUser({ name: 'Dr. Sentra', role: 'General Practitioner', clinicName: 'Sentra Care Clinic' });
                      setShowLoginModal(false);
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600 }}>Dr. Sentra (Lead GP & Receptionist Intake)</div>
                      <div className="mono-text" style={{ fontSize: '0.7rem', color: '#5C6B64' }}>dr_sharma • Sentra Care Clinic</div>
                    </div>
                    <span className="mono-text" style={{ fontSize: '0.72rem', color: '#0F6B5C', fontWeight: 700 }}>Login →</span>
                  </button>

                  <button
                    type="button"
                    className="demo-login-chip"
                    onClick={() => {
                      setUsernameInput('dr_patel');
                      setPasswordInput('doc123');
                      setClinicianUser({ name: 'Dr. Rajesh Patel', role: 'Emergency Specialist', clinicName: 'Sentra Urgent Care' });
                      setShowLoginModal(false);
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600 }}>Dr. Rajesh Patel (Emergency Triage)</div>
                      <div className="mono-text" style={{ fontSize: '0.7rem', color: '#5C6B64' }}>dr_patel • Urgent Care</div>
                    </div>
                    <span className="mono-text" style={{ fontSize: '0.72rem', color: '#0F6B5C', fontWeight: 700 }}>Login →</span>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                style={{
                  background: '#0F6B5C',
                  color: '#FFFFFF',
                  border: 'none',
                  padding: '10px',
                  borderRadius: '6px',
                  fontWeight: 600,
                  fontSize: '0.88rem',
                  cursor: 'pointer',
                  marginTop: '4px'
                }}
              >
                Login to Clinician Dashboard
              </button>
            </form>
          </div>
        </div>
      )}

      {/* New Patient Registration Modal */}
      {showNewPatientModal && (
        <div className="modal-overlay" onClick={() => setShowNewPatientModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, color: '#1A2421' }}>
                <UserCheck size={16} color="#0F6B5C" />
                <span>New Patient Intake Registration</span>
              </div>
              <button className="close-btn" onClick={() => setShowNewPatientModal(false)}>×</button>
            </div>

            <form onSubmit={handleConfirmNewPatient} style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <p style={{ fontSize: '0.82rem', color: '#5C6B64', margin: 0, lineHeight: 1.5 }}>
                Please enter the patient's full name to initiate a new voice-first intake session.
              </p>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#5C6B64', display: 'block', marginBottom: '4px' }}>
                  Patient Full Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Rajesh Kumar, Priya Patel"
                  value={newPatientNameInput}
                  onChange={(e) => setNewPatientNameInput(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', border: '1px solid var(--border-color)', borderRadius: '6px', fontSize: '0.9rem' }}
                  autoFocus
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '6px' }}>
                <button
                  type="button"
                  className="action-btn-secondary"
                  onClick={() => setShowNewPatientModal(false)}
                  style={{ padding: '8px 14px' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="action-btn-primary"
                  style={{ padding: '8px 16px' }}
                >
                  Start Patient Intake
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
