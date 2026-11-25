/**
 * main.js
 * Bucle principal de la jornada laboral de aduanas, interacción diegética,
 * Web Audio API para sellos e interfaces, y renderizado del checkpoint.
 */

import { dbInstance } from './storage/sqlite.js';
import { flagsInstance } from './narrative/flags.js';
import { storyGraphInstance } from './narrative/storyGraph.js';
import { rulesEngineInstance } from './procgen/rulesEngine.js';
import { generateTraveler } from './procgen/travelerGen.js';
import { XRayScanner } from './tools/xrayScanner.js';
import { SignatureChecker } from './tools/signatureCheck.js';
import { DayCycleManager } from './dayCycle.js';

// Web Audio API para efectos de sonido diegéticos procedurales
class SoundEffects {
  constructor() {
    this.ctx = null;
  }

  init() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioContext();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playStamp(decision) {
    this.init();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    if (decision === 'APPROVED') {
      // Tono contundente y positivo (campana metálica resonante)
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.15);
      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (decision === 'DENIED') {
      // Golpe pesado de rechazo
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(70, now + 0.25);
      gain.gain.setValueAtTime(0.5, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.28);
    } else {
      // Sirena de bio-cuarentena
      osc.type = 'square';
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.linearRampToValueAtTime(300, now + 0.15);
      osc.frequency.linearRampToValueAtTime(600, now + 0.3);
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
      osc.start(now);
      osc.stop(now + 0.4);
    }
  }

  playTool(type) {
    this.init();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);

    if (type.includes('xray')) {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(880, now + 0.12);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
    } else {
      // UV hum
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1200, now);
      osc.frequency.exponentialRampToValueAtTime(300, now + 0.1);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    }
  }

  playPaper() {
    this.init();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.08);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.09);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }
}

class OrbitalCustomsApp {
  constructor() {
    this.sfx = new SoundEffects();
    this.sessionId = null;
    this.credits = 50;
    this.currentDay = 1;
    this.currentTraveler = null;
    this.currentSelectedDoc = null;
    this.dayCycle = new DayCycleManager(dbInstance, () => this.handleDayComplete());
    this.xrayScanner = null;
    this.signatureChecker = null;
    this.activeTab = 'manual'; // 'manual', 'xray', 'uv', 'log'
    this.activeStampOnTraveler = null;
  }

  init() {
    this.sessionId = dbInstance.initSession(1);
    this.credits = 50;
    this.currentDay = 1;
    flagsInstance.reset();

    // Iniciar herramientas
    this.xrayScanner = new XRayScanner(document.getElementById('tool-xray-view'), (type) => this.sfx.playTool(type));
    this.signatureChecker = new SignatureChecker(document.getElementById('tool-uv-view'), (type) => this.sfx.playTool(type));

    this.bindEvents();
    this.startDay(1);
  }

  startDay(dayNumber) {
    this.currentDay = dayNumber;
    const directive = this.dayCycle.startDay(dayNumber);
    this.updateTopBar();
    this.renderDirectivesManual(directive);
    this.showStationMessage(`TURNO INICIADO: ${directive.title}. Cuota exigida: ${directive.quota} viajeros.`);
    this.loadNextTraveler();
  }

  loadNextTraveler() {
    this.activeStampOnTraveler = null;
    const queueIndex = this.dayCycle.processedToday + 1;
    const storyEvent = storyGraphInstance.getStoryTravelerForDay(this.currentDay, queueIndex);

    this.currentTraveler = generateTraveler(this.currentDay, queueIndex, storyEvent);
    this.currentTraveler.dayNumber = this.currentDay;
    dbInstance.recordTraveler(this.sessionId, this.currentTraveler);

    // Cargar en herramientas
    this.xrayScanner.loadTraveler(this.currentTraveler);
    this.currentSelectedDoc = this.currentTraveler.documents[0] || null;
    this.signatureChecker.loadDocument(this.currentSelectedDoc);

    this.renderHatchTraveler();
    this.renderDeskDocuments();
    this.renderBribeOffer();
    this.updateTopBar();
  }

