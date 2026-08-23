import React, { useState, useEffect } from 'react';
import { ClipboardList, ShieldAlert, AlertTriangle, CheckCircle2, Clock, Activity, FileText, UserCheck, Stethoscope, AlertCircle, Info, MapPin, ExternalLink, Download, Calendar } from 'lucide-react';
import { generateIntakePdf } from '../utils/generateIntakePdf';

export function normalizeSpecialistTerm(suggestedSpecialist, urgencyLevel = '') {
  if (!suggestedSpecialist) {
    return urgencyLevel.toLowerCase() === 'emergency' ? 'Emergency Department' : 'Primary Care Physician';
  }
  const spec = suggestedSpecialist.toLowerCase();
  const urgency = urgencyLevel.toLowerCase();

  if (spec.includes('urgent care') || (urgency === 'urgent' && spec.includes('clinic'))) {
    return 'Urgent Care Clinic';
  }
  if (urgency === 'emergency' || spec.includes('emergency') || spec.includes('emergency room') || spec.includes('emergency department')) {
    return 'Emergency Department';
  }
  if (spec.includes('psychiat') || spec.includes('mental health') || spec.includes('therapist')) {
    return 'Psychiatrist';
  }
  if (spec.includes('neurolog')) {
    return 'Neurologist';
  }
  if (spec.includes('cardio')) {
    return 'Cardiologist';
  }
  if (spec.includes('ent') || spec.includes('otolaryng') || spec.includes('ear nose')) {
    return 'ENT Specialist';
  }
  if (spec.includes('pedia')) {
    return 'Pediatrician';
  }
  if (spec.includes('derma')) {
    return 'Dermatologist';
  }
  if (spec.includes('gastro')) {
    return 'Gastroenterologist';
  }
  if (spec.includes('ortho')) {
    return 'Orthopedic Doctor';
  }
  if (spec.includes('primary care') || spec.includes('general practice') || spec.includes('pcp') || spec.includes('physician')) {
    return 'Primary Care Physician';
  }

  const clean = suggestedSpecialist.split('/')[0].trim();
  return clean || 'Primary Care Physician';
}

