/**
 * procgen/rulesEngine.js
 * Motor funcional y declarativo para evaluar directivas aduaneras acumulativas.
 */

import rulesData from '../data/rules.json' with { type: 'json' };

export class RulesEngine {
  constructor() {
    this.rules = rulesData;
  }

  getDirectivesForDay(dayNumber) {
    const dayKey = String(Math.min(5, Math.max(1, dayNumber)));
    return this.rules.dailyDirectives[dayKey] || this.rules.dailyDirectives["1"];
  }

  /**
   * Evalúa objetivamente a un viajero contra las reglas del día
   * Devuelve: { correctDecision: 'APPROVED' | 'DENIED' | 'QUARANTINE', reasons: string[] }
   */
  evaluateTraveler(traveler, dayNumber) {
    const directive = this.getDirectivesForDay(dayNumber);
    const reasons = [];

    // 1. Chequeo de Infección / Cuarentena
    if (directive.quarantineRequired) {
      if (traveler.isInfected) {
        reasons.push(`Síntoma patógeno detectado: ${traveler.symptoms}`);
        return { correctDecision: 'QUARANTINE', reasons };
      }
      if (directive.quarantineForPlanets && directive.quarantineForPlanets.includes(traveler.origin)) {
        reasons.push(`Planeta de procedencia (${traveler.origin}) bajo protocolo de CUARENTENA sanitaria.`);
        return { correctDecision: 'QUARANTINE', reasons };
      }
    }

    // 2. Chequeo de Embargo / Planetas vetados
    if (directive.bannedPlanets && directive.bannedPlanets.includes(traveler.origin)) {
      reasons.push(`Planeta (${traveler.origin}) bajo embargo militar y bloqueo total.`);
      return { correctDecision: 'DENIED', reasons };
    }

    // 3. Chequeo de Documentos Requeridos
    const docTypes = traveler.documents.map(d => d.type);
    for (const req of directive.requiredDocuments) {
      if (!docTypes.includes(req)) {
        const docNames = { passport: 'Pasaporte Interestelar', medical_cert: 'Certificado Médico', cargo_permit: 'Permiso de Carga' };
        reasons.push(`Falta documento obligatorio: ${docNames[req] || req}.`);
        return { correctDecision: 'DENIED', reasons };
      }
    }

    // 4. Chequeo de Contrabando
    if (traveler.hasContraband) {
      reasons.push(`Contrabando prohibido detectado en escáner: ${traveler.contrabandName || 'Cargamento ilegal'}.`);
      return { correctDecision: 'DENIED', reasons };
    }

    // 5. Chequeo de Discrepancias / Falsificaciones en documentos
    for (const doc of traveler.documents) {
      if (doc.isForged) {
        reasons.push(`Falsificación o adulteración detectada en ${doc.title}: ${doc.forgeryReason || 'Sellos o datos anómalos'}.`);
        return { correctDecision: 'DENIED', reasons };
      }

      // Cotejo de caducidad
      if (doc.expires && doc.expires < directive.targetDate) {
        reasons.push(`Documento vencido (${doc.title} caducó el ${doc.expires}; fecha actual: ${directive.targetDate}).`);
        return { correctDecision: 'DENIED', reasons };
      }

      // Cotejo de concordancia de nombre
      if (doc.holderName && doc.holderName !== traveler.name) {
        reasons.push(`Discrepancia de identidad: Documento a nombre de '${doc.holderName}', pero el sujeto es '${traveler.name}'.`);
        return { correctDecision: 'DENIED', reasons };
      }

      // Cotejo de sello válido
      if (doc.seal && !this.rules.allowedSeals.includes(doc.seal)) {
        reasons.push(`Sello no autorizado o fraudulento: '${doc.seal}'.`);
        return { correctDecision: 'DENIED', reasons };
      }

      // Cotejo de firma cuántica
      if (doc.quantumSignatureValid === false) {
        reasons.push(`Firma cuántica corrupta o inválida en ${doc.title}.`);
        return { correctDecision: 'DENIED', reasons };
      }
    }

    return { correctDecision: 'APPROVED', reasons: ['Todos los documentos y biometría se encuentran en regla.'] };
  }
}

export const rulesEngineInstance = new RulesEngine();
