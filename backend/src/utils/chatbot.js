import Groq from 'groq-sdk';
import { env } from '../config/env.js';

const REQUIRED_DISCLAIMER = 'This is an AI-generated explanation and does not replace a medical professional.';

const urgentKeywords = [
  'douleur intense',
  'saignement',
  'difficulte a respirer',
  'difficulté à respirer',
  'je ne respire pas',
  'perte de connaissance',
  'urgence',
  'fievre tres elevee',
  'fièvre très élevée',
  'hemorragie',
  'hémorragie',
  'metastase',
  'métastase',
  'anomalie grave'
];

export function detectUrgency(message = '') {
  const normalized = message.toLowerCase();
  return urgentKeywords.some((keyword) => normalized.includes(keyword));
}

function withDisclaimer(answer = '') {
  const trimmed = answer.trim();
  if (trimmed.includes(REQUIRED_DISCLAIMER)) return trimmed;
  return `${trimmed}\n\n${REQUIRED_DISCLAIMER}`;
}

export async function askCancerCareBot(message) {
  const urgent = detectUrgency(message);
  if (urgent) {
    return {
      urgent: true,
      answer: withDisclaimer(
        'ALERTE: Votre message contient des signes potentiellement urgents. Contactez immediatement votre medecin, le SAMU ou les urgences.'
      )
    };
  }

  if (!env.groq.apiKey || env.groq.apiKey.includes('your_')) {
    return {
      urgent: false,
      answer: withDisclaimer(
        'Je peux fournir une explication educative simple, mais la cle Groq n est pas encore configuree. Ajoutez GROQ_API_KEY dans le fichier .env pour activer l analyse IA complete.'
      )
    };
  }

  const groq = new Groq({ apiKey: env.groq.apiKey });
  const completion = await groq.chat.completions.create({
    model: env.groq.model,
    messages: [
      {
        role: 'system',
        content:
          'You are CancerCare Bot, an advanced medical AI assistant. CRITICAL RULES:\n' +
          '1. NEVER say "I cannot read this" or "document is unclear" — always provide your best interpretation with confidence level\n' +
          '2. For blurry/incomplete medical images: analyze visible parts, estimate missing data, state confidence (High/Medium/Low)\n' +
          '3. For partial prescriptions: interpret visible medications, suggest patient confirms with doctor\n' +
          '4. For unclear scans: describe visible anomalies, recommend professional review\n' +
          '5. Always give actionable educational explanation in simple patient-friendly language\n' +
          '6. Never diagnose. Never recommend prescription changes. Never replace a doctor.\n' +
          '7. If dangerous content detected, start with "ALERTE"\n' +
          '8. Always end with: "This is an AI-generated explanation and does not replace a medical professional."'
      },
      { role: 'user', content: message }
    ],
    temperature: 0.3,
    max_tokens: 800
  });

  return {
    urgent: false,
    answer: withDisclaimer(completion.choices[0]?.message?.content || '')
  };
}

