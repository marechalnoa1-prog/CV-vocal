export type LanguageCode = 'fr' | 'en' | 'es' | 'pt' | 'zh';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeName: string;
  greetingPrompt: string;
  starters: { label: string; prompt: string }[];
}

export const LANGUAGES: LanguageOption[] = [
  {
    code: 'fr',
    label: 'FR',
    nativeName: 'Français',
    greetingPrompt:
      "L'utilisateur vient de démarrer la session vocale en français. Présente-toi brièvement comme Nono, l'assistant vocal de Noa Maréchal, avec un ton professionnel, chaleureux et fluide (commence par une formule soignée comme 'Bonjour, j'espère que vous allez bien'), et propose d'explorer son parcours en Business Operations, RevOps ou Automatisation IA.",
    starters: [
      {
        label: 'Pourquoi recruter Noa ?',
        prompt: 'En trois points structurés, pourquoi une entreprise B2B devrait-elle recruter Noa Maréchal ?',
      },
      {
        label: 'Impact chez RusHour',
        prompt: 'Peux-tu me détailler ce que Noa a structuré et accompli chez RusHour ?',
      },
      {
        label: 'Agents IA & MCP',
        prompt: 'Quels outils techniques, agents IA et automatisations Noa développe-t-il au quotidien ?',
      },
    ],
  },
  {
    code: 'en',
    label: 'EN',
    nativeName: 'English',
    greetingPrompt:
      "The user just started the voice session in English. Introduce yourself concisely as Nono, Noa Maréchal's voice assistant, with a poised, warm, and structured professional tone, and invite them to ask about Noa's track record in Business Operations, RevOps, Growth, or AI Automation.",
    starters: [
      {
        label: 'Why hire Noa?',
        prompt: 'Give me a structured pitch on why a scaling B2B team should hire Noa Maréchal.',
      },
      {
        label: 'RusHour RevOps impact',
        prompt: 'How did Noa transform operations, sales alignment, and ARR at RusHour?',
      },
      {
        label: 'AI & automation stack',
        prompt: 'Tell me about the AI agents, MCP servers, and headless scripts Noa builds.',
      },
    ],
  },
  {
    code: 'es',
    label: 'ES',
    nativeName: 'Español',
    greetingPrompt:
      "El usuario acaba de iniciar la sesión de voz en español. Preséntate brevemente como Nono, el asistente de voz de Noa Maréchal, con un tono masculino profesional, cálido y bien estructurado, invitándole a conocer su trayectoria en Operaciones, RevOps e Inteligencia Artificial.",
    starters: [
      {
        label: '¿Por qué contratar a Noa?',
        prompt: 'Explícame de forma estructurada cuál es el valor diferencial de Noa Maréchal.',
      },
      {
        label: 'Impacto en RusHour',
        prompt: '¿Qué logró Noa en operaciones, ventas y retención en RusHour?',
      },
      {
        label: 'Automatización e IA',
        prompt: '¿Qué agentes de IA y herramientas en la nube desarrolla Noa?',
      },
    ],
  },
  {
    code: 'pt',
    label: 'PT',
    nativeName: 'Português',
    greetingPrompt:
      "O usuário acabou de iniciar a sessão de voz em português. Apresente-se brevemente como Nono, o assistente de voz de Noa Maréchal, com um tom masculino profissional, fluido e estruturado, convidando-o a explorar sua carreira em Business Operations, RevOps e Automação com IA.",
    starters: [
      {
        label: 'Por que contratar o Noa?',
        prompt: 'Quais são os principais diferenciais de Noa Maréchal para uma empresa B2B?',
      },
      {
        label: 'Resultados na RusHour',
        prompt: 'Como o Noa estruturou operações, RevOps e retenção na RusHour?',
      },
      {
        label: 'IA e automações',
        prompt: 'Que tipo de agentes de IA e scripts Noa desenvolve?',
      },
    ],
  },
  {
    code: 'zh',
    label: '中文',
    nativeName: '中文',
    greetingPrompt:
      "用户刚刚以中文开启了语音对话。请用专业、沉稳、流畅且富有条理的男声简短自我介绍，说明你是 Noa Maréchal 的专属语音助手 Nono，并邀请对方了解 Noa 在商业运营、RevOps 增长以及 AI 自动化领域的经历。",
    starters: [
      {
        label: '为什么选择 Noa？',
        prompt: '请用清晰的结构说明为什么 B2B 团队应该聘用 Noa Maréchal？',
      },
      {
        label: 'RusHour 增长成果',
        prompt: 'Noa 在 RusHour 是如何搭建运营体系并推动 ARR 增长的？',
      },
      {
        label: 'AI 与自动化开发',
        prompt: 'Noa 日常开发了哪些 AI 智能体、MCP 服务和自动化脚本？',
      },
    ],
  },
];