  bindEvents() {
    // Sellos de decisión
    document.getElementById('btn-stamp-approve').addEventListener('click', () => this.handleDecision('APPROVED'));
    document.getElementById('btn-stamp-deny').addEventListener('click', () => this.handleDecision('DENIED'));
    document.getElementById('btn-stamp-quarantine').addEventListener('click', () => this.handleDecision('QUARANTINE'));

    // Pestañas del terminal lateral
    const tabs = document.querySelectorAll('.term-tab');
    tabs.forEach(tab => {
      tab.addEventListener('click', (e) => {
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        this.switchTerminalTab(tab.dataset.tab);
      });
    });

    // Botones modales
    document.getElementById('btn-next-day').addEventListener('click', () => {
      document.getElementById('day-summary-modal').classList.add('hidden');
      if (this.dayCycle.hasReachedFinalDay()) {
        this.triggerFinalEnding();
      } else {
        this.startDay(this.currentDay + 1);
      }
    });

    document.getElementById('btn-restart-game').addEventListener('click', () => {
      document.getElementById('ending-modal').classList.add('hidden');
      this.init();
    });

    document.getElementById('btn-open-rules-modal').addEventListener('click', () => {
      document.getElementById('manual-modal').classList.remove('hidden');
    });

    document.getElementById('btn-close-manual-modal').addEventListener('click', () => {
      document.getElementById('manual-modal').classList.add('hidden');
    });
  }

  switchTerminalTab(tabName) {
    this.activeTab = tabName;
    document.querySelectorAll('.tab-content-panel').forEach(panel => panel.classList.add('hidden'));
    const target = document.getElementById(`tab-panel-${tabName}`);
    if (target) target.classList.remove('hidden');

    if (tabName === 'log') {
      this.renderAuditLog();
    }
  }

  renderHatchTraveler() {
    const hatch = document.getElementById('traveler-viewport');
    if (!hatch || !this.currentTraveler) return;

    hatch.innerHTML = `
      <div class="hatch-container">
        <div class="hatch-door-frame">
          <div class="hatch-avatar-box">
            ${this.currentTraveler.avatarSvg}
            ${this.activeStampOnTraveler ? `
              <div class="stamp-overlay stamp-${this.activeStampOnTraveler.toLowerCase()}">
                ${this.activeStampOnTraveler === 'APPROVED' ? 'APROBADO' : (this.activeStampOnTraveler === 'DENIED' ? 'DENEGADO' : 'CUARENTENA')}
              </div>
            ` : ''}
          </div>
        </div>
        <div class="traveler-dialogue-box">
          <div class="dialogue-header">
            <span class="badge-species">${this.currentTraveler.species}</span>
            <span class="traveler-name">${this.currentTraveler.name}</span>
            <span class="badge-origin">Planeta: ${this.currentTraveler.origin}</span>
          </div>
          <p class="dialogue-text">"${this.currentTraveler.dialogue}"</p>
        </div>
      </div>
    `;
  }

