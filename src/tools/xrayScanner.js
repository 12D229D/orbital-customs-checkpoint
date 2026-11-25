/**
 * tools/xrayScanner.js
 * Herramienta diegética de inspección: Escáner de Rayos X de equipaje y maletines.
 */

export class XRayScanner {
  constructor(containerElement, audioCallback) {
    this.container = containerElement;
    this.audioCallback = audioCallback;
    this.currentTraveler = null;
    this.isActive = false;
  }

  loadTraveler(traveler) {
    this.currentTraveler = traveler;
    this.render();
  }

  togglePower() {
    this.isActive = !this.isActive;
    if (this.audioCallback) {
      this.audioCallback(this.isActive ? 'xray_on' : 'xray_off');
    }
    this.render();
  }

  render() {
    if (!this.container) return;

    if (!this.currentTraveler) {
      this.container.innerHTML = `
        <div class="tool-panel-empty">
          <div class="tool-icon">📦</div>
          <p>Ningún equipaje colocado en la cinta transportadora de Rayos X.</p>
        </div>
      `;
      return;
    }

    const hasContraband = this.currentTraveler.hasContraband;
    const contrabandIcon = this.currentTraveler.contrabandIcon || '☣️';
    const contrabandName = this.currentTraveler.contrabandName || 'Material No Identificado';

    this.container.innerHTML = `
      <div class="xray-tool-wrapper ${this.isActive ? 'active-power' : ''}">
        <div class="xray-header">
          <div class="xray-title">
            <span class="pulse-led ${this.isActive ? 'led-green' : 'led-amber'}"></span>
            <span>ESCÁNER RAYOS X DE ALTA DENSIDAD [KX-900]</span>
          </div>
          <button id="btn-toggle-xray" class="btn-tool-toggle ${this.isActive ? 'btn-active' : ''}">
            ${this.isActive ? '⚡ APAGAR TRANSMISOR' : '⚡ ACTIVAR HAZ DE FLUOR'}
          </button>
        </div>

        <div class="xray-screen-viewport">
          <div class="xray-scanlines"></div>
          <div class="xray-grid-overlay"></div>
          
          <div class="xray-luggage-box ${this.isActive ? 'transparent-mode' : 'opaque-mode'}">
            <div class="luggage-outer">
              <span class="luggage-tag">EQUIPAJE: #${this.currentTraveler.id.slice(-4)}</span>
              <div class="luggage-handle"></div>
            </div>

            ${this.isActive ? `
              <div class="xray-internal-contents">
                <div class="xray-silhouette harmless-item">
                  <span>🔋 Batería Ión-Litio</span>
                </div>
                <div class="xray-silhouette harmless-item">
                  <span>👔 Prendas Térmicas</span>
                </div>
                ${hasContraband ? `
                  <div class="xray-silhouette danger-item animate-pulse">
                    <span class="danger-icon">${contrabandIcon}</span>
                    <span class="danger-alert">¡ANOMALÍA DETECTADA!</span>
                    <span class="danger-name">${contrabandName}</span>
                  </div>
                ` : `
                  <div class="xray-silhouette clear-status">
                    <span>✅ Densidad homogénea normal</span>
                  </div>
                `}
              </div>
            ` : `
              <div class="xray-standby-view">
                <span>Presione ACTIVAR para emitir radiación diagnóstica</span>
              </div>
            `}
          </div>
        </div>

        <div class="xray-readout">
          <div class="readout-col">
            <span class="readout-label">VOLTAJE TUBO:</span>
            <span class="readout-val">${this.isActive ? '160 kV (ALTA PENETRACIÓN)' : '0 kV (STANDBY)'}</span>
          </div>
          <div class="readout-col">
            <span class="readout-label">RESULTADO ESPECTRAL:</span>
            <span class="readout-val ${this.isActive && hasContraband ? 'text-danger' : 'text-success'}">
              ${this.isActive ? (hasContraband ? '⚠️ ALERTA: CONTRABANDO DETECTADO' : 'NORMAL (Sin anomalías)') : 'EN ESPERA'}
            </span>
          </div>
        </div>
      </div>
    `;

    const toggleBtn = this.container.querySelector('#btn-toggle-xray');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => this.togglePower());
    }
  }
}
