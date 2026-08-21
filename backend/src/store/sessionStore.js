const sessions = new Map();

export function getOrCreateSession(sessionId) {
  if (!sessionId) {
    sessionId = 'session_' + Math.random().toString(36).substring(2, 11);
  }

  if (!sessions.has(sessionId)) {
    sessions.set(sessionId, {
      sessionId,
      stage: 'intake',
      demographics: {},
      vitals: {},
      transcript: [],
      summary: null,
      triage: null,
      created: new Date().toISOString()
    });
  }

  return sessions.get(sessionId);
}

export function updateSession(sessionId, updates) {
  const session = getOrCreateSession(sessionId);
  Object.assign(session, updates);
  sessions.set(sessionId, session);
  return session;
}

export function addMessage(sessionId, role, content) {
  const session = getOrCreateSession(sessionId);
  session.transcript.push({ role, content, timestamp: new Date().toISOString() });
  return session;
}
