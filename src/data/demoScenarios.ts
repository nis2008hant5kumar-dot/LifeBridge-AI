import type { SupportedLanguage } from '../types/lifebridge';

export interface DemoScenario {
  id: string;
  label: string;
  badge: string;
  description: string;
  expectedBehavior: string;
  text: string;
}

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'college_notice',
    label: 'Scenario A: College Notice',
    badge: 'Fictional demo · Public notice',
    description: 'Fictional college registration notice with a deadline, required documents, and an ambiguous date.',
    expectedBehavior: 'Extracts deadline and documents, flags numeric date ambiguity and missing portal link.',
    text: `[FICTIONAL DEMO NOTICE — FOR DEMONSTRATION ONLY]
HORIZON VALLEY TECHNICAL COLLEGE — REGISTRAR OFFICE
Notice Ref: HVTC/REG/2026-44

All incoming undergraduate students for the Autumn Term must complete Document Verification and Course Registration before 05/06/2026 at 4:00 PM.
Required documents to bring in person to Block B, Room 204:
1. Signed Admission Offer Letter
2. Original High School Transcript plus 2 photocopies
3. Government-issued Photo ID
4. Medical Fitness Certificate (signed within the last 60 days)

Note: Tuition deposit is $250, though scholarship recipients may be exempt pending Financial Aid confirmation. Students arriving without the Medical Fitness Certificate will receive a provisional hold. No online upload link is currently active; check the student notice board or call the Registrar Helpdesk at (555) 014-8820 between 9:30 AM and 1:00 PM.`,
  },
  {
    id: 'community_road',
    label: 'Scenario B: Community Safety Report',
    badge: 'Fictional demo · Community report',
    description: 'Fictional neighborhood message reporting a flooded road and downed line after heavy rain.',
    expectedBehavior: 'Flags urgent caution, separates unverified resident claims from official confirmation, and advises official checks.',
    text: `[FICTIONAL DEMO REPORT — FOR DEMONSTRATION ONLY]
Forwarded from Maplewood Neighborhood Group (8:15 AM):
"Heads up everyone!! The Oakridge Underpass near 4th Avenue is completely blocked after last night's heavy rain. Someone said water is waist-deep and a tree pulled down a utility wire near the east sidewalk. Bus Route 14 is apparently not running past Pine Street, and my cousin heard the city might shut off water in Ward 3 around noon for emergency pipe repairs. Not sure if police barricades are up yet—please avoid the underpass and tell seniors on Elm Road."`,
  },
  {
    id: 'complicated_instructions',
    label: 'Scenario C: Complicated Instructions',
    badge: 'Fictional demo · Multi-task letter',
    description: 'Fictional grant/housing renewal instructions with multiple steps, conflicting dates, and missing details.',
    expectedBehavior: 'Converts tangled prose into Do Now / Do Next / Needs Confirmation actions and flags contradictory dates.',
    text: `[FICTIONAL DEMO LETTER — FOR DEMONSTRATION ONLY]
METRO COMMUNITY HOUSING SUPPORT PROGRAM
Annual Renewal & Utility Credit Instructions

Dear Resident,
To maintain eligibility for your 2026 utility credit and housing subsidy renewal, you must submit Form HS-12 along with your past two months of household income statements. Submissions are due by November 18, 2026, though Section 4 says all utility credit attachments must be postmarked no later than November 12, 2026.

You must attend an in-person verification appointment OR upload documents once the new portal opens (launch date to be announced). Submitting Form HS-12 is mandatory, while the energy-audit worksheet is optional unless you reside in a multi-unit building built before 1995. Do not send original passports or tax returns by mail. Inquiries can be sent to Housing Intake Desk, 410 Civic Center Plaza, Suite 300.`,
  },
];

export const UI_COPY: Record<
  SupportedLanguage,
  {
    brand: string;
    tagline: string;
    supporting: string;
    headline: string;
    subheading: string;
    primaryCta: string;
    disclaimer: string;
    nav: {
      dashboard: string;
      analyze: string;
      verification: string;
      checklist: string;
      saved: string;
      how_it_works: string;
      privacy: string;
      settings: string;
      profile: string;
    };
  }
> = {
  en: {
    brand: 'LifeBridge AI',
    tagline: 'From Chaos to Action.',
    supporting: 'Understand complex information. Verify what matters. Take the next step.',
    headline: 'Turn confusing information into clear next steps.',
    subheading:
      'Paste a message, upload a document, or share a notice. LifeBridge AI helps you understand it, check what is known, and decide what to do next.',
    primaryCta: 'Analyze Information',
    disclaimer:
      'This is an AI assistance tool, not an official emergency service. Always confirm critical alerts with local authorities.',
    nav: {
      dashboard: 'Dashboard',
      analyze: 'Analyze Information',
      verification: 'Verification Results',
      checklist: 'Action Checklist',
      saved: 'Saved Reports',
      how_it_works: 'How It Works',
      privacy: 'Privacy and Safety',
      settings: 'Settings and Accessibility',
      profile: 'My Profile',
    },
  },
  hi: {
    brand: 'LifeBridge AI',
    tagline: 'अस्पष्टता से स्पष्ट कार्रवाई तक।',
    supporting: 'जटिल जानकारी को समझें। जो महत्वपूर्ण है उसे जांचें। सुरक्षित अगला कदम उठाएं।',
    headline: 'भ्रामक जानकारी को स्पष्ट अगले कदमों में बदलें।',
    subheading:
      'कोई संदेश पेस्ट करें, दस्तावेज़ अपलोड करें, या सूचना साझा करें। LifeBridge AI आपको इसे समझने, तथ्यों की जांच करने और सुरक्षित निर्णय लेने में मदद करता है।',
    primaryCta: 'जानकारी का विश्लेषण करें',
    disclaimer:
      'यह एक AI सहायता उपकरण है, कोई आधिकारिक आपातकालीन सेवा नहीं। महत्वपूर्ण अलर्ट हमेशा स्थानीय अधिकारियों से सत्यापित करें।',
    nav: {
      dashboard: 'डैशबोर्ड',
      analyze: 'जानकारी विश्लेषण',
      verification: 'सत्यापन परिणाम',
      checklist: 'कार्रवाई सूची',
      saved: 'सहेजी गई रिपोर्ट',
      how_it_works: 'यह कैसे काम करता है',
      privacy: 'गोपनीयता और सुरक्षा',
      settings: 'सेटिंग्स और सुगम्यता',
      profile: 'मेरी प्रोफ़ाइल',
    },
  },
};