export default function ClinicalSummaryPanel({
  stage,
  summary,
  triage,
  demographics = {},
  vitals = {},
  sessionId = 'N/A',
  onBookClinic
}) {
  const [matchingClinics, setMatchingClinics] = useState([]);
  const [bookingSuccess, setBookingSuccess] = useState(null);
  const [isBookingLoading, setIsBookingLoading] = useState(false);

  const {
    chief_complaint = 'N/A',
    symptom_timeline = 'N/A',
    severity_self_reported = 'N/A',
    relevant_history = 'None reported',
    red_flags = []
  } = summary || {};

  const {
    urgency_level = 'routine',
    suggested_specialist = 'Primary Care Physician',
    reasoning = '',
    disclaimer = "This is a decision-support tool, not a diagnosis. Always consult a licensed clinician."
  } = triage || summary?.triage || {};

  const level = urgency_level.toLowerCase();
  const searchableTerm = normalizeSpecialistTerm(suggested_specialist, level);
  const mapsSearchQuery = `${searchableTerm} near me`;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsSearchQuery)}`;

  // Fetch matching on-platform clinics whenever stage === 'done' or specialist changes
  useEffect(() => {
    if (stage !== 'done') return;

    let isMounted = true;
    const fetchClinics = async () => {
      try {
        const res = await fetch(`http://localhost:5000/api/clinics?specialty=${encodeURIComponent(searchableTerm)}`);
        if (res.ok) {
          const data = await res.json();
          if (isMounted) {
            setMatchingClinics(data.clinics || []);
          }
        }
      } catch (err) {
        console.warn('Failed to fetch clinics from backend:', err);
      }
    };

    fetchClinics();
    return () => { isMounted = false; };
  }, [stage, searchableTerm]);

  const handleGeneratePdf = () => {
    generateIntakePdf({
      demographics,
      vitals,
      summary: summary || {},
      triage: triage || {},
      sessionId
    });
  };

  const handleFindNearbyClick = () => {
    window.open(mapsUrl, '_blank', 'noopener,noreferrer');
  };

  const handleBookWithClinic = async (clinic) => {
    setIsBookingLoading(true);
    const bookingPayload = {
      sessionId,
      clinicId: clinic.id,
      clinicName: clinic.name,
      clinicianId: clinic.clinicianId,
      patientName: demographics.name || 'Anonymous Patient',
      demographics,
      vitals,
      summary,
      triage,
      bookedAt: new Date().toLocaleString()
    };

    try {
      const res = await fetch('http://localhost:5000/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bookingPayload)
      });
      const data = await res.json();
      if (data.booking) {
        setBookingSuccess(clinic);
        if (onBookClinic) {
          onBookClinic(data.booking);
        }
      }
    } catch (err) {
      console.error('Failed to submit booking:', err);
      setBookingSuccess(clinic);
      if (onBookClinic) onBookClinic(bookingPayload);
    } finally {
      setIsBookingLoading(false);
    }
  };

  const hasDemoOrVitals = Object.keys(demographics).length > 0 || Object.keys(vitals).length > 0;

  if (stage !== 'done' || !summary) {
    return (
      <div className="panel-card">
        <div className="panel-header">
          <div className="panel-title">
            <ClipboardList size={18} color="#0F6B5C" />
            <span>Clinical Charting & Structured Handoff</span>
          </div>
        </div>

        {/* Live Demographics & Vitals Preview during Intake */}
        {hasDemoOrVitals && (
          <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border-color)', background: '#FAFAFA' }}>
            <div className="data-label" style={{ marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <UserCheck size={14} color="#0F6B5C" />
              <span>RECORDED PATIENT DATA</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '0.82rem' }}>
              <div><strong style={{ color: '#5C6B64' }}>Name:</strong> {demographics.name || 'Not provided'}</div>
              <div><strong style={{ color: '#5C6B64' }}>Age/Gender:</strong> {[demographics.age, demographics.gender].filter(Boolean).join(', ') || 'Not provided'}</div>
              <div className="vitals-value"><strong>Temp:</strong> {vitals.temp ? vitals.temp.replace(/°[FC].*/, '') + (vitals.tempUnit || '°F') : 'Not provided'}</div>
              <div className="vitals-value"><strong>BP / Pulse:</strong> {[vitals.bp, vitals.pulse ? `${vitals.pulse} bpm` : null].filter(Boolean).join(' / ') || 'Not provided'}</div>
            </div>
          </div>
        )}

        <div style={{ padding: '48px 24px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
          <Activity size={32} color="#5C6B64" />
          <h3 style={{ fontSize: '0.98rem', fontWeight: 600, color: '#1A2421' }}>
            {stage === 'intake'
              ? 'Collecting Demographics & Vitals...'
              : stage === 'structuring'
              ? 'Structuring Clinical Context...'
              : 'Awaiting Symptom Elicitation'}
          </h3>
          <p style={{ fontSize: '0.82rem', color: '#5C6B64', maxWidth: '320px', lineHeight: 1.5 }}>
            {stage === 'intake'
              ? 'Complete the 9 intake items in the chat panel...'
              : stage === 'structuring'
              ? 'StructuringAgent and TriageAgent are formulating clinical decision support...'
              : 'Answer adaptive questions in the conversation panel to generate the structured handoff report.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="panel-card">
      <div className="panel-header">
        <div className="panel-title">
          <ClipboardList size={18} color="#0F6B5C" />
          <span>Clinical Summary & Triage Report</span>
        </div>
        
        {/* PDF GENERATE BUTTON TOP */}
        <button
          className="generate-pdf-btn"
          onClick={handleGeneratePdf}
          title="Download printable single-page clinical intake PDF"
        >
          <Download size={13} />
          <span>Intake Sheet (PDF)</span>
        </button>
      </div>

      <div className="summary-container">
        {/* DEMOGRAPHICS & VITALS SUMMARY CARD */}
        <div className="report-section">
          <div className="report-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <UserCheck size={14} color="#0F6B5C" />
            <span>PATIENT DEMOGRAPHICS & VITALS</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '0.82rem', marginTop: '6px' }}>
            <div><strong style={{ color: '#5C6B64' }}>Name:</strong> {demographics.name || 'Not provided'}</div>
            <div><strong style={{ color: '#5C6B64' }}>Age / Gender:</strong> {[demographics.age ? `${demographics.age}y` : null, demographics.gender].filter(Boolean).join(', ') || 'Not provided'}</div>
            <div className="mono-data"><strong style={{ color: '#5C6B64' }}>Contact:</strong> {demographics.contact || 'Not provided'}</div>
            <div className="vitals-value"><strong style={{ color: '#5C6B64' }}>Temp:</strong> {vitals.temp ? vitals.temp.replace(/°[FC].*/, '') + (vitals.tempUnit || '°F') : 'Not provided'}</div>
            <div className="vitals-value"><strong style={{ color: '#5C6B64' }}>Height / Weight:</strong> {[vitals.height ? `${vitals.height}cm` : null, vitals.weight ? `${vitals.weight}kg` : null].filter(Boolean).join(' / ') || 'Not provided'}</div>
            <div className="vitals-value"><strong style={{ color: '#5C6B64' }}>BP / Pulse:</strong> {[vitals.bp, vitals.pulse ? `${vitals.pulse} bpm` : null].filter(Boolean).join(' / ') || 'Not provided'}</div>
          </div>
        </div>

        {/* Structured Clinical Details */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {/* Chief Complaint */}
          <div className="report-section">
            <div className="report-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <FileText size={14} color="#0F6B5C" />
              <span>CHIEF COMPLAINT</span>
            </div>
            <div className="report-value" style={{ fontWeight: 600, color: '#1A2421' }}>
              {chief_complaint}
            </div>
          </div>

          {/* Timeline & Severity Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div className="report-section">
              <div className="report-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Clock size={14} color="#5C6B64" />
                <span>TIMELINE</span>
              </div>
              <div className="report-value mono-data">{symptom_timeline}</div>
            </div>

            <div className="report-section">
              <div className="report-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Activity size={14} color="#5C6B64" />
                <span>SEVERITY</span>
              </div>
              <div className="report-value mono-data">{severity_self_reported}</div>
            </div>
          </div>

          {/* Relevant History */}
          <div className="report-section">
            <div className="report-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <UserCheck size={14} color="#5C6B64" />
              <span>RELEVANT MEDICAL HISTORY</span>
            </div>
            <div className="report-value">{relevant_history}</div>
          </div>

          {/* Red Flags Section */}
          <div
            className="report-section"
            style={{
              borderColor: red_flags.length > 0 ? '#B42318' : 'var(--border-color)',
              background: red_flags.length > 0 ? '#FDF2F2' : '#FAFAFA'
            }}
          >
            <div className="report-label" style={{ display: 'flex', alignItems: 'center', gap: '6px', color: red_flags.length > 0 ? '#B42318' : 'var(--text-secondary)' }}>
              <ShieldAlert size={14} />
              <span>RED FLAGS SCREENING</span>
            </div>
            {red_flags.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '4px' }}>
                {red_flags.map((flag, idx) => (
                  <div key={idx} style={{ fontSize: '0.82rem', color: '#B42318', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <AlertTriangle size={14} />
                    <span>{flag}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="report-value" style={{ color: '#5C6B64', fontStyle: 'italic', fontSize: '0.82rem' }}>
                No immediate red flags detected during intake conversation.
              </div>
            )}
          </div>
        </div>

        {/* TRIAGE ASSESSMENT HERO CARD */}
        <div className="triage-hero">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            {/* SOLID URGENCY BADGE */}
            <div className={`urgency-badge ${level}`}>
              <span>URGENCY: {level.toUpperCase()}</span>
            </div>

            <Stethoscope size={18} color="#0F6B5C" />
          </div>

          <div>
            <div className="data-label" style={{ marginBottom: '2px' }}>
              SUGGESTED SPECIALIST / CARE SETTING
            </div>
            <div className="specialist-title">
              {suggested_specialist}
            </div>
          </div>

          {reasoning && (
            <div className="reasoning-box">
              <strong>Clinical Reasoning: </strong>
              {reasoning}
            </div>
          )}

          {/* DIRECT GOOGLE MAPS NEARBY SEARCH BUTTON */}
          <button
            onClick={handleFindNearbyClick}
            className={`find-care-btn ${level === 'emergency' ? 'emergency' : ''}`}
          >
            <MapPin size={15} />
            <span>Search "{searchableTerm} near me" on Google Maps</span>
            <ExternalLink size={13} />
          </button>

          {/* SECONDARY GENERATE PDF BUTTON */}
          <button onClick={handleGeneratePdf} className="pdf-action-btn">
            <Download size={14} />
            <span>Generate Intake Sheet (PDF)</span>
          </button>

          {/* Small Disclaimer */}
          <div style={{ fontSize: '0.73rem', color: '#5C6B64', display: 'flex', alignItems: 'flex-start', gap: '6px', lineHeight: 1.4 }}>
            <Info size={13} style={{ marginTop: '1px', flexShrink: 0 }} />
            <span>{disclaimer}</span>
          </div>
        </div>

        {/* ON-PLATFORM CLINIC DIRECTORY & BOOKING FLOW SECTION */}
        <div className="booking-section">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
            <Calendar size={16} color="#0F6B5C" />
            <h3 style={{ fontSize: '0.88rem', fontWeight: 700, color: '#1A2421', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Book Appointment with On-Platform Facility
            </h3>
          </div>

          {bookingSuccess ? (
            <div style={{ background: '#EBF4F2', border: '1px solid #0F6B5C', borderRadius: '4px', padding: '12px', display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
              <CheckCircle2 size={20} color="#0F6B5C" />
              <div>
                <h4 style={{ color: '#0F6B5C', fontWeight: 700, fontSize: '0.88rem' }}>
                  Appointment Request Sent to {bookingSuccess.name}!
                </h4>
                <p style={{ fontSize: '0.8rem', color: '#1A2421', marginTop: '2px', lineHeight: 1.4 }}>
                  They will have your full clinical intake summary and triage report ready for your visit.
                </p>
                <div className="mono-data" style={{ marginTop: '6px', fontSize: '0.74rem', color: '#5C6B64' }}>
                  Clinician ID: {bookingSuccess.clinicianId} • Phone: {bookingSuccess.phone}
                </div>
              </div>
            </div>
          ) : (
            <>
              <p style={{ fontSize: '0.8rem', color: '#5C6B64', marginBottom: '10px' }}>
                On-platform registered facilities offering <strong>{searchableTerm}</strong> care:
              </p>

              {matchingClinics.length > 0 ? (
                <div className="clinic-cards-list">
                  {matchingClinics.map((clinic) => (
                    <div key={clinic.id} className="clinic-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                        <div>
                          <div className="clinic-name">{clinic.name}</div>
                          <div className="clinic-location">
                            <MapPin size={12} color="#5C6B64" />
                            <span>{clinic.location}</span>
                            <span style={{ marginLeft: '6px', fontWeight: 600, color: '#1A2421' }}>★ {clinic.rating}</span>
                          </div>
                          <div style={{ fontSize: '0.76rem', color: '#5C6B64', marginTop: '2px' }}>
                            {clinic.address}
                          </div>
                        </div>
                        <span className="data-label" style={{ background: '#FAFAFA', border: '1px solid var(--border-color)', padding: '2px 6px', borderRadius: '4px' }}>
                          {clinic.specialties[0]}
                        </span>
                      </div>

                      <button
                        className="book-clinic-btn"
                        onClick={() => handleBookWithClinic(clinic)}
                        disabled={isBookingLoading}
                      >
                        <Calendar size={14} />
                        <span>Book with Facility</span>
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ padding: '12px', background: '#FAFAFA', border: '1px dashed var(--border-color)', borderRadius: '4px', fontSize: '0.82rem', color: '#5C6B64', textAlign: 'center' }}>
                  No registered facilities currently matched for <strong>{searchableTerm}</strong>.
                </div>
              )}

              {/* SECONDARY GOOGLE MAPS FALLBACK */}
              <div className="google-maps-fallback-box">
                <span style={{ fontSize: '0.78rem', color: '#5C6B64' }}>
                  External providers:
                </span>
                <button
                  onClick={handleFindNearbyClick}
                  className="secondary-maps-btn"
                >
                  <ExternalLink size={13} />
                  <span>Search "{searchableTerm} near me" on Google Maps</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