  renderDeskDocuments() {
    const desk = document.getElementById('documents-desk');
    if (!desk || !this.currentTraveler) return;

    desk.innerHTML = '';
    const docs = this.currentTraveler.documents;

    docs.forEach((doc, idx) => {
      const docEl = document.createElement('div');
      docEl.className = `customs-doc doc-type-${doc.type} ${this.currentSelectedDoc && this.currentSelectedDoc.id === doc.id ? 'doc-selected' : ''}`;
      docEl.setAttribute('draggable', 'true');
      docEl.dataset.docId = doc.id;

      // HTML interno de cada documento diegético
      docEl.innerHTML = `
        <div class="doc-header-strip">
          <span class="doc-title">${doc.title}</span>
          <span class="doc-stamp-seal">${doc.seal}</span>
        </div>
        <div class="doc-body">
          <div class="doc-field"><strong>Titular:</strong> <span>${doc.holderName}</span></div>
          ${doc.species ? `<div class="doc-field"><strong>Especie:</strong> <span>${doc.species}</span></div>` : ''}
          ${doc.origin ? `<div class="doc-field"><strong>Origen:</strong> <span>${doc.origin}</span></div>` : ''}
          ${doc.destination ? `<div class="doc-field"><strong>Destino:</strong> <span>${doc.destination}</span></div>` : ''}
          ${doc.testResult ? `<div class="doc-field"><strong>Prueba Xenológica:</strong> <span class="${doc.testResult.includes('ANÓMALO') ? 'text-danger' : 'text-success'}">${doc.testResult}</span></div>` : ''}
          ${doc.cargoDescription ? `<div class="doc-field"><strong>Manifiesto Carga:</strong> <span>${doc.cargoDescription}</span></div>` : ''}
          <div class="doc-field"><strong>Caducidad:</strong> <span class="doc-date">${doc.expires}</span></div>
        </div>
        <div class="doc-footer-crypto">
          <span>CRIPTOCÓDIGO:</span> <code>${doc.quantumSignature ? doc.quantumSignature.substring(0, 16) + '...' : 'SIN CODIFICAR'}</code>
        </div>
      `;

      // Evento de selección para examinar en UV
      docEl.addEventListener('click', () => {
        this.sfx.playPaper();
        this.currentSelectedDoc = doc;
        this.signatureChecker.loadDocument(doc);
        document.querySelectorAll('.customs-doc').forEach(d => d.classList.remove('doc-selected'));
        docEl.classList.add('doc-selected');
        // Notificar en terminal
        this.showStationMessage(`Documento seleccionado: ${doc.title}. Puedes examinarlo bajo luz UV.`);
      });

      // Hacer arrastrable básico (desplazar por el escritorio)
      this.makeDraggable(docEl, idx);
      desk.appendChild(docEl);
    });
  }

  makeDraggable(element, index) {
    let pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;
    // Posición inicial escalonada
    element.style.left = (20 + index * 60) + 'px';
    element.style.top = (15 + index * 25) + 'px';

    element.onmousedown = (e) => {
      // Traer al frente
      document.querySelectorAll('.customs-doc').forEach(d => d.style.zIndex = '10');
      element.style.zIndex = '30';

      pos3 = e.clientX;
      pos4 = e.clientY;
      document.onmouseup = () => {
        document.onmouseup = null;
        document.onmousemove = null;
      };
      document.onmousemove = (e2) => {
        pos1 = pos3 - e2.clientX;
        pos2 = pos4 - e2.clientY;
        pos3 = e2.clientX;
        pos4 = e2.clientY;
        element.style.top = (element.offsetTop - pos2) + 'px';
        element.style.left = (element.offsetLeft - pos1) + 'px';
      };
    };
  }

  renderBribeOffer() {
    const bribeBox = document.getElementById('bribe-box-container');
    if (!bribeBox) return;

    if (this.currentTraveler && this.currentTraveler.bribeOffered > 0) {
      bribeBox.innerHTML = `
        <div class="bribe-card animate-pulse">
          <div class="bribe-header">
            <span>🤫 OFERTA CLANDESTINA</span>
            <span class="bribe-val">+${this.currentTraveler.bribeOffered} Cr</span>
          </div>
          <p class="bribe-desc">El viajero desliza un chip crediticio bajo el mostrador a cambio de un sello APROBADO.</p>
        </div>
      `;
    } else {
      bribeBox.innerHTML = '';
    }
  }

