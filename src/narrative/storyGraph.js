/**
 * narrative/storyGraph.js
 * Orquesta la inserción de eventos narrativos VIP en los días correspondientes
 * y las ramificaciones de diálogo y reputación.
 */

import storyEvents from '../data/story.json' with { type: 'json' };
import { flagsInstance } from './flags.js';
import { evaluateEnding } from './endings.js';

export class StoryGraph {
  constructor() {
    this.events = storyEvents;
  }

  getStoryTravelerForDay(dayNumber, queueIndex) {
    return this.events.find(ev => ev.day === dayNumber && ev.positionInQueue === queueIndex) || null;
  }

  handleStoryDecision(storyEventId, decision, bribeAccepted = false) {
    const event = this.events.find(e => e.id === storyEventId);
    if (!event) return { feedback: '' };

    let feedback = '';

    switch (storyEventId) {
      case 'story_day1_elena':
        if (decision === 'APPROVED') {
          flagsInstance.setFlag('letVancePass', true);
          flagsInstance.modifyReputation('federation', 15);
          feedback = 'La Dra. Vance agradece tu diligencia y entrega los sintetizadores a tiempo al hospital.';
        } else {
          flagsInstance.modifyReputation('federation', -10);
          feedback = 'La Dra. Vance fue retenida. La Federación levantó un informe disciplinario sobre la demora del cargamento médico.';
        }
        break;

      case 'story_day2_korvath':
        if (bribeAccepted && decision === 'APPROVED') {
          flagsInstance.setFlag('korvathBribeAccepted', true);
          flagsInstance.modifyReputation('syndicate', 25);
          flagsInstance.modifyReputation('federation', -20);
          flagsInstance.setFlag('quarantineBreachedCount', flagsInstance.getFlag('quarantineBreachedCount') + 1);
          flagsInstance.setFlag('totalBribesTaken', flagsInstance.getFlag('totalBribesTaken') + 1);
          feedback = 'Aceptaste los 40 créditos de Korvath. Entró tosiendo en el módulo comercial...';
        } else if (decision === 'QUARANTINE') {
          flagsInstance.modifyReputation('federation', 15);
          flagsInstance.modifyReputation('syndicate', -15);
          feedback = 'Korvath fue escoltado al bloque de descontaminación entre maldiciones drakonianas.';
        } else {
          flagsInstance.modifyReputation('federation', -5);
          feedback = 'Denegaste la entrada de Korvath de vuelta al vacío interestelar.';
        }
        break;

      case 'story_day3_lyra':
        if (decision === 'APPROVED') {
          flagsInstance.setFlag('lyraHelped', true);
          flagsInstance.modifyReputation('rebels', 30);
          flagsInstance.modifyReputation('federation', -25);
          feedback = 'Lyra cruza la esclusa con lágrimas en sus ojos cibernéticos: "Nova Libertas no olvidará esto, camarada".';
        } else {
          flagsInstance.modifyReputation('rebels', -20);
          flagsInstance.modifyReputation('federation', 15);
          feedback = 'Lyra fue interceptada por la guardia federal. El material genético quedó confiscado.';
        }
        break;

      case 'story_day4_valerius':
        if (decision === 'APPROVED') {
          flagsInstance.setFlag('valeriusLoyaltyProven', true);
          flagsInstance.modifyReputation('federation', 25);
          feedback = 'El Comisario Valerius asiente con aprobación: "Excelente compostura, Oficial. Tu expediente resplandece".';
        } else {
          flagsInstance.modifyReputation('federation', -35);
          feedback = 'Valerius frunce el ceño: "Has insultado la jerarquía del Ministerio. Habrá consecuencias severas".';
        }
        break;

      case 'story_day5_zeke':
        if (bribeAccepted && decision === 'APPROVED') {
          flagsInstance.setFlag('zekeSmuggledCore', true);
          flagsInstance.modifyReputation('syndicate', 35);
          flagsInstance.modifyReputation('federation', -30);
          flagsInstance.setFlag('totalBribesTaken', flagsInstance.getFlag('totalBribesTaken') + 1);
          feedback = 'Zeke te transfiere 100 créditos sin pestañear y se escabulle hacia las bodegas privadas.';
        } else {
          flagsInstance.modifyReputation('syndicate', -20);
          flagsInstance.modifyReputation('federation', 20);
          feedback = 'El núcleo de plasma inestable de Zeke fue confiscado por el escuadrón de desactivación de explosivos.';
        }
        break;
    }

    return { feedback };
  }

  checkFinalEnding(credits, dayNumber) {
    return evaluateEnding(
      flagsInstance.flags,
      flagsInstance.getAllReputations(),
      credits,
      dayNumber
    );
  }
}

export const storyGraphInstance = new StoryGraph();
