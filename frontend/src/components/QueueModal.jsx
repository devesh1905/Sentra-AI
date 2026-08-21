import React, { useState } from 'react';
import { X, FileText, UserCheck, ShieldAlert, AlertTriangle, CheckCircle2, Clock, Building2, Filter } from 'lucide-react';
import { generateIntakePdf } from '../utils/generateIntakePdf';

export default function QueueModal({ isOpen, onClose, queue = [] }) {
  const [clinicianFilter, setClinicianFilter] = useState('all');

  if (!isOpen) return null;

  const handleDownloadPdf = (entry) => {
    generateIntakePdf({
      demographics: entry.demographics || {},
      vitals: entry.vitals || {},
      summary: entry.summary || {},
      triage: entry.triage || {},
      sessionId: entry.id || 'N/A'
    });
  };

  const filteredQueue = queue.filter((entry) => {
    if (clinicianFilter === 'all') return true;
    return entry.clinicianId === clinicianFilter;
  });

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FileText size={20} color="#0ea5e9" />
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#f8fafc' }}>
                Clinician Queue ({filteredQueue.length})
              </h3>
            </div>
            <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '2px' }}>
              Patient bookings & intake summaries
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {/* Clinician Filter Dropdown */}
            <div className="clinician-filter-box">
              <Filter size={13} color="#38bdf8" />
              <select
                value={clinicianFilter}
                onChange={(e) => setClinicianFilter(e.target.value)}
                className="clinician-select"
              >
                <option value="all">All Clinics & Clinicians</option>
                <option value="clinician_101">Indiranagar Primary Care (clinician_101)</option>
                <option value="clinician_102">Apollo Heart Center (clinician_102)</option>
                <option value="clinician_103">Narayana Emergency (clinician_103)</option>
                <option value="clinician_104">MindCare Psychiatry (clinician_104)</option>
                <option value="clinician_105">Whitefield Neuro (clinician_105)</option>
              </select>
            </div>

            <button className="close-btn" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="queue-list">
          {filteredQueue.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '36px 16px', color: '#64748b' }}>
              No completed bookings found for this clinician filter.
            </div>
          ) : (
            filteredQueue.map((entry, idx) => {
              const name = entry.demographics?.name || entry.patientName || 'Anonymous Patient';
              const age = entry.demographics?.age ? `${entry.demographics.age}y` : '';
              const gender = entry.demographics?.gender || '';
              const urgency = (entry.triage?.urgency_level || 'ROUTINE').toUpperCase();
              const clinicName = entry.clinicName || 'General Triage Queue';

              return (
                <div key={idx} className="queue-item">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div className="avatar" style={{ background: 'rgba(14, 165, 233, 0.15)', color: '#38bdf8', border: '1px solid rgba(14, 165, 233, 0.3)' }}>
                        <UserCheck size={18} />
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, color: '#f1f5f9', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span>{name}</span>
                          <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 400 }}>
                            ({[age, gender].filter(Boolean).join(', ')})
                          </span>
                        </div>
                        
                        <div style={{ fontSize: '0.75rem', color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '6px', marginTop: '3px' }}>
                          <Building2 size={12} />
                          <strong>Booked to:</strong> {clinicName}
                        </div>

                        <div style={{ fontSize: '0.73rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                          <Clock size={11} /> {entry.bookedAt || entry.date} • ID: {entry.id}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span className={`urgency-badge mini ${urgency.toLowerCase()}`}>
                        {urgency}
                      </span>
                      
                      <button
                        className="pdf-download-btn"
                        onClick={() => handleDownloadPdf(entry)}
                        title="Download printable clinical intake PDF"
                      >
                        <FileText size={14} />
                        <span>PDF Report</span>
                      </button>
                    </div>
                  </div>

                  <div style={{ marginTop: '10px', fontSize: '0.82rem', color: '#cbd5e1', background: 'rgba(15, 23, 42, 0.5)', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                    <strong>Chief Complaint:</strong> {entry.summary?.chief_complaint || 'N/A'}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
