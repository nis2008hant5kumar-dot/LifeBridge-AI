import type {
  SavedReportEntry,
  SupportedLanguage,
  TextScale,
  VerifiedAnalysisReport,
} from '../types/lifebridge';

const IMMEDIATE_DANGER_CLIENT_REGEX =
  /\b(house fire|building fire|on fire|gas leak|carbon monoxide|not breathing|unconscious|chest pain|heart attack|stroke symptoms|severe bleeding|active shooter|gunfire|trapped in flood|rising floodwater|building collapse|electrocution|suicidal|kill myself)\b/i;

export function detectImmediateDangerClientSide(text: string): boolean {
  if (!text || text.trim().length < 5) return false;
  return IMMEDIATE_DANGER_CLIENT_REGEX.test(text);
}

export function formatReportAsMarkdown(report: VerifiedAnalysisReport): string {
  const { analysis, verificationSummary, emergencyAssessment } = report;
  const lines: string[] = [
    `# ${analysis.reportTitle}`,
    '',
    `- **Category:** ${analysis.category}`,
    `- **Overall Confidence:** ${analysis.overallConfidence}`,
    `- **Analyzed At:** ${report.analyzedAt}`,
    `- **Request ID:** ${report.requestId}`,
    '',
    `> **Safety Notice:** ${emergencyAssessment.disclaimer}`,
    '',
    `## Plain-Language Summary`,
    analysis.summary,
    '',
    `## Verification Overview`,
    verificationSummary.summaryNote,
    `- Verified: ${verificationSummary.verifiedCount}`,
    `- Partially Verified (source match only): ${verificationSummary.partiallyVerifiedCount}`,
    `- Unverified: ${verificationSummary.unverifiedCount}`,
    `- Contradicted: ${verificationSummary.contradictedCount}`,
    '',
    `## Action Checklist`,
    ...analysis.actionItems.map((item) => {
      const box = item.status === 'completed' ? '[x]' : '[ ]';
      const deadline = item.deadline ? ` (Deadline: ${item.deadline})` : '';
      return `- ${box} **${item.title}** [${item.priority.toUpperCase()} · ${item.verificationStatus}]${deadline}\n  - ${item.description}\n  - *Why:* ${item.reason}`;
    }),
    '',
    `## Missing Information & Uncertainties`,
    ...(analysis.missingInformation.length > 0
      ? analysis.missingInformation.map((m) => `- ${m}`)
      : ['- None flagged']),
  ];

  return lines.join('\n');
}

export function formatChecklistForCopy(report: VerifiedAnalysisReport): string {
  return report.analysis.actionItems
    .map((item, idx) => {
      const state = item.status === 'completed' ? '[Done]' : '[Todo]';
      const deadline = item.deadline ? ` | Deadline: ${item.deadline}` : '';
      return `${idx + 1}. ${state} ${item.title} (${item.priority}, ${item.verificationStatus}${deadline})\n   ${item.description}`;
    })
    .join('\n\n');
}

const THEME_KEY = 'lifebridge_theme';
const LANGUAGE_KEY = 'lifebridge_language';
const TEXT_SCALE_KEY = 'lifebridge_text_scale';
const HIGH_CONTRAST_KEY = 'lifebridge_high_contrast';
const OPT_IN_SAVE_KEY = 'lifebridge_save_opt_in';
const SAVED_REPORTS_KEY = 'lifebridge_saved_reports';

export function loadLanguagePreference(): SupportedLanguage {
  try {
    const val = localStorage.getItem(LANGUAGE_KEY);
    return val === 'hi' ? 'hi' : 'en';
  } catch {
    return 'en';
  }
}

export function saveLanguagePreference(language: SupportedLanguage): void {
  try {
    localStorage.setItem(LANGUAGE_KEY, language);
  } catch {
    // ignore storage errors
  }
}

export function loadThemePreference(): 'light' | 'dark' {
  try {
    const val = localStorage.getItem(THEME_KEY);
    return val === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveThemePreference(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore storage errors
  }
}

export function loadTextScale(): TextScale {
  try {
    const val = localStorage.getItem(TEXT_SCALE_KEY);
    if (val === 'large' || val === 'xlarge') return val;
    return 'standard';
  } catch {
    return 'standard';
  }
}

export function saveTextScale(scale: TextScale): void {
  try {
    localStorage.setItem(TEXT_SCALE_KEY, scale);
  } catch {
    // ignore
  }
}

export function loadHighContrast(): boolean {
  try {
    return localStorage.getItem(HIGH_CONTRAST_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveHighContrast(enabled: boolean): void {
  try {
    localStorage.setItem(HIGH_CONTRAST_KEY, String(enabled));
  } catch {
    // ignore
  }
}

export function loadSaveOptIn(): boolean {
  try {
    return localStorage.getItem(OPT_IN_SAVE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveOptInPreference(enabled: boolean): void {
  try {
    localStorage.setItem(OPT_IN_SAVE_KEY, String(enabled));
  } catch {
    // ignore
  }
}

function getSavedReportsStorageKey(uid?: string): string {
  return uid ? `${SAVED_REPORTS_KEY}_${uid}` : SAVED_REPORTS_KEY;
}

export function loadSavedReports(uid?: string): SavedReportEntry[] {
  try {
    if (!loadSaveOptIn()) return [];
    const raw = localStorage.getItem(getSavedReportsStorageKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistSavedReports(entries: SavedReportEntry[], uid?: string): void {
  try {
    localStorage.setItem(getSavedReportsStorageKey(uid), JSON.stringify(entries));
  } catch {
    // ignore
  }
}

export function clearAllSavedReports(uid?: string): void {
  try {
    if (uid) {
      localStorage.removeItem(getSavedReportsStorageKey(uid));
    }
    localStorage.removeItem(SAVED_REPORTS_KEY);
  } catch {
    // ignore
  }
}
