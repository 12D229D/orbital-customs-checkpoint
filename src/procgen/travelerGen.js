/**
 * procgen/travelerGen.js
 * Generador procedural de viajeros extraterrestres y humanos, combinando lore,
 * rasgos anatómicos en SVG procedural y anomalías de seguridad.
 */

import rulesData from '../data/rules.json' with { type: 'json' };
import { generateDocuments } from './documentGen.js';

const SPECIES_LIST = [
  { name: 'Humano', color: '#e0a982', ears: 'round', eyes: 2, eyeColor: '#34d399' },
  { name: 'Sauriano de Drakon', color: '#10b981', ears: 'spiky', eyes: 2, eyeColor: '#f59e0b' },
  { name: 'Cyborg Telépata', color: '#94a3b8', ears: 'metal', eyes: 2, eyeColor: '#38bdf8' },
  { name: 'Insectoide de Mantis-9', color: '#a855f7', ears: 'antenna', eyes: 4, eyeColor: '#ef4444' },
  { name: 'Acuático de Gliese', color: '#06b6d4', ears: 'fins', eyes: 2, eyeColor: '#a7f3d0' }
];

const PLANETS = [
  'Tierra-Neo',
  'Marte-Alto',
  'Kepler-186f',
  'Tartarus-Prime',
  'Xylos-IV',
  'Aethelgard',
  'Nova-Gorgon',
  'Titan-Depths'
];

const DESTINATIONS = [
  'Sector Residencial A-1',
  'Muelles de Flete Comercial',
  'Laboratorios Bio-orbitales',
  'Nave Hospital de la Cruz Estelar',
  'Consulado Central de la FSO'
];

const FIRST_NAMES = ['Kael', 'Jorath', 'Vanya', 'Zarek', 'Mira', 'T-800', 'Aurelius', 'Nyx', 'Darian', 'Zephyr', 'Orion', 'Sasha'];
const LAST_NAMES = ['Voss', 'Reyes', 'Tarkin', 'Solari', 'Drakos', 'Kovacs', 'Winter', 'Krell', 'Chen', 'Zuberi', 'O’Connor'];

const CONTRABAND_ITEMS = [
  { type: 'bioweapon', name: 'Cápsula con Esporas Xenomórficas', icon: '☣️' },
  { type: 'plasma_blaster', name: 'Bláster de Plasma Militar Oculto', icon: '🔫' },
  { type: 'xenomorph_egg', name: 'Huevo Embriónico Parásito Criopreservado', icon: '🥚' },
  { type: 'hyper_stimulant', name: 'Contenedor de Hiper-Estimulante Ilegal V-8', icon: '🧪' }
];

export function generateTraveler(dayNumber, queueIndex, storyTraveler = null) {
  if (storyTraveler) {
    const traveler = {
      id: storyTraveler.id,
      name: storyTraveler.name,
      species: storyTraveler.species,
      origin: storyTraveler.origin,
      destination: 'Sector Central',
      avatarSeed: storyTraveler.name.length,
      isVip: true,
      isInfected: storyTraveler.isInfected,
      symptoms: storyTraveler.symptoms,
      hasContraband: storyTraveler.hasContraband,
      contrabandItem: storyTraveler.contrabandItem,
      contrabandName: storyTraveler.contrabandName,
      hasForgedDocs: storyTraveler.forgedElements && storyTraveler.forgedElements.length > 0,
      forgedElements: storyTraveler.forgedElements || [],
      dialogue: storyTraveler.dialogue,
      bribeOffered: storyTraveler.bribeOffered || 0,
      narrativeChoice: storyTraveler.narrativeChoice,
      factionAffiliation: storyTraveler.factionAffiliation,
      avatarSvg: renderProceduralAvatar(storyTraveler.species, storyTraveler.isInfected)
    };
    traveler.documents = generateDocuments(traveler, dayNumber, rulesData);
    return traveler;
  }

  // Generación procedural común
  const speciesObj = SPECIES_LIST[Math.floor(Math.random() * SPECIES_LIST.length)];
  const name = FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)] + ' ' + LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)];
  const origin = PLANETS[Math.floor(Math.random() * PLANETS.length)];
  const destination = DESTINATIONS[Math.floor(Math.random() * DESTINATIONS.length)];

  // Probabilidad de infección y contrabando según el día
  const infectionChance = dayNumber >= 2 ? 0.35 : 0;
  const isInfected = Math.random() < infectionChance;
  const symptoms = isInfected 
    ? rulesData.quarantineSymptoms[Math.floor(Math.random() * rulesData.quarantineSymptoms.length)] 
    : 'Ninguno detectable (Tejido celular estable)';

  const contrabandChance = dayNumber >= 3 ? 0.30 : 0.05;
  const hasContraband = Math.random() < contrabandChance;
  const contrabandData = hasContraband 
    ? CONTRABAND_ITEMS[Math.floor(Math.random() * CONTRABAND_ITEMS.length)] 
    : null;

  // Anomalías en documentos (falsificaciones)
  const forgeryChance = 0.35;
  const hasForgedDocs = Math.random() < forgeryChance;
  const forgeryTypes = ['expired_passport', 'name_mismatch', 'fake_medical_stamp', 'crypto_signature_invalid'];
  const forgedElements = hasForgedDocs ? [forgeryTypes[Math.floor(Math.random() * forgeryTypes.length)]] : [];

  const bribesAvailable = Math.random() < 0.25;
  const bribeOffered = bribesAvailable ? Math.floor(Math.random() * 3 + 1) * 15 : 0;

  const traveler = {
    id: 'trav_' + dayNumber + '_' + queueIndex + '_' + Math.random().toString(36).substr(2, 5),
    name,
    species: speciesObj.name,
    origin,
    destination,
    isVip: false,
    isInfected,
    symptoms,
    hasContraband,
    contrabandItem: contrabandData ? contrabandData.type : null,
    contrabandName: contrabandData ? contrabandData.name : null,
    contrabandIcon: contrabandData ? contrabandData.icon : null,
    hasForgedDocs,
    forgedElements,
    bribeOffered,
    dialogue: getGenericDialogue(speciesObj.name, isInfected),
    avatarSvg: renderProceduralAvatar(speciesObj.name, isInfected)
  };

  traveler.documents = generateDocuments(traveler, dayNumber, rulesData);
  return traveler;
}