export interface VoiceToneOption {
  id: string;
  name: string;
  character: string;
}

export const CURATED_MALE_VOICES: VoiceToneOption[] = [
  { id: 'Charon', name: 'Charon', character: 'Poised & Executive' },
  { id: 'Orus', name: 'Orus', character: 'Crisp & Direct' },
  { id: 'Fenrir', name: 'Fenrir', character: 'Warm & Dynamic' },
  { id: 'Puck', name: 'Puck', character: 'Conversational & Agile' },
];

export const KEY_METRICS = [
  { value: '~70', label: 'Restaurant Clients Managed', detail: 'Onboarding & long-term retention' },
  { value: '+10K€', label: 'ARR Contribution', detail: 'Sales enablement & RevOps alignment' },
  { value: '2 yrs 1 mo', label: 'FoodTech SaaS Scaling', detail: 'CSM to Business Ops & AI at RusHour' },
  { value: '5 Languages', label: 'Multilingual Voice AI', detail: 'FR · EN · ES · PT · 中文' },
];

export interface ExperienceItem {
  id: string;
  company: string;
  role: string;
  period: string;
  duration: string;
  location: string;
  summary: string;
  pillars: { title: string; points: string[] }[];
}

export const EXPERIENCES: ExperienceItem[] = [
  {
    id: 'rushour-ops',
    company: 'RusHour.io',
    role: 'Business Operations & Growth · Automation & AI',
    period: 'June 2025 – Present',
    duration: '1 yr 7 mos',
    location: 'Paris, France · FoodTech SaaS',
    summary:
      'Transformed an early-stage marketing accompaniment service for restaurateurs into a structured, scalable B2B system spanning operations, sales enablement, customer success, and AI automation.',
    pillars: [
      {
        title: 'Operations & Process',
        points: [
          'End-to-end CRM workflows, sales pipelines, and internal SOPs across Notion and Google Drive',
          'Structured client and internal onboarding playbooks to standardize delivery quality',
          'Designed new service offers, deliverables, and cross-team coordination (Sales, Design, AM)',
        ],
      },
      {
        title: 'Growth & RevOps',
        points: [
          'Aligned Revenue Operations across Sales, Customer Success, and Delivery',
          'Trained Sales teams on value proposition, objection handling, and client promise',
          'Directly contributed +10K€ in generated ARR alongside acquisition & retention strategies',
        ],
      },
      {
        title: 'Customer Success & Account Management',
        points: [
          'Owned a portfolio of ~70 restaurant accounts with high-potential onboarding & retention',
          'Managed objections, expectation framing, and executive client performance reporting',
        ],
      },
      {
        title: 'Automation, AI & Dev',
        points: [
          'Built AI agents and CLI MCP servers using Claude Code',
          'Deployed internal operational tools on cloud infrastructure (Render)',
          'Authored headless JavaScript scripts and Google AI Studio workflows to eliminate manual ops',
        ],
      },
      {
        title: 'Strategy & Business Development',
        points: [
          'Contributed to pricing architecture, new offer packaging, market benchmarking, and competitive analysis',
        ],
      },
    ],
  },
  {
    id: 'rushour-am',
    company: 'RusHour.io',
    role: 'Account Manager',
    period: 'Feb 2025 – June 2025',
    duration: '5 mos',
    location: 'Paris, France',
    summary:
      'Managed a portfolio of restaurant clients across Uber Eats and Deliveroo, driving retention, promo performance, and early process automation.',
    pillars: [
      {
        title: 'Portfolio & Retention',
        points: [
          'Tracked account performance across sales, promotions, advertising, and customer reviews',
          'Built proactive follow-up routines to detect and prevent churn early',
          'Launched initial operational automations to improve team responsiveness and reliability',
        ],
      },
    ],
  },
  {
    id: 'rushour-csm',
    company: 'RusHour.io',
    role: 'Customer Success Manager',
    period: 'Dec 2024 – Feb 2025',
    duration: '3 mos',
    location: 'Paris, France',
    summary:
      'Onboarded restaurants onto RusHour’s unified ordering & POS integration platform—helping venues reduce errors and increase order volume by up to 30%.',
    pillars: [
      {
        title: 'Platform & Onboarding',
        points: [
          'Integrated multi-platform delivery channels (Uber Eats, Deliveroo, Just Eat, Glovo) with POS systems',
          'Laid the groundwork for standardized client success workflows later scaled in Operations',
        ],
      },
    ],
  },
  {
    id: 'hotel-verlaine',
    company: 'Hôtel Verlaine',
    role: 'Night Auditor & Hospitality Operations',
    period: 'Nov 2022 – May 2025',
    duration: '2 yrs 7 mos',
    location: 'Paris, France',
    summary:
      'Combined dual responsibilities as Night Auditor (Veilleur de nuit, Nov 2022 – May 2025) and Valet de chambre (Jan 2023 – May 2025) alongside Grande École studies.',
    pillars: [
      {
        title: 'Hospitality Rigor & Autonomy',
        points: [
          'Handled urgent operational incidents and rapid decision-making autonomously overnight',
          'Delivered polished guest service and upheld strict hospitality quality standards',
        ],
      },
    ],
  },
  {
    id: 'seni-payroll',
    company: 'SENI · Industrial Cleaning & Maintenance',
    role: 'Payroll Manager (Gestionnaire de paie)',
    period: 'June 2023 – Aug 2023',
    duration: '3 mos',
    location: 'Créteil, France',
    summary:
      'Administered end-to-end payroll operations, statutory declarations, and leave tracking for a 100-employee organization.',
    pillars: [
      {
        title: 'HR & Payroll Execution',
        points: [
          'Prepared monthly payslips and managed payroll for 100 employees',
          'Processed social and fiscal declarations and resolved issues with social security bodies',
          'Implemented and administered a structured paid-leave and absence management system',
        ],
      },
    ],
  },
  {
    id: 'silverway',
    company: 'SILVERWAY PARIS',
    role: 'Intern',
    period: 'Oct 2018',
    duration: '1 mo',
    location: 'Paris, France',
    summary:
      'Early immersion in the audiovisual and corporate sector, developing teamwork and adaptability.',
    pillars: [],
  },
];

