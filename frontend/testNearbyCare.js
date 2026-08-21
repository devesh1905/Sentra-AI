function normalizeSpecialistTerm(suggestedSpecialist, urgencyLevel = '') {
  if (!suggestedSpecialist) {
    return urgencyLevel.toLowerCase() === 'emergency' ? 'Emergency Room' : 'Primary Care Physician';
  }
  const spec = suggestedSpecialist.toLowerCase();
  const urgency = urgencyLevel.toLowerCase();

  if (spec.includes('urgent care') || (urgency === 'urgent' && spec.includes('clinic'))) {
    return 'Urgent Care Clinic';
  }
  if (urgency === 'emergency' || spec.includes('emergency') || spec.includes('emergency room') || spec.includes('emergency department')) {
    return 'Emergency Room';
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

const testCases = [
  { spec: 'Emergency Department', urgency: 'emergency', expected: 'Emergency Room' },
  { spec: 'Urgent Care Clinic / ER', urgency: 'urgent', expected: 'Urgent Care Clinic' },
  { spec: 'Primary Care Physician', urgency: 'routine', expected: 'Primary Care Physician' },
  { spec: 'Psychiatrist / Mental Health Clinic', urgency: 'soon', expected: 'Psychiatrist' },
  { spec: 'Neurology Department', urgency: 'soon', expected: 'Neurologist' },
  { spec: 'Cardiologist / Heart Specialist', urgency: 'urgent', expected: 'Cardiologist' },
  { spec: 'Otolaryngology (ENT)', urgency: 'soon', expected: 'ENT Specialist' }
];

console.log('--- Testing normalizeSpecialistTerm ---');
let allPassed = true;
testCases.forEach(({ spec, urgency, expected }) => {
  const result = normalizeSpecialistTerm(spec, urgency);
  const pass = result === expected;
  if (!pass) allPassed = false;
  console.log(`${pass ? '✅ PASS' : '❌ FAIL'}: spec="${spec}", urgency="${urgency}" -> "${result}" (expected "${expected}")`);
});

if (allPassed) {
  console.log('\n✨ ALL SPECIALIST SEARCH NORMALIZATION TESTS PASSED!\n');
}