  handleDecision(decision) {
    if (!this.currentTraveler) return;

    this.sfx.playStamp(decision);
    this.activeStampOnTraveler = decision;
    this.renderHatchTraveler();

    const evaluation = rulesEngineInstance.evaluateTraveler(this.currentTraveler, this.currentDay);
    const isCorrect = (decision === evaluation.correctDecision);

    let penaltyCredits = 0;
    let citationReason = '';
    let bribeAccepted = false;

    // Verificar si aceptó soborno al aprobar a alguien no calificado
    if (decision === 'APPROVED' && this.currentTraveler.bribeOffered > 0 && !isCorrect) {
      bribeAccepted = true;
      this.credits += this.currentTraveler.bribeOffered;
      flagsInstance.setFlag('totalBribesTaken', flagsInstance.getFlag('totalBribesTaken') + 1);
      flagsInstance.modifyReputation('syndicate', 15);
      this.showStationMessage(`Aceptaste el soborno (+${this.currentTraveler.bribeOffered} Cr). El Sindicato aprueba tu discreción.`);
    }

    if (!isCorrect) {
      penaltyCredits = 15;
      this.credits = Math.max(0, this.credits - penaltyCredits);
      citationReason = `CITACIÓN DISCIPLINARIA FSO: Decisión incorrecta. Requerido: ${evaluation.correctDecision}. Motivo: ${evaluation.reasons.join(' ')}`;
      this.dayCycle.recordPenalty();
      this.showStationMessage(`⚠️ ${citationReason} (-${penaltyCredits} Cr)`, 'danger');

      if (this.currentTraveler.isInfected && decision === 'APPROVED') {
        flagsInstance.setFlag('quarantineBreachedCount', flagsInstance.getFlag('quarantineBreachedCount') + 1);
      }
      if (!this.currentTraveler.isInfected && decision === 'QUARANTINE') {
        flagsInstance.setFlag('innocentSentToQuarantine', flagsInstance.getFlag('innocentSentToQuarantine') + 1);
      }
    } else {
      // Recompensa estándar por acierto aduanero
      const salary = 10;
      this.credits += salary;
      this.showStationMessage(`✅ Inspección reglamentaria correcta. Bonificación de turno (+${salary} Cr).`, 'success');
    }

    // Gestionar repercusiones en historia si es personaje de trama
    if (this.currentTraveler.isVip) {
      const storyResult = storyGraphInstance.handleStoryDecision(this.currentTraveler.id, decision, bribeAccepted);
      if (storyResult.feedback) {
        this.showStationMessage(`📖 [TRAMA] ${storyResult.feedback}`);
      }
    }

    // Guardar en la base de datos
    dbInstance.recordDecision(this.sessionId, this.currentTraveler.id, {
      decision,
      isCorrect,
      penaltyCredits,
      bribeOffered: this.currentTraveler.bribeOffered || 0,
      bribeAccepted,
      citationReason
    });

    dbInstance.updateSession(this.sessionId, {
      inspector_credits: this.credits,
      fed_reputation: flagsInstance.getReputation('federation'),
      rebels_reputation: flagsInstance.getReputation('rebels'),
      syndicate_reputation: flagsInstance.getReputation('syndicate')
    });

    this.updateTopBar();

    // Avance de turno
    const cycleStatus = this.dayCycle.incrementProcessed();

    setTimeout(() => {
      if (cycleStatus.isQuotaMet) {
        this.handleDayComplete();
      } else {
        this.loadNextTraveler();
      }
    }, 1200);
  }

  handleDayComplete() {
    const stats = dbInstance.getStats(this.sessionId);
    const modal = document.getElementById('day-summary-modal');
    if (!modal) return;

    document.getElementById('summary-day-title').textContent = `INFORME DEL DÍA ${this.currentDay}`;
    document.getElementById('summary-credits').textContent = `${this.credits} Cr`;
    document.getElementById('summary-correct').textContent = `${stats.correctCount} viajeros`;
    document.getElementById('summary-violations').textContent = `${stats.errorsCount} citaciones`;
    document.getElementById('summary-accuracy').textContent = `${stats.accuracyPct}%`;

    const repFSO = flagsInstance.getReputation('federation');
    const repRebels = flagsInstance.getReputation('rebels');
    const repSyn = flagsInstance.getReputation('syndicate');

    document.getElementById('summary-rep-fso').textContent = `${repFSO}%`;
    document.getElementById('summary-rep-rebels').textContent = `${repRebels}%`;
    document.getElementById('summary-rep-syn').textContent = `${repSyn}%`;

    modal.classList.remove('hidden');
  }

