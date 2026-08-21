import { jsPDF } from 'jspdf';

const GENDER_MAP = {
  // Tamil
  'ஆண்': 'Male',
  'பெண்': 'Female',
  'மற்றவை': 'Other',
  // Hindi
  'पुरुष': 'Male',
  'महिला': 'Female',
  'अन्य': 'Other',
  // English
  'male': 'Male',
  'female': 'Female',
  'other': 'Other'
};

export function sanitizePdfText(input, fallback = 'Not provided') {
  if (input === null || input === undefined) return fallback;
  const str = String(input).trim();
  if (!str || str === 'Not provided' || str === 'Skipped' || str === 'தவிர்க்கப்பட்டது' || str === 'छोड़ दिया') {
    return fallback;
  }

  // 1. Gender mapping check
  if (GENDER_MAP[str]) return GENDER_MAP[str];
  if (GENDER_MAP[str.toLowerCase()]) return GENDER_MAP[str.toLowerCase()];

  // 2. Non-ASCII character handling (Tamil / Hindi script)
  if (/[^\x00-\x7F]/.test(str)) {
    const asciiPart = str.replace(/[^\x00-\x7F]/g, '').trim();
    if (asciiPart.length > 0) {
      return asciiPart;
    }
    return 'Patient Intake';
  }

  return str;
}

