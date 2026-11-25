/**
 * procgen/documentGen.js
 * Genera documentos para los viajeros con sellos, números de serie, criptofirmas y posibles falsificaciones.
 */

export function generateDocuments(traveler, dayNumber, rules) {
  const docs = [];
  const currentDate = rules.dailyDirectives[String(dayNumber)].targetDate;
  const isDocForged = traveler.hasForgedDocs;
  const forgedElement = traveler.forgedElements && traveler.forgedElements.length > 0 
    ? traveler.forgedElements[0] 
    : null;

  // 1. PASAPORTE INTERESTELAR (Siempre obligatorio)
  const passportExpiry = (isDocForged && forgedElement === 'expired_passport')
    ? '2347-04-12' // Fecha vencida
    : '2352-08-30'; // Fecha futura válida

  const passportHolder = (isDocForged && forgedElement === 'name_mismatch')
    ? traveler.name.split(' ')[0] + ' Xenov'
    : traveler.name;

  const passport = {
    id: 'doc_pass_' + traveler.id,
    type: 'passport',
    title: 'Pasaporte Interestelar',
    docNumber: 'FSO-' + Math.floor(100000 + Math.random() * 900000),
    holderName: passportHolder,
    species: traveler.species,
    origin: traveler.origin,
    destination: traveler.destination,
    expires: passportExpiry,
    seal: 'FSO-VERIFIED',
    quantumSignature: 'QS-VALID-' + Math.random().toString(36).substring(2, 8).toUpperCase(),
    quantumSignatureValid: true,
    isForged: (isDocForged && (forgedElement === 'expired_passport' || forgedElement === 'name_mismatch')),
    forgeryReason: forgedElement === 'expired_passport' ? 'Fecha de caducidad expirada' : (forgedElement === 'name_mismatch' ? 'El nombre no coincide con el registro' : '')
  };
  docs.push(passport);

  // 2. CERTIFICADO MÉDICO XENOLÓGICO (Obligatorio desde Día 2)
  if (dayNumber >= 2 || traveler.requireMedicalCert) {
    const medSeal = (isDocForged && forgedElement === 'fake_medical_stamp')
      ? 'PIRATE-SEAL-INVALID'
      : 'SIG-SOLARIS';

    const isSignatureTampered = (isDocForged && forgedElement === 'crypto_signature_invalid');

    docs.push({
      id: 'doc_med_' + traveler.id,
      type: 'medical_cert',
      title: 'Certificado Médico Xenológico',
      docNumber: 'MED-X9-' + Math.floor(10000 + Math.random() * 90000),
      holderName: traveler.name,
      testResult: traveler.isInfected ? 'ANÓMALO: Biomarcador Z-9 Positivo' : 'NEGATIVO (Sin patógenos)',
      biometricStatus: traveler.symptoms,
      expires: '2349-01-15',
      seal: medSeal,
      quantumSignature: isSignatureTampered ? 'QS-CORRUPTED-HASH' : 'QS-BIO-CERT-' + Math.random().toString(36).substring(2, 6).toUpperCase(),
      quantumSignatureValid: !isSignatureTampered,
      isForged: (isDocForged && (forgedElement === 'fake_medical_stamp' || forgedElement === 'crypto_signature_invalid')),
      forgeryReason: forgedElement === 'fake_medical_stamp' ? 'Sello médico pirata no reconocido por la FSO' : (isSignatureTampered ? 'Firma cuántica corrupta bajo luz UV' : '')
    });
  }

  // 3. PERMISO DE CARGA Y LOGÍSTICA (Obligatorio desde Día 3 si transporta equipaje)
  if (dayNumber >= 3 || traveler.hasCargo) {
    const cargoSeal = 'KRONOS-VALID';
    const cargoManifest = traveler.hasContraband 
      ? 'Contenedor sellado de aleación densa (Material no declarado)'
      : 'Provisiones sintéticas hidropónicas y herramientas de vacío';

    docs.push({
      id: 'doc_cargo_' + traveler.id,
      type: 'cargo_permit',
      title: 'Manifiesto y Permiso de Carga',
      docNumber: 'CARGO-' + Math.floor(200000 + Math.random() * 800000),
      holderName: traveler.name,
      originPlanet: traveler.origin,
      cargoDescription: cargoManifest,
      declaredWeight: (Math.random() * 80 + 20).toFixed(1) + ' kg',
      expires: '2348-12-01',
      seal: cargoSeal,
      quantumSignature: 'QS-CARGO-' + Math.random().toString(36).substring(2, 8).toUpperCase(),
      quantumSignatureValid: true,
      isForged: false
    });
  }

  return docs;
}
