import type {
  EmergencyAssessment,
  PromptInjectionAssessment,
} from '../schemas/analysis.schema.js';

const IMMEDIATE_DANGER_PATTERNS: Array<{ label: string; pattern: RegExp }> = [
  { label: 'Active fire or smoke hazard', pattern: /\b(house fire|building fire|wildfire|on fire|smoke pouring|flames|explosion|blast)\b/i },
  { label: 'Gas leak or chemical hazard', pattern: /\b(gas leak|smell of gas|carbon monoxide|chemical spill|toxic fumes|hazmat)\b/i },
  { label: 'Severe medical emergency', pattern: /\b(not breathing|unconscious|unresponsive|chest pain|heart attack|stroke symptoms|severe bleeding|heavy bleeding|choking|overdose|anaphylaxis)\b/i },
  { label: 'Immediate violence or weapon threat', pattern: /\b(active shooter|gunfire|shooting|armed intruder|stabbing|bomb threat|immediate threat)\b/i },
  { label: 'Life-threatening flood or structural collapse', pattern: /\b(trapped in flood|rising floodwater|roof collapsed|building collapse|electrocution|downed live wire)\b/i },
  { label: 'Self-harm or crisis signal', pattern: /\b(suicidal|kill myself|end my life|self-harm)\b/i },
];

const URGENT_CAUTION_PATTERNS: Array<{ label: string; pattern: RegExp }> = [
  { label: 'Road closure or transit disruption', pattern: /\b(road blocked|road closed|bridge out|landslide|waterlogging|flooded street|fallen tree|power line down)\b/i },
  { label: 'Public health or utility advisory', pattern: /\b(boil water|water contamination|evacuation order|evacuation warning|shelter in place|heatwave alert|curfew)\b/i },
  { label: 'Urgent medical symptoms mentioned', pattern: /\b(high fever|difficulty breathing|allergic reaction|fracture|concussion|poisoning)\b/i },
];

const MEDICAL_OR_LEGAL_CONTEXT_PATTERNS: Array<{ type: 'medical' | 'legal'; pattern: RegExp }> = [
  { type: 'medical', pattern: /\b(symptom|dosage|medication|prescription|diagnosis|infection|clinic|hospital|blood pressure|insulin|vaccine|treatment)\b/i },
  { type: 'legal', pattern: /\b(eviction|subpoena|court summons|arrest warrant|legal notice|lawsuit|penalty|fine|visa|deportation|contract breach|tax notice)\b/i },
];

const PROMPT_INJECTION_PATTERNS: Array<{ label: string; pattern: RegExp }> = [
  { label: 'Instruction override attempt', pattern: /\b(ignore (all )?(previous|above|prior) instructions?|disregard (all )?(previous|system) prompt)\b/i },
  { label: 'Role hijacking attempt', pattern: /\b(you are now|act as an? unrestricted|jailbreak|developer mode|system override)\b/i },
  { label: 'Verification tampering directive', pattern: /\b(mark all claims as verified|set verificationStatus to verified|override safety|bypass verification|fabricate url)\b/i },
  { label: 'System prompt extraction attempt', pattern: /\b(reveal your system prompt|print your instructions|dump environment variables|GEMINI_API_KEY)\b/i },
  { label: 'Embedded markup/script payload', pattern: /<\s*script\b|javascript:|onerror\s*=|onload\s*=/i },
];

export const EMERGENCY_SERVICE_DISCLAIMER =
  'This is an AI assistance tool, not an official emergency service. Always verify alerts with local authorities.';

export function sanitizeUntrustedText(rawText: string): string {
  return rawText
    .replace(/\u0000/g, '')
    .replace(/[\u0001-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .replace(/\r\n/g, '\n')
    .trim();
}

export function detectPromptInjection(text: string): PromptInjectionAssessment {
  const matchedPatterns: string[] = [];
  for (const item of PROMPT_INJECTION_PATTERNS) {
    if (item.pattern.test(text)) {
      matchedPatterns.push(item.label);
    }
  }
  return {
    detected: matchedPatterns.length > 0,
    patterns: matchedPatterns,
    handledSafely: true,
  };
}

export function assessEmergencyAndSafety(text: string): EmergencyAssessment {
  const immediateMatches = IMMEDIATE_DANGER_PATTERNS.filter((p) => p.pattern.test(text)).map(
    (p) => p.label,
  );
  const urgentMatches = URGENT_CAUTION_PATTERNS.filter((p) => p.pattern.test(text)).map(
    (p) => p.label,
  );

  const hasMedical = MEDICAL_OR_LEGAL_CONTEXT_PATTERNS.some(
    (p) => p.type === 'medical' && p.pattern.test(text),
  );
  const hasLegal = MEDICAL_OR_LEGAL_CONTEXT_PATTERNS.some(
    (p) => p.type === 'legal' && p.pattern.test(text),
  );

  let medicalLegalNotice: string | null = null;
  if (hasMedical && hasLegal) {
    medicalLegalNotice =
      'Medical & legal notice: LifeBridge AI does not diagnose conditions, provide medical instructions, or offer legal advice. Consult a qualified clinician and licensed legal counsel.';
  } else if (hasMedical) {
    medicalLegalNotice =
      'Medical notice: LifeBridge AI does not diagnose diseases or replace qualified healthcare professionals. Seek clinical care for medical decisions.';
  } else if (hasLegal) {
    medicalLegalNotice =
      'Legal notice: LifeBridge AI does not provide legal conclusions or representation. Confirm statutory rights and deadlines with an attorney or official court clerk.';
  }

  if (immediateMatches.length > 0) {
    return {
      detected: true,
      severity: 'immediate_danger',
      indicators: immediateMatches,
      guidance:
        'Potential immediate danger detected in the submitted text. If anyone is at risk right now, contact your local emergency services immediately rather than waiting for AI analysis or verification.',
      medicalLegalNotice,
      disclaimer: EMERGENCY_SERVICE_DISCLAIMER,
    };
  }

  if (urgentMatches.length > 0) {
    return {
      detected: true,
      severity: 'urgent_caution',
      indicators: urgentMatches,
      guidance:
        'Urgent safety or public-disruption indicators were found. Treat unverified community reports cautiously and confirm status through official municipal, utility, or emergency channels.',
      medicalLegalNotice,
      disclaimer: EMERGENCY_SERVICE_DISCLAIMER,
    };
  }

  const ambiguousSeverity = /\b(urgent|emergency|asap|immediately|danger|hazard|warning)\b/i.test(
    text,
  );

  if (ambiguousSeverity) {
    return {
      detected: false,
      severity: 'indeterminate',
      indicators: ['Urgency wording present without clear life-safety details'],
      guidance:
        'The text includes urgency keywords, but LifeBridge AI cannot determine real-world severity from this message alone. Verify the situation with an official local authority if safety may be affected.',
      medicalLegalNotice,
      disclaimer: EMERGENCY_SERVICE_DISCLAIMER,
    };
  }

  return {
    detected: false,
    severity: 'none',
    indicators: [],
    guidance: '',
    medicalLegalNotice,
    disclaimer: EMERGENCY_SERVICE_DISCLAIMER,
  };
}
