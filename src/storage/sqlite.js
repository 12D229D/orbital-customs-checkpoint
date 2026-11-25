/**
 * orbital-customs-checkpoint: Storage Module (SQLite WASM compatible / Fallback LocalStorage)
 * Persiste sesiones del inspector, decisiones de aduana y registro de auditoría.
 */

const STORAGE_KEY = 'orbital_customs_db_v1';

export class CustomsDatabase {
  constructor() {
    this.dbData = this.loadData();
  }

  loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {
      console.warn('CustomsDatabase: Error leyendo localStorage', e);
    }
    return {
      sessions: {},
      processedTravelers: [],
      decisions: [],
      auditLog: []
    };
  }

  saveData() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.dbData));
    } catch (e) {
      console.error('CustomsDatabase: Error escribiendo localStorage', e);
    }
  }

  initSession(dayNumber = 1) {
    const sessionId = 'ses_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
    this.dbData.sessions[sessionId] = {
      id: sessionId,
      day_number: dayNumber,
      inspector_credits: 50,
      daily_quota_met: 0,
      violations_count: 0,
      fed_reputation: 50,
      rebels_reputation: 50,
      syndicate_reputation: 50,
      current_ending: null,
      created_at: new Date().toISOString()
    };
    this.logAudit(sessionId, 'SESSION_START', `Iniciado día ${dayNumber}`);
    this.saveData();
    return sessionId;
  }

  getSession(sessionId) {
    return this.dbData.sessions[sessionId] || null;
  }

  updateSession(sessionId, updates) {
    if (!this.dbData.sessions[sessionId]) return;
    this.dbData.sessions[sessionId] = {
      ...this.dbData.sessions[sessionId],
      ...updates,
      updated_at: new Date().toISOString()
    };
    this.saveData();
  }

  recordTraveler(sessionId, traveler) {
    const record = {
      id: traveler.id,
      session_id: sessionId,
      day_number: traveler.dayNumber || 1,
      traveler_name: traveler.name,
      species: traveler.species,
      origin_planet: traveler.origin,
      destination: traveler.destination,
      has_contraband: traveler.hasContraband ? 1 : 0,
      is_infected: traveler.isInfected ? 1 : 0,
      has_forged_docs: traveler.hasForgedDocs ? 1 : 0,
      vip_or_story_character: traveler.isVip ? 1 : 0,
      created_at: new Date().toISOString()
    };
    this.dbData.processedTravelers.push(record);
    this.saveData();
    return record;
  }

  recordDecision(sessionId, travelerId, decisionData) {
    const decRecord = {
      id: 'dec_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      session_id: sessionId,
      traveler_id: travelerId,
      decision: decisionData.decision, // 'APPROVED', 'DENIED', 'QUARANTINE'
      is_correct: decisionData.isCorrect ? 1 : 0,
      penalty_credits: decisionData.penaltyCredits || 0,
      bribe_offered: decisionData.bribeOffered || 0,
      bribe_accepted: decisionData.bribeAccepted ? 1 : 0,
      citation_reason: decisionData.citationReason || null,
      created_at: new Date().toISOString()
    };
    this.dbData.decisions.push(decRecord);
    this.logAudit(sessionId, 'DECISION_MADE', `Viajero ${travelerId} marcado como ${decisionData.decision}. Correcto: ${decisionData.isCorrect}`);
    this.saveData();
    return decRecord;
  }

  logAudit(sessionId, eventType, details) {
    this.dbData.auditLog.push({
      id: this.dbData.auditLog.length + 1,
      session_id: sessionId,
      event_type: eventType,
      details,
      timestamp: new Date().toISOString()
    });
    this.saveData();
  }

  getStats(sessionId) {
    const decs = this.dbData.decisions.filter(d => d.session_id === sessionId);
    const correctCount = decs.filter(d => d.is_correct === 1).length;
    const errorsCount = decs.filter(d => d.is_correct === 0).length;
    const totalBribes = decs.filter(d => d.bribe_accepted === 1).reduce((acc, d) => acc + d.bribe_offered, 0);
    const totalPenalties = decs.reduce((acc, d) => acc + d.penalty_credits, 0);

    return {
      totalProcessed: decs.length,
      correctCount,
      errorsCount,
      accuracyPct: decs.length > 0 ? Math.round((correctCount / decs.length) * 100) : 100,
      totalBribes,
      totalPenalties
    };
  }

  clearAll() {
    this.dbData = {
      sessions: {},
      processedTravelers: [],
      decisions: [],
      auditLog: []
    };
    this.saveData();
  }
}

export const dbInstance = new CustomsDatabase();