  triggerFinalEnding() {
    const ending = storyGraphInstance.checkFinalEnding(this.credits, this.currentDay);
    const modal = document.getElementById('ending-modal');
    if (!modal) return;

    document.getElementById('ending-badge').textContent = ending.badge;
    document.getElementById('ending-title').textContent = ending.title;
    document.getElementById('ending-desc').textContent = ending.description;

    const stats = dbInstance.getStats(this.sessionId);
    document.getElementById('ending-final-credits').textContent = `${this.credits} Cr`;
    document.getElementById('ending-final-accuracy').textContent = `${stats.accuracyPct}%`;
    document.getElementById('ending-final-processed').textContent = `${stats.totalProcessed}`;

    modal.classList.remove('hidden');
  }

  updateTopBar() {
    document.getElementById('topbar-day').textContent = `DÍA ${this.currentDay}/5`;
    document.getElementById('topbar-credits').textContent = `${this.credits} Cr`;
    document.getElementById('topbar-quota').textContent = `${this.dayCycle.processedToday}/${this.dayCycle.quotaToday}`;
    document.getElementById('topbar-date').textContent = this.dayCycle.dayTargetDate;

    // Actualizar barras de reputación
    const repFSO = flagsInstance.getReputation('federation');
    const repRebels = flagsInstance.getReputation('rebels');
    const repSyn = flagsInstance.getReputation('syndicate');

    const barFso = document.getElementById('rep-bar-fso');
    const barReb = document.getElementById('rep-bar-rebels');
    const barSyn = document.getElementById('rep-bar-syndicate');

    if (barFso) barFso.style.width = `${repFSO}%`;
    if (barReb) barReb.style.width = `${repRebels}%`;
    if (barSyn) barSyn.style.width = `${repSyn}%`;
  }

  renderDirectivesManual(directive) {
    const container = document.getElementById('tab-panel-manual');
    const modalContainer = document.getElementById('manual-modal-body');

    const html = `
      <div class="directive-scroll">
        <h3 class="directive-title">${directive.title}</h3>
        <p class="directive-summary">${directive.summary}</p>
        
        <div class="directive-section">
          <h4>DOCUMENTACIÓN EXIGIDA:</h4>
          <ul>
            ${directive.requiredDocuments.map(d => `<li>• ${d === 'passport' ? 'Pasaporte Interestelar' : (d === 'medical_cert' ? 'Certificado Médico Xenológico' : 'Permiso de Carga')}</li>`).join('')}
          </ul>
        </div>

        <div class="directive-section">
          <h4>PLANETAS VETADOS / EMBARGO:</h4>
          <p>${directive.bannedPlanets && directive.bannedPlanets.length > 0 ? directive.bannedPlanets.join(', ') : 'Ninguno por ahora'}</p>
        </div>

        <div class="directive-section">
          <h4>ZONAS Y PROTOCOLOS DE CUARENTENA:</h4>
          <p>${directive.quarantineForPlanets && directive.quarantineForPlanets.length > 0 ? 'Planetas infectados: ' + directive.quarantineForPlanets.join(', ') : 'Solo síntomas visibles'}</p>
        </div>
      </div>
    `;

    if (container) container.innerHTML = html;
    if (modalContainer) modalContainer.innerHTML = html;
  }

  renderAuditLog() {
    const logContainer = document.getElementById('audit-log-list');
    if (!logContainer) return;

    const logs = dbInstance.dbData.auditLog.slice(-12).reverse();
    logContainer.innerHTML = logs.map(l => `
      <div class="log-item">
        <span class="log-time">${l.timestamp.slice(11, 19)}</span>
        <span class="log-event">[${l.event_type}]</span>
        <span class="log-details">${l.details}</span>
      </div>
    `).join('');
  }

  showStationMessage(text, type = 'info') {
    const consoleEl = document.getElementById('station-console-output');
    if (!consoleEl) return;

    const entry = document.createElement('div');
    entry.className = `console-entry entry-${type}`;
    entry.textContent = `[${new Date().toLocaleTimeString()}] ${text}`;
    consoleEl.prepend(entry);

    // Mantener máximo 8 líneas
    while (consoleEl.children.length > 8) {
      consoleEl.removeChild(consoleEl.lastChild);
    }
  }
}

// Inicialización automática al cargar el DOM
window.addEventListener('DOMContentLoaded', () => {
  const app = new OrbitalCustomsApp();
  app.init();
});
