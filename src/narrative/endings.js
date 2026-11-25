/**
 * narrative/endings.js
 * Determina cuál de los 5 finales se activa al finalizar la semana de trabajo o por colapso prematuro.
 * 
 * 5 Finales:
 * 1. Lealtad a la Federación (The Iron Gatekeeper)
 * 2. Rebelde Simpatizante (Savior of the Outcasts)
 * 3. Colapso de Cuarentena (Orbital Contagion)
 * 4. Rico Corrupto (Syndicate Barón)
 * 5. Mártir Humanitario (The Sacrificed Shield)
 */

export const ENDINGS = {
  FEDERATION_LOYALIST: {
    id: 'FEDERATION_LOYALIST',
    title: '🛡️ Final 1: El Escudo de Hierro de la Federación',
    badge: 'LEALTAD ABSOLUTA',
    themeClass: 'ending-fed',
    description: `Cumpliste cada directriz con frialdad matemática. El Alto Mando Federal te asciende a Inspector General de la Flota Estelar. Para la historia de la FSO eres un modelo de deber; para los desterrados en las lunas de desechos, el rostro impasible de su condena.`
  },
  REBEL_SAVIOR: {
    id: 'REBEL_SAVIOR',
    title: '⚡ Final 2: Chispa Insurgente en el Vacío',
    badge: 'LIBERTAD ALCANZADA',
    themeClass: 'ending-rebels',
    description: `Priorizaste la vida sobre los decretos opresivos. Lyra y los refugiados de Nova Libertas lograron establecer la colonia libre de Eos-4 gracias a tus permisos de paso. La Federación pone precio a tu cabeza, pero el Frente Libre te rescata en la última nave de escape.`
  },
  QUARANTINE_COLLAPSE: {
    id: 'QUARANTINE_COLLAPSE',
    title: '☣️ Final 3: Holocausto Biológico Orbital',
    badge: 'COLAPSO TOTAL',
    themeClass: 'ending-outbreak',
    description: `Los fallos de inspección y los viajeros infectados que cruzaron la esclusa liberaron el Xenovirus Z-9 en los ductos de ventilación de la estación. Las sirenas aúllan mientras las compuertas se sellan automáticamente desde el exterior para incinerar el sector. Nadie sale con vida.`
  },
  CORRUPT_BARON: {
    id: 'CORRUPT_BARON',
    title: '💎 Final 4: El Barón de las Esclusas',
    badge: 'CORRUPCIÓN TOTAL',
    themeClass: 'ending-syndicate',
    description: `Cada soborno contó. Acumulaste una fortuna clandestina en créditos y pagarés de Helios. Cuando la estación entra en crisis militar, compras tu pasaje privado a los casinos flotantes de Venus, retirándote en lujo mientras el sector se consume en caos.`
  },
  HUMANITARIAN_MARTYR: {
    id: 'HUMANITARIAN_MARTYR',
    title: '🕊️ Final 5: El Mártir de la Esclusa 73',
    badge: 'SACRIFICIO HUMANO',
    themeClass: 'ending-martyr',
    description: `Rechazaste la codicia y la tiranía por igual. Protegiste a los inocentes y detuviste el virus asumiendo todas las multas disciplinarias hasta quedar en bancarrota. La Federación te arresta por desacato, pero el recuerdo de tu compasión inspira huelgas pacíficas en tres sistemas estelares.`
  }
};

export function evaluateEnding(flags, reputation, credits, dayNumber) {
  // Condición inmediata de colapso de cuarentena
  if (flags.quarantineBreachedCount >= 2) {
    return ENDINGS.QUARANTINE_COLLAPSE;
  }

  // Si acumuló muchos sobornos y créditos
  if (credits >= 130 && flags.totalBribesTaken >= 2) {
    return ENDINGS.CORRUPT_BARON;
  }

  // Si apoyó a los rebeldes y tiene alta reputación rebelde
  if (reputation.rebels >= 70 || (flags.lyraHelped && reputation.rebels > reputation.federation)) {
    return ENDINGS.REBEL_SAVIOR;
  }

  // Si fue ultra leal a la Federación
  if (reputation.federation >= 70 && flags.valeriusLoyaltyProven) {
    return ENDINGS.FEDERATION_LOYALIST;
  }

  // Si mantuvo empatía arriesgando créditos pero sin dejarse corromper
  if (flags.innocentSentToQuarantine === 0 && flags.totalBribesTaken === 0 && credits <= 60) {
    return ENDINGS.HUMANITARIAN_MARTYR;
  }

  // Fallbacks basados en reputación dominante
  if (reputation.syndicate > 65) {
    return ENDINGS.CORRUPT_BARON;
  }
  if (reputation.rebels > reputation.federation) {
    return ENDINGS.REBEL_SAVIOR;
  }
  return ENDINGS.FEDERATION_LOYALIST;
}