function getGenericDialogue(species, isInfected) {
  if (isInfected) {
    return 'Cof... disculpe, oficial. El aire reciclado de la lanzadera me irrita los pulmones.';
  }
  const quotes = [
    'Tengo prisa, mi turno en la refinería orbital empieza en treinta minutos estándar.',
    'Los sellos y firmas están verificados en la red de comunicaciones. Por favor revise.',
    'Viaje largo desde las colonias exteriores. Solo quiero llegar a mi cabina y descansar.',
    'La gloria de la Federación Solar ilumina nuestro camino, oficial.'
  ];
  return quotes[Math.floor(Math.random() * quotes.length)];
}

export function renderProceduralAvatar(speciesName, isInfected) {
  let skinColor = '#38bdf8';
  let eyes = 2;
  let eyeColor = '#34d399';
  let extraFeatures = '';

  if (speciesName.includes('Humano') || speciesName === 'Humana') {
    skinColor = '#e0a982';
    eyeColor = '#1e293b';
  } else if (speciesName.includes('Sauriano')) {
    skinColor = '#10b981';
    eyeColor = '#f59e0b';
    extraFeatures = `<polygon points="35,20 40,5 45,20" fill="#047857" /><polygon points="55,20 60,5 65,20" fill="#047857" />`;
  } else if (speciesName.includes('Cyborg')) {
    skinColor = '#94a3b8';
    eyeColor = '#06b6d4';
    extraFeatures = `<line x1="20" y1="40" x2="80" y2="40" stroke="#06b6d4" stroke-width="2" stroke-dasharray="3,3" /><circle cx="50" cy="20" r="4" fill="#38bdf8" />`;
  } else if (speciesName.includes('Insectoide')) {
    skinColor = '#a855f7';
    eyes = 4;
    eyeColor = '#ef4444';
    extraFeatures = `<path d="M 25,25 Q 15,5 10,10" stroke="#7e22ce" stroke-width="3" fill="none" /><path d="M 75,25 Q 85,5 90,10" stroke="#7e22ce" stroke-width="3" fill="none" />`;
  } else {
    skinColor = '#0284c7';
    eyeColor = '#a7f3d0';
  }

  const infectedGlow = isInfected ? `
    <circle cx="35" cy="65" r="7" fill="#84cc16" opacity="0.8" filter="blur(2px)" />
    <circle cx="65" cy="70" r="5" fill="#84cc16" opacity="0.8" filter="blur(2px)" />
    <path d="M 40,80 Q 50,88 60,80" stroke="#84cc16" stroke-width="2" fill="none" />
  ` : '';

  return `
    <svg viewBox="0 0 100 100" class="traveler-svg" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="grad-helm" cx="50%" cy="40%" r="50%">
          <stop offset="0%" stop-color="#334155" />
          <stop offset="100%" stop-color="#0f172a" />
        </radialGradient>
      </defs>
      <!-- Casco / Traje de Vacío -->
      <path d="M 15,95 Q 50,75 85,95 L 90,100 L 10,100 Z" fill="#1e293b" stroke="#475569" stroke-width="2" />
      <!-- Cuello -->
      <rect x="40" y="70" width="20" height="15" fill="#334155" />
      <!-- Cabeza Base -->
      <ellipse cx="50" cy="50" rx="30" ry="34" fill="${skinColor}" stroke="#1e293b" stroke-width="2" />
      ${extraFeatures}
      <!-- Ojos -->
      ${eyes === 4 ? `
        <ellipse cx="38" cy="42" rx="4" ry="6" fill="${eyeColor}" />
        <ellipse cx="62" cy="42" rx="4" ry="6" fill="${eyeColor}" />
        <ellipse cx="44" cy="54" rx="3" ry="4" fill="${eyeColor}" />
        <ellipse cx="56" cy="54" rx="3" ry="4" fill="${eyeColor}" />
      ` : `
        <ellipse cx="38" cy="48" rx="6" ry="7" fill="#0f172a" />
        <circle cx="39" cy="47" r="3" fill="${eyeColor}" />
        <ellipse cx="62" cy="48" rx="6" ry="7" fill="#0f172a" />
        <circle cx="61" cy="47" r="3" fill="${eyeColor}" />
      `}
      <!-- Boca / Visera -->
      <line x1="42" y1="68" x2="58" y2="68" stroke="#1e293b" stroke-width="3" stroke-linecap="round" />
      ${infectedGlow}
    </svg>
  `;
}
