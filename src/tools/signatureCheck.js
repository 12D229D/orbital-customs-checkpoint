/**
 * tools/signatureCheck.js
 * Lámpara de luz ultravioleta y cotejo de firmas cuánticas para detectar falsificaciones.
 */

export class SignatureChecker {
  constructor(containerElement, audioCallback) {
    this.container = containerElement;
    this.audioCallback = audioCallback;
    this.isUvOn = false;
    this.currentDocument = null;
  }

  loadDocument(doc) {
    this.currentDocument = doc;
    this.render();
  }

  toggleUv() {
    this.isUvOn = !this.isUvOn;
    if (this.audioCallback) {
      this.audioCallback(this.isUvOn ? 'uv_on' : 'uv_off');
    }
    this.render();
  }

  render() {
    if (!this.container) return;

    if (!this.currentDocument) {
      this.container.innerHTML = `
        <div class="tool-panel-empty">
          <div class="tool-icon">🔍</div>
          <p>Haz clic en cualquier documento del escritorio para examinar su criptofirma UV.</p>
        </div>
      `;
      return;
    }

    const doc = this.currentDocument;
    const isValid = doc.quantumSignatureValid;
    const isCorruptHash = doc.quantumSignature && doc.quantumSignature.includes('CORRUPTED');

    this.container.innerHTML = `
      <div class="uv-tool-wrapper ${this.isUvOn ? 'uv-active' : ''}">
        <div class="uv-header">
          <div class="uv-title">
            <span class="pulse-led ${this.isUvOn ? 'led-purple' : 'led-amber'}"></span>
            <span>VERIFICADOR CRIPTOGRÁFICO UV [SPECTRA-365nm]</span>
          </div>
          <button id="btn-toggle-uv" class="btn-tool-toggle ${this.isUvOn ? 'btn-active-purple' : ''}">
            ${this.isUvOn ? '💡 APAGAR LUZ UV' : '💡 ACTIVAR LUZ UV'}
          </button>
        </div>

        <div class="uv-viewport">
          <div class="uv-doc-preview ${this.isUvOn ? 'illuminated-uv' : ''}">
            <div class="uv-doc-header">
              <span class="doc-badge">${doc.title}</span>
              <span class="doc-code">${doc.docNumber || 'DOC-ORBITAL'}</span>
            </div>

            <div class="uv-field-row">
              <span>TITULAR:</span>
              <strong>${doc.holderName}</strong>
            </div>

            <div class="uv-field-row">
              <span>SELLO OFICIAL:</span>
              <span class="seal-text ${doc.isForged && doc.seal && !doc.seal.includes('FSO') ? 'seal-forged' : ''}">
                ${doc.seal || 'SIN SELLO'}
              </span>
            </div>

            <div class="uv-crypto-box">
              <div class="crypto-label">HOLO-MARCA DE AGUA (SOLO VISIBLE BAJO UV 365nm):</div>
              ${this.isUvOn ? `
                <div class="crypto-decoded ${isValid ? 'valid-crypto' : 'tampered-crypto'}">
                  <div class="crypto-glyph">${isValid ? '🔐 [FSO-CERTIFICADO GENUINO]' : '⚠️ [ALERTA: CLAVE CRIPTOGRÁFICA ROTA / FRAUDULENTA]'}</div>
                  <div class="crypto-hash">${doc.quantumSignature || 'QS-UNKNOWN'}</div>
                  ${isCorruptHash || !isValid ? `
                    <div class="crypto-warning">¡ADVERTENCIA! Cripto-firma adulterada o no coincide con los servidores orbitales.</div>
                  ` : `
                    <div class="crypto-ok">Certificación verificada por el satélite de autenticación Solaris.</div>
                  `}
                </div>
              ` : `
                <div class="crypto-hidden">
                  <span>[Tinta cuántica invisible a simple vista. Enciende la luz UV]</span>
                </div>
              `}
            </div>
          </div>
        </div>
      </div>
    `;

    const toggleBtn = this.container.querySelector('#btn-toggle-uv');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => this.toggleUv());
    }
  }
}
