export const MOCK_CLINICS = [
  {
    id: 'clinic_1',
    name: 'Indiranagar Family & Primary Care Clinic',
    specialties: ['Primary Care Physician', 'General Practice'],
    location: 'Bangalore - Indiranagar',
    clinicianId: 'clinician_101',
    phone: '+91 80 4112 8900',
    rating: '4.9 ★',
    address: '100 Feet Rd, Indiranagar, Bengaluru'
  },
  {
    id: 'clinic_2',
    name: 'Apollo Heart & Cardiac Specialty Center',
    specialties: ['Cardiologist', 'Urgent Care Clinic'],
    location: 'Bangalore - Koramangala',
    clinicianId: 'clinician_102',
    phone: '+91 80 2553 9988',
    rating: '4.8 ★',
    address: '80 Feet Rd, Koramangala, Bengaluru'
  },
  {
    id: 'clinic_3',
    name: 'Narayana Emergency Response & Urgent Care',
    specialties: ['Emergency Room', 'Urgent Care Clinic'],
    location: 'Bangalore - HSR Layout',
    clinicianId: 'clinician_103',
    phone: '+91 80 6711 0000',
    rating: '4.9 ★',
    address: '27th Main Rd, HSR Layout, Bengaluru'
  },
  {
    id: 'clinic_4',
    name: 'MindCare Psychiatry & Behavioral Health',
    specialties: ['Psychiatrist', 'Therapist'],
    location: 'Bangalore - Indiranagar',
    clinicianId: 'clinician_104',
    phone: '+91 80 4220 1122',
    rating: '4.7 ★',
    address: '12th Main Rd, Indiranagar, Bengaluru'
  },
  {
    id: 'clinic_5',
    name: 'Bangalore Neuro & Spine Institute',
    specialties: ['Neurologist', 'Urgent Care Clinic'],
    location: 'Bangalore - Whitefield',
    clinicianId: 'clinician_105',
    phone: '+91 80 8899 3344',
    rating: '4.8 ★',
    address: 'ITPL Main Rd, Whitefield, Bengaluru'
  }
];

const bookings = new Map();

export function getClinics({ specialty, location }) {
  let list = [...MOCK_CLINICS];

  if (specialty) {
    const specLower = specialty.toLowerCase();
    list = list.filter((c) =>
      c.specialties.some((s) => s.toLowerCase().includes(specLower) || specLower.includes(s.toLowerCase()))
    );
  }

  if (location) {
    const locLower = location.toLowerCase();
    // Prioritize location match if available, but don't exclude if user typed a specific query
    const locMatches = list.filter((c) => c.location.toLowerCase().includes(locLower));
    if (locMatches.length > 0) {
      list = locMatches;
    }
  }

  return list;
}

export function createBooking(bookingData) {
  const bookingId = 'book_' + Math.random().toString(36).substring(2, 9);
  const newBooking = {
    id: bookingId,
    bookedAt: new Date().toISOString(),
    status: 'Confirmed',
    ...bookingData
  };
  bookings.set(bookingId, newBooking);
  return newBooking;
}

export function getBookings(clinicianId) {
  const all = Array.from(bookings.values());
  if (clinicianId && clinicianId !== 'all') {
    return all.filter((b) => b.clinicianId === clinicianId);
  }
  return all;
}