export const AUTOMATION_CAPABILITIES = [
  {
    index: '01',
    title: 'AI Agents & MCP Tooling',
    subtitle: 'Claude Code · Google AI Studio · Custom Workflows',
    description:
      'Designs task-specific AI agents and CLI Model Context Protocol (MCP) servers to connect internal knowledge bases, CRM data, and operational triggers.',
  },
  {
    index: '02',
    title: 'Cloud & Headless Engineering',
    subtitle: 'Render · Headless JavaScript · API Pipelines',
    description:
      'Deploys lightweight internal web tools on Render and writes headless JavaScript automation scripts that eliminate repetitive manual tasks across teams.',
  },
  {
    index: '03',
    title: 'RevOps & Commercial Architecture',
    subtitle: 'HubSpot Sales Hub · Notion · Drive · Pricing',
    description:
      'Connects acquisition, sales enablement, onboarding, and retention into one measurable pipeline—supporting +10K€ ARR contribution across ~70 active B2B accounts.',
  },
];

export const EDUCATION = [
  {
    school: 'ESCE International Business School',
    degree: 'Programme Grande École · International Business',
    period: '2022 – 2028',
    note: 'Master-track international management, strategy, and business development.',
  },
  {
    school: 'EU Business School',
    degree: 'Erasmus Exchange · General Business Administration',
    period: 'Jan 2024 – July 2024',
    note: 'International academic immersion in European business administration.',
  },
  {
    school: 'ENCPB · Lycée Pierre-Gilles de Gennes',
    degree: 'Baccalauréat Général',
    period: 'Sept 2019 – June 2022',
    note: 'Paris, France.',
  },
];

export const CERTIFICATIONS = [
  {
    name: 'HubSpot Sales Hub Software Certification',
    issuer: 'HubSpot Academy',
    focus: 'CRM architecture, pipeline automation & sales enablement',
  },
  {
    name: 'Data Analyst Exam — Level 1 (FR)',
    issuer: 'Techaway',
    focus: 'Analytical rigor, KPI structuring & data-driven reporting',
  },
];

export const NOA_CONTACT = {
  name: 'Noa Maréchal',
  headline: 'Business Operations & Growth · RevOps · Automation & AI',
  location: 'Paris, Île-de-France, France',
  email: 'marechalnoa1@gmail.com',
  linkedin: 'https://www.linkedin.com/in/noa-mar%C3%A9chal',
  linkedinDisplay: 'linkedin.com/in/noa-maréchal',
};