export function generateIntakePdf({ demographics = {}, vitals = {}, summary = {}, triage = {}, sessionId = 'N/A' }) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 14;

  // Colors & Typography
  doc.setFont('Helvetica', 'bold');
  
  // Header Title
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text('Sentra Intake Summary', 14, y);

  // Subtitle / Date Right-aligned
  doc.setFontSize(9);
  doc.setFont('Helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  const nowStr = new Date().toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short'
  });
  doc.text(`Intake Date: ${nowStr}`, pageWidth - 14, y - 2, { align: 'right' });
  doc.text(`Session ID: ${sanitizePdfText(sessionId, 'N/A')}`, pageWidth - 14, y + 3, { align: 'right' });

  y += 8;
  // Header horizontal bar line
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.6);
  doc.line(14, y, pageWidth - 14, y);
  y += 7;

  // Helper function for section headers
  const addSectionHeader = (title) => {
    doc.setFillColor(241, 245, 249);
    doc.rect(14, y, pageWidth - 28, 6, 'F');
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    doc.text(title.toUpperCase(), 17, y + 4.3);
    y += 9;
  };

  // -------------------------------------------------------------
  // SECTION 1: PATIENT DEMOGRAPHICS
  // -------------------------------------------------------------
  addSectionHeader('1. Patient Demographics');

  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);

  const demoName = sanitizePdfText(demographics.name, 'Patient Intake');
  const demoAge = demographics.age ? `${sanitizePdfText(demographics.age)} years` : 'Not provided';
  const demoGender = sanitizePdfText(demographics.gender, 'Not provided');
  const demoContact = sanitizePdfText(demographics.contact, 'Not provided');

  doc.setFont('Helvetica', 'bold'); doc.text('Full Name:', 17, y);
  doc.setFont('Helvetica', 'normal'); doc.text(demoName, 42, y);

  doc.setFont('Helvetica', 'bold'); doc.text('Age:', 110, y);
  doc.setFont('Helvetica', 'normal'); doc.text(demoAge, 122, y);

  y += 6;
  doc.setFont('Helvetica', 'bold'); doc.text('Gender:', 17, y);
  doc.setFont('Helvetica', 'normal'); doc.text(demoGender, 42, y);

  doc.setFont('Helvetica', 'bold'); doc.text('Contact:', 110, y);
  doc.setFont('Helvetica', 'normal'); doc.text(demoContact, 126, y);

  y += 9;

  // -------------------------------------------------------------
  // SECTION 2: VITALS
  // -------------------------------------------------------------
  addSectionHeader('2. Patient Vitals');

  const tempVal = vitals.temp ? `${sanitizePdfText(vitals.temp)} ${vitals.tempUnit || '°F'}` : 'Not provided';
  const heightVal = vitals.height ? `${sanitizePdfText(vitals.height)} cm` : 'Not provided';
  const weightVal = vitals.weight ? `${sanitizePdfText(vitals.weight)} kg` : 'Not provided';
  const bpVal = sanitizePdfText(vitals.bp, 'Not provided');
  const pulseVal = vitals.pulse ? `${sanitizePdfText(vitals.pulse)} bpm` : 'Not provided';

  doc.setFont('Helvetica', 'bold'); doc.text('Temperature:', 17, y);
  doc.setFont('Helvetica', 'normal'); doc.text(tempVal, 44, y);

  doc.setFont('Helvetica', 'bold'); doc.text('Height / Weight:', 110, y);
  doc.setFont('Helvetica', 'normal'); doc.text(`${heightVal} / ${weightVal}`, 142, y);

  y += 6;
  doc.setFont('Helvetica', 'bold'); doc.text('Blood Pressure:', 17, y);
  doc.setFont('Helvetica', 'normal'); doc.text(bpVal, 46, y);

  doc.setFont('Helvetica', 'bold'); doc.text('Pulse / Heart Rate:', 110, y);
  doc.setFont('Helvetica', 'normal'); doc.text(pulseVal, 146, y);

  y += 9;

  // -------------------------------------------------------------
  // SECTION 3: CLINICAL SUMMARY
  // -------------------------------------------------------------
  addSectionHeader('3. Structured Clinical Summary');

  const chiefComplaint = sanitizePdfText(summary.chief_complaint, 'N/A');
  const timeline = sanitizePdfText(summary.symptom_timeline, 'N/A');
  const severity = sanitizePdfText(summary.severity_self_reported, 'N/A');
  const history = sanitizePdfText(summary.relevant_history, 'No relevant history reported');
  const redFlags = (summary.red_flags || []).map((rf) => sanitizePdfText(rf));

  doc.setFont('Helvetica', 'bold'); doc.text('Chief Complaint:', 17, y);
  doc.setFont('Helvetica', 'normal');
  const complaintLines = doc.splitTextToSize(chiefComplaint, pageWidth - 65);
  doc.text(complaintLines, 48, y);
  y += complaintLines.length * 4.5 + 2;

  doc.setFont('Helvetica', 'bold'); doc.text('Symptom Timeline:', 17, y);
  doc.setFont('Helvetica', 'normal'); doc.text(timeline, 52, y);
  y += 5.5;

  doc.setFont('Helvetica', 'bold'); doc.text('Reported Severity:', 17, y);
  doc.setFont('Helvetica', 'normal'); doc.text(severity, 52, y);
  y += 5.5;

  doc.setFont('Helvetica', 'bold'); doc.text('Relevant History:', 17, y);
  doc.setFont('Helvetica', 'normal');
  const historyLines = doc.splitTextToSize(history, pageWidth - 65);
  doc.text(historyLines, 48, y);
  y += historyLines.length * 4.5 + 2;

  // Red Flags Box
  doc.setFont('Helvetica', 'bold'); doc.text('Red Flags Screening:', 17, y);
  y += 4;
  if (redFlags.length > 0) {
    doc.setDrawColor(220, 38, 38);
    doc.setFillColor(254, 242, 242);
    const rfHeight = redFlags.length * 5 + 4;
    doc.rect(17, y - 1, pageWidth - 34, rfHeight, 'FD');
    doc.setTextColor(185, 28, 28);
    redFlags.forEach((flag, idx) => {
      doc.setFont('Helvetica', 'bold');
      doc.text(`• ${flag}`, 21, y + 3.5 + idx * 5);
    });
    y += rfHeight + 3;
    doc.setTextColor(51, 65, 85);
  } else {
    doc.setFont('Helvetica', 'italic');
    doc.setTextColor(100, 116, 139);
    doc.text('No immediate red flags detected during intake conversation.', 17, y);
    y += 7;
    doc.setTextColor(51, 65, 85);
  }

  y += 2;

  // -------------------------------------------------------------
  // SECTION 4: TRIAGE ASSESSMENT
  // -------------------------------------------------------------
  addSectionHeader('4. Clinical Triage Assessment');

  const rawUrgency = triage.urgency_level || summary.urgency_level || 'ROUTINE';
  const urgencyLevel = sanitizePdfText(rawUrgency, 'ROUTINE').toUpperCase();
  const specialist = sanitizePdfText(triage.suggested_specialist || summary.suggested_specialist, 'Primary Care Physician');
  const reasoning = sanitizePdfText(triage.reasoning || summary.reasoning, '');
  const disclaimerText = sanitizePdfText(triage.disclaimer, "AI-assisted decision support tool, not a medical diagnosis — for clinician review.");

  // BOLD Urgency Banner
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(`URGENCY ASSESSMENT: ${urgencyLevel}`, 17, y);
  y += 6;

  doc.setFontSize(9.5);
  doc.setFont('Helvetica', 'bold'); doc.text('Suggested Specialist:', 17, y);
  doc.setFont('Helvetica', 'normal'); doc.text(specialist, 56, y);
  y += 5.5;

  if (reasoning) {
    doc.setFont('Helvetica', 'bold'); doc.text('AI Reasoning:', 17, y);
    doc.setFont('Helvetica', 'normal');
    const reasoningLines = doc.splitTextToSize(reasoning, pageWidth - 55);
    doc.text(reasoningLines, 42, y);
    y += reasoningLines.length * 4.5 + 3;
  }

  // Disclaimer
  doc.setFont('Helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`* ${disclaimerText}`, 17, y);
  y += 7;

  // -------------------------------------------------------------
  // FOOTER: DOCTOR'S NOTES BOX & SIGNATURE LINE
  // -------------------------------------------------------------
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.4);
  doc.rect(14, y, pageWidth - 28, 26);

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text("CLINICIAN / DOCTOR'S NOTES:", 17, y + 4.5);

  // Signature Line at bottom of notes box
  const sigY = y + 21;
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text("Doctor's Signature: ___________________________", 17, sigY);
  doc.text("Date: _____________", pageWidth - 65, sigY);

  // Save / Download PDF
  const cleanFileName = demoName.replace(/[^a-zA-Z0-9]/g, '_') || 'Patient';
  const filename = `Sentra_Report_${cleanFileName}_${Date.now()}.pdf`;
  doc.save(filename);
}
