/**
 * narrative/flags.js
 * Gestiona variables de estado narrativo, reputación de facciones y flags de decisiones.
 */

export class NarrativeFlags {
  constructor() {
    this.flags = {
      letVancePass: false,
      korvathBribeAccepted: false,
      lyraHelped: false,
      valeriusLoyaltyProven: false,
      zekeSmuggledCore: false,
      quarantineBreachedCount: 0,
      totalBribesTaken: 0,
      innocentSentToQuarantine: 0
    };

    this.reputation = {
      federation: 50,
      rebels: 50,
      syndicate: 50
    };
  }

  setFlag(key, value) {
    this.flags[key] = value;
  }

  getFlag(key) {
    return this.flags[key];
  }

  modifyReputation(faction, amount) {
    if (this.reputation[faction] !== undefined) {
      this.reputation[faction] = Math.max(0, Math.min(100, this.reputation[faction] + amount));
    }
  }

  getReputation(faction) {
    return this.reputation[faction] || 50;
  }

  getAllReputations() {
    return { ...this.reputation };
  }

  reset() {
    this.flags = {
      letVancePass: false,
      korvathBribeAccepted: false,
      lyraHelped: false,
      valeriusLoyaltyProven: false,
      zekeSmuggledCore: false,
      quarantineBreachedCount: 0,
      totalBribesTaken: 0,
      innocentSentToQuarantine: 0
    };
    this.reputation = {
      federation: 50,
      rebels: 50,
      syndicate: 50
    };
  }
}

export const flagsInstance = new NarrativeFlags();
