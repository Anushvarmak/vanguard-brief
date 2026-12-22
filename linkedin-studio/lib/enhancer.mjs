const TOPIC_HASHTAGS = {
  'Zero Trust': ['#ZeroTrust', '#Cybersecurity', '#DefenceTech', '#IdentitySecurity', '#NationalSecurity'],
  Cybersecurity: ['#Cybersecurity', '#CyberResilience', '#InfoSec', '#DefenceTech', '#CriticalInfrastructure'],
  'Sovereign Cloud': ['#SovereignCloud', '#DefenceIT', '#CloudArchitecture', '#DigitalSovereignty', '#GovTech'],
  C4ISR: ['#C4ISR', '#DefenceTech', '#Interoperability', '#MissionSystems', '#BattleManagement'],
  'Defence AI': ['#DefenceAI', '#ResponsibleAI', '#AutonomousSystems', '#GovTech', '#Innovation'],
  DevSecOps: ['#DevSecOps', '#SoftwareDefinedDefence', '#PlatformEngineering', '#Cybersecurity', '#DefenceIT'],
  'Dual-Use Tech': ['#DualUse', '#DefenceInnovation', '#DeepTech', '#GovTech', '#StrategicTech'],
  'Procurement & Policy': ['#DefenceProcurement', '#Policy', '#DigitalTransformation', '#GovTech', '#Leadership'],
  'IT & Defence': ['#DefenceTech', '#Cybersecurity', '#DigitalTransformation', '#NationalSecurity', '#GovTech'],
};

const TONE_CLOSERS = {
  'Executive Brief': [
    'How is your organisation prioritising resilience without slowing down delivery?',
    'Where do you see the biggest gap between policy intent and operational reality?',
    'What’s the one architectural shift paying off most for your team this year?',
  ],
  'Technical Deep-Dive': [
    'What trade-offs have you run into implementing this in constrained or regulated environments?',
    'Interested to hear how other architects are handling this at the tactical edge.',
    'What guardrails have worked best for your engineering teams in practice?',
  ],
  'Thought Leadership': [
    'Agree or disagree—is defence IT ready to treat speed as a security feature?',
    'Which legacy assumption do you think the sector needs to retire first?',
    'What will separate modern mission-ready teams from legacy programmes over the next three years?',
  ],
  'Tactical Lesson': [
    'What’s a lesson from the field or an audit that completely changed how you design systems?',
    'If you were starting this programme over from day one, what would you simplify?',
    'Have you seen a similar pattern inside your teams?',
  ],
  'Policy & Strategy': [
    'How should industry and government align better to move from pilot to production?',
    'What policy lever would unlock the most progress on dual-use adoption right now?',
    'Where should sovereign capability stop and coalition interoperability begin?',
  ],
  'Career / Milestone': [
    'Grateful to the teams and mentors who push the standard higher every day. What’s a milestone you’re proud of this quarter?',
    'Always learning from practitioners across IT and defence—what book, framework, or habit sharpened your thinking lately?',
  ],
};

const OPSEC_RULES = [
  {
    id: 'classification-marking',
    severity: 'high',
    label: 'Classification / Restricted Marking',
    pattern: /\b(TOP\s*SECRET|SECRET\/\/|NOFORN|CLASSIFIED|FOUO|CUI|RESTRICTED|OFFICIAL[\s-]SENSITIVE|CONFIDENTIAL[\s-]DEFENCE)\b/i,
    advice: 'Remove any classification or handling markings before posting publicly.',
  },
  {
    id: 'private-ip',
    severity: 'high',
    label: 'Internal IP Address',
    pattern: /\b(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3})\b/,
    advice: 'Replace internal/RFC1918 IP addresses with generic placeholders.',
  },
  {
    id: 'credentials',
    severity: 'high',
    label: 'Potential Credential / Secret',
    pattern: /\b(api[_-]?key|secret[_-]?key|password|bearer\s+[A-Za-z0-9\-._~+/]+=*|AKIA[0-9A-Z]{16})\b/i,
    advice: 'Never include API keys, passwords, or token prefixes in a post.',
  },
  {
    id: 'contract-or-tender',
    severity: 'medium',
    label: 'Specific Tender / Contract Identifier',
    pattern: /\b(RFP|RFQ|RFI|TENDER|CONTRACT)\s*(?:NO\.?|#|ID)?\s*[:\-]?\s*[A-Z0-9\-\/]{4,}/i,
    advice: 'Verify this tender or contract number is publicly cleared for disclosure.',
  },
  {
    id: 'vulnerability-detail',
    severity: 'medium',
    label: 'Specific CVE / Exploit Reference',
    pattern: /\b(CVE-\d{4}-\d{4,7}|zero[\s-]?day\s+exploit|unpatched\s+(?:firewall|router|server|system))\b/i,
    advice: 'Ensure any CVE mentioned is publicly patched and avoid describing exploitable internals.',
  },
  {
    id: 'operational-timing',
    severity: 'medium',
    label: 'Operational Schedule / Unit Movement',
    pattern: /\b(deploying\s+(?:to|at)\s+\w+|troop\s+movement|next\s+week['’]?s\s+exercise|live\s+exercise\s+at)\b/i,
    advice: 'Avoid sharing future exercise dates, exact locations, or unit movement details.',
  },
  {
    id: 'email-or-phone',
    severity: 'low',
    label: 'Direct Contact Info',
    pattern: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i,
    advice: 'Consider keeping direct emails out of public posts to reduce phishing/spam exposure.',
  },
];

const WEAK_PHRASES = [
  [/\bvery important\b/gi, 'mission-critical'],
  [/\bin today['’]?s world\b/gi, 'in contested environments'],
  [/\ba lot of\b/gi, 'many'],
  [/\bneed to\b/gi, 'must'],
  [/\bmake sure\b/gi, 'ensure'],
  [/\bthink outside the box\b/gi, 'rethink legacy assumptions'],
  [/\bsynergy\b/gi, 'interoperability'],
  [/\bgame[\s-]?changer\b/gi, 'force multiplier'],
  [/\bparadigm shift\b/gi, 'structural shift'],
];

const DOMAIN_KEYWORDS = [
  'zero trust', 'cyber', 'resilience', 'sovereign', 'c4isr', 'interoperability',
  'ddil', 'devsecops', 'ai', 'autonomous', 'defence', 'defense', 'mission',
  'cloud', 'procurement', 'dual-use', 'architecture', 'security', 'enclave',
  'accreditation', 'compliance', 'edge', 'resilient', 'threat', 'identity',
  'supply chain', 'ot', 'it/ot', 'siem', 'soc', 'nato', 'coalition', 'ato',
];

function cleanSentences(text) {
  let cleaned = String(text || '').trim();
  for (const [regex, replacement] of WEAK_PHRASES) {
    cleaned = cleaned.replace(regex, replacement);
  }
  cleaned = cleaned.replace(/\s+/g, ' ').trim();
  const parts = cleaned.match(/[^.!?]+[.!?]*/g) || [cleaned];
  return parts.map((s) => s.trim()).filter(Boolean);
}

function buildHooks(topic, coreLine, tone) {
  const shortCore = coreLine.replace(/[.!?]+$/, '');
  const t = topic || 'IT & Defence';
  return [
    {
      label: 'Contrarian Opener',
      text: `Most organisations still treat ${t} as a compliance checklist.\nIn reality, it’s an operational readiness advantage.`,
    },
    {
      label: 'Direct Thesis',
      text: `${shortCore}.\n\nThat single shift changes how modern ${t.toLowerCase()} programmes deliver.`,
    },
    {
      label: 'Executive Signal',
      text: `Three realities shaping ${t} right now—and why legacy playbooks are falling behind:`,
    },
    {
      label: `${tone} Angle`,
      text: `If your ${t.toLowerCase()} strategy only works on a slide deck, it won’t survive contact with production.`,
    },
  ];
}

export function runOpsecCheck(text) {
  const content = String(text || '');
  const findings = [];
  for (const rule of OPSEC_RULES) {
    const match = content.match(rule.pattern);
    if (match) {
      findings.push({
        id: rule.id,
        severity: rule.severity,
        label: rule.label,
        snippet: match[0],
        advice: rule.advice,
      });
    }
  }
  const hasHigh = findings.some((f) => f.severity === 'high');
  const hasMedium = findings.some((f) => f.severity === 'medium');
  return {
    status: hasHigh ? 'risk' : hasMedium ? 'caution' : 'clear',
    findings,
  };
}

export function scorePost(text) {
  const content = String(text || '').trim();
  if (!content) {
    return {
      total: 0,
      breakdown: { hook: 0, readability: 0, domain: 0, cta: 0, opsec: 100 },
      tips: ['Start typing a draft or pick a template to see live scoring.'],
      wordCount: 0,
      charCount: 0,
      readingTimeSec: 0,
    };
  }

  const lines = content.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const firstLine = lines[0] || '';
  const words = content.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const charCount = content.length;
  const lower = content.toLowerCase();

  // Hook strength (0-100)
  let hook = 45;
  if (firstLine.length >= 25 && firstLine.length <= 155) hook += 25;
  if (/[?:—–]/.test(firstLine)) hook += 15;
  if (!/^(hi|hello|today i want to|i am excited to share)/i.test(firstLine)) hook += 15;
  hook = Math.min(100, hook);

  // Readability & mobile formatting (0-100)
  const paragraphs = content.split(/\n\s*\n/).filter((p) => p.trim());
  const avgParaLen = paragraphs.length ? charCount / paragraphs.length : charCount;
  let readability = 50;
  if (paragraphs.length >= 3) readability += 20;
  if (avgParaLen <= 220) readability += 15;
  if (/^[→•\-*✓1-9][.)\s]/m.test(content)) readability += 15;
  if (charCount > 2400) readability -= 15;
  readability = Math.max(0, Math.min(100, readability));

  // Domain authority (0-100)
  let hits = 0;
  for (const kw of DOMAIN_KEYWORDS) {
    if (lower.includes(kw)) hits += 1;
  }
  const domain = Math.min(100, 35 + hits * 13);

  // Engagement CTA & hashtags (0-100)
  let cta = 40;
  if (/\?/.test(content.slice(-260))) cta += 35;
  const hashCount = (content.match(/#[A-Za-z][A-Za-z0-9_]+/g) || []).length;
  if (hashCount >= 3 && hashCount <= 6) cta += 25;
  else if (hashCount > 0) cta += 10;
  cta = Math.min(100, cta);

  // OPSEC score (0-100)
  const opsecCheck = runOpsecCheck(content);
  let opsec = 100;
  for (const f of opsecCheck.findings) {
    if (f.severity === 'high') opsec -= 45;
    else if (f.severity === 'medium') opsec -= 20;
    else opsec -= 10;
  }
  opsec = Math.max(0, opsec);

  const total = Math.round(hook * 0.25 + readability * 0.2 + domain * 0.2 + cta * 0.15 + opsec * 0.2);

  const tips = [];
  if (firstLine.length > 155) tips.push('Shorten the opening line so it punches before the "...see more" fold.');
  if (/^(hi|hello|today i want to|i am excited to share)/i.test(firstLine)) {
    tips.push('Replace generic greetings with a sharper thesis or tension statement.');
  }
  if (paragraphs.length < 3) tips.push('Break dense text into short 1–2 line paragraphs for mobile readers.');
  if (!/^[→•\-*]/m.test(content)) tips.push('Add 2–4 scannable arrow or bullet takeaways.');
  if (!/\?/.test(content.slice(-260))) tips.push('Close with an open question to invite thoughtful comments.');
  if (hashCount < 3) tips.push('Include 3–5 targeted IT & Defence hashtags.');
  if (opsecCheck.findings.length > 0) tips.push('Resolve OPSEC/compliance flags before publishing.');
  if (tips.length === 0) tips.push('Strong executive clarity, formatting, and OPSEC posture—ready to publish.');

  return {
    total,
    breakdown: { hook, readability, domain, cta, opsec },
    tips,
    wordCount,
    charCount,
    readingTimeSec: Math.max(10, Math.round(wordCount / 3.4)),
    opsec: opsecCheck,
  };
}

function buildCarouselSlides(topic, coreLine, keyPoints, closer) {
  const cleanCore = coreLine.replace(/[.!?]+$/, '');
  const slides = [
    { slide: 1, title: 'Cover', body: `${topic}: ${cleanCore}` },
    { slide: 2, title: 'The Reality', body: `Why legacy approaches in ${topic.toLowerCase()} struggle under modern IT & defence constraints.` },
  ];
  keyPoints.slice(0, 4).forEach((pt, i) => {
    slides.push({
      slide: i + 3,
      title: `Insight ${i + 1}`,
      body: pt.replace(/^[→•\-*]\s*/, ''),
    });
  });
  slides.push({
    slide: slides.length + 1,
    title: 'Takeaway & Discussion',
    body: closer,
  });
  return slides;
}

function extractBlogPoints(raw, topic) {
  const paragraphs = String(raw || '')
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter((p) => p.length > 25);

  const sentences = cleanSentences(raw).filter((s) => s.length > 28 && s.length < 220);
  const candidates = [];

  for (const s of sentences) {
    const lower = s.toLowerCase();
    const isSignal =
      DOMAIN_KEYWORDS.some((kw) => lower.includes(kw)) ||
      /\b(must|should|shift|key|lesson|risk|resilience|architecture|policy|trust|security|speed|data|cost)\b/i.test(s);
    if (isSignal && !candidates.includes(s)) {
      candidates.push(s);
    }
    if (candidates.length >= 4) break;
  }

  if (candidates.length < 3) {
    for (const s of sentences) {
      if (!candidates.includes(s)) candidates.push(s);
      if (candidates.length >= 3) break;
    }
  }

  if (candidates.length === 0) {
    return [
      `Build ${topic} foundations for degraded, contested, and regulated environments from day one.`,
      `Automate verification and security controls so compliance accelerates delivery instead of stalling it.`,
      `Align technical architecture with mission outcomes—not legacy procurement silos.`,
    ];
  }

  return candidates.slice(0, 4).map((line) => (line.endsWith('.') ? line : `${line}.`));
}

function localEnhance({ draft, topic, tone, options = {}, voiceProfile = {} }) {
  const raw = String(draft || '').trim();
  const mode = options.mode === 'blog' || raw.length > 380 ? 'blog' : 'draft';
  const blogUrl = String(options.blogUrl || '').trim();
  const linkPlacement = options.linkPlacement || 'comment';
  const sentences = cleanSentences(raw);
  const chosenTopic = topic || 'IT & Defence';
  const chosenTone = tone || 'Executive Brief';
  const includeBullets = options.includeBullets !== false;
  const includeCta = options.includeCta !== false;
  const includeHashtags = options.includeHashtags !== false;

  const coreLine = sentences[0] || `Modernising ${chosenTopic} requires pairing resilience with speed`;
  const supporting = sentences.slice(1);
  const hooks = buildHooks(chosenTopic, coreLine, chosenTone);
  const extractedPoints =
    mode === 'blog'
      ? extractBlogPoints(raw, chosenTopic)
      : [
          `Build ${chosenTopic} foundations for degraded, contested, and regulated environments from day one.`,
          `Automate verification and security controls so compliance accelerates delivery instead of stalling it.`,
          `Align technical architecture with mission outcomes—not legacy procurement silos.`,
        ];

  const opening =
    mode === 'blog'
      ? `I just published a deeper piece on ${chosenTopic}—here are the key insights that matter most right now:`
      : chosenTone === 'Technical Deep-Dive'
        ? `In ${chosenTopic}, the hard problem rarely lives on the architecture diagram—it shows up in production constraints.`
        : chosenTone === 'Thought Leadership'
          ? `Unpopular truth in ${chosenTopic}: buying more tooling won’t fix an outdated operating model.`
          : chosenTone === 'Tactical Lesson'
            ? `One lesson we keep relearning in ${chosenTopic}: complexity is usually the enemy of resilience.`
            : chosenTone === 'Policy & Strategy'
              ? `Bridging policy intent and real-world delivery in ${chosenTopic} comes down to execution discipline.`
              : `${coreLine.endsWith('.') ? coreLine : `${coreLine}.`}`;

  const sections = [opening];

  if (mode === 'blog') {
    sections.push(coreLine.endsWith('.') ? coreLine : `${coreLine}.`);
  } else if (supporting.length > 0 && chosenTone !== 'Executive Brief') {
    sections.push(supporting.slice(0, 2).join(' '));
  } else if (supporting.length > 0) {
    sections.push(supporting.join(' '));
  } else {
    sections.push(
      `Across IT and defence programmes, teams are shifting from static compliance to measurable operational readiness.`
    );
  }

  if (includeBullets) {
    const bulletHeader =
      mode === 'blog'
        ? 'Core takeaways from the article:'
        : chosenTone === 'Technical Deep-Dive'
          ? 'Key engineering priorities:'
          : chosenTone === 'Policy & Strategy'
            ? 'Where leaders should focus:'
            : 'Three principles that stand out:';

    const bullets = extractedPoints.map((pt) => `→ ${pt}`);
    sections.push(`${bulletHeader}\n${bullets.join('\n')}`);
  }

  if (options.includeSummary !== false) {
    sections.push(
      `The bottom line: technology only becomes a force multiplier when doctrine, architecture, and people move together.`
    );
  }

  const closers = TONE_CLOSERS[chosenTone] || TONE_CLOSERS['Executive Brief'];
  const closer = closers[raw.length % closers.length];

  if (includeCta) {
    sections.push(closer);
  }

  if (blogUrl && linkPlacement === 'post') {
    sections.push(`Read the full analysis: ${blogUrl}`);
  } else if (blogUrl && linkPlacement === 'comment') {
    sections.push(`(I’ve dropped the link to the full blog post in the first comment below.)`);
  }

  if (voiceProfile.signature && options.includeSignature) {
    sections.push(voiceProfile.signature.trim());
  }

  if (includeHashtags) {
    const tags = (TOPIC_HASHTAGS[chosenTopic] || TOPIC_HASHTAGS['IT & Defence']).slice(0, 5);
    sections.push(tags.join(' '));
  }

  const enhancedText = sections.join('\n\n');
  const analysis = scorePost(enhancedText);
  const carouselSlides = buildCarouselSlides(chosenTopic, coreLine, extractedPoints, closer);

  return {
    engine: 'local',
    mode,
    enhancedText,
    hooks,
    carouselSlides,
    firstComment: blogUrl ? `Full blog post on ${chosenTopic}:\n${blogUrl}` : null,
    analysis,
    changes: [
      mode === 'blog'
        ? `Distilled long-form blog text into a native LinkedIn insight post + ${carouselSlides.length}-slide carousel outline.`
        : 'Tightened phrasing and replaced weak filler words with crisp IT & Defence terminology.',
      `Structured spacing for LinkedIn mobile reading using the "${chosenTone}" style.`,
      includeBullets ? 'Added scannable arrow-point takeaways.' : 'Kept narrative paragraph flow.',
      blogUrl
        ? linkPlacement === 'comment'
          ? 'Kept external link out of the post body (ready to paste as your first comment for better reach).'
          : 'Included your blog link cleanly at the bottom of the post.'
        : 'No external link attached.',
      includeHashtags ? `Appended targeted ${chosenTopic} hashtags.` : 'Skipped hashtags.',
      analysis.opsec.status === 'clear'
        ? 'OPSEC check passed with no sensitive markers detected.'
        : `OPSEC check flagged ${analysis.opsec.findings.length} item(s) to review.`,
    ],
  };
}

async function geminiEnhance({ config, draft, topic, tone, options = {}, voiceProfile = {} }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.geminiModel)}:generateContent?key=${encodeURIComponent(config.geminiApiKey)}`;

  const systemInstruction = [
    'You are an executive LinkedIn editor specialising in IT, Cybersecurity, GovTech, and Defence.',
    'Rewrite the user draft into a crisp, credible, non-hype LinkedIn post that respects OPSEC (never invent classified claims, contract numbers, or sensitive operational details).',
    'Use short mobile-friendly paragraphs, a scroll-stopping opening line, clear scannable takeaways, an engaging closing question (if requested), and 3-5 relevant hashtags (if requested).',
    'Return ONLY valid JSON with keys: "enhancedText" (string), "hooks" (array of 4 objects with "label" and "text"), and "changes" (array of 3-5 short bullet strings).',
  ].join(' ');

  const userPrompt = JSON.stringify({
    draft,
    topic,
    tone,
    options,
    voiceProfile: {
      role: voiceProfile.role || 'IT & Defence Leader',
      audience: voiceProfile.audience || 'CISOs, Defence Tech Architects, Programme Directors',
    },
  });

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: systemInstruction }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: 0.7,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Gemini API HTTP ${res.status}`);
  }

  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const parsed = JSON.parse(rawText);
  if (!parsed.enhancedText) {
    throw new Error('Gemini returned empty enhancedText');
  }

  return {
    engine: 'gemini',
    enhancedText: String(parsed.enhancedText).trim(),
    hooks: Array.isArray(parsed.hooks) ? parsed.hooks.slice(0, 4) : [],
    changes: Array.isArray(parsed.changes) ? parsed.changes.slice(0, 5) : [],
    analysis: scorePost(parsed.enhancedText),
  };
}

export async function enhancePost({ config, draft, topic, tone, options, voiceProfile }) {
  if (config.geminiApiKey) {
    try {
      return await geminiEnhance({ config, draft, topic, tone, options, voiceProfile });
    } catch (err) {
      const fallback = localEnhance({ draft, topic, tone, options, voiceProfile });
      fallback.notice = `Live AI unavailable (${err.message}). Used built-in IT & Defence enhancer.`;
      return fallback;
    }
  }
  return localEnhance({ draft, topic, tone, options, voiceProfile });
}

export const STARTER_TEMPLATES = [
  {
    id: 'zero-trust-ddil',
    title: 'Zero Trust at the Tactical Edge',
    topic: 'Zero Trust',
    tone: 'Executive Brief',
    prompt:
      'Many defence networks still rely on perimeter security, which breaks down in contested environments. Teams need continuous identity verification and resilient workloads that still operate when connectivity is intermittent.',
  },
  {
    id: 'sovereign-cloud',
    title: 'Sovereign Cloud vs. Delivery Speed',
    topic: 'Sovereign Cloud',
    tone: 'Policy & Strategy',
    prompt:
      'Governments want full data sovereignty and cloud agility at the same time. The key is separating truly sensitive mission workloads from standard enterprise IT so teams can innovate safely without slowing down.',
  },
  {
    id: 'devsecops-ato',
    title: 'Continuous ATO & DevSecOps',
    topic: 'DevSecOps',
    tone: 'Technical Deep-Dive',
    prompt:
      'Traditional accreditation takes months and slows critical software updates. By automating security testing, SBOM generation, and compliance evidence inside CI/CD pipelines, defence teams can ship faster with stronger assurance.',
  },
  {
    id: 'defence-ai-governance',
    title: 'Responsible AI in Mission Systems',
    topic: 'Defence AI',
    tone: 'Thought Leadership',
    prompt:
      'AI adoption in defence is not just a model accuracy problem. Without explainability, human-on-the-loop accountability, and rigorous data lineage, commanders will never trust the output in high-stakes scenarios.',
  },
  {
    id: 'cyber-supply-chain',
    title: 'Software Supply Chain Resilience',
    topic: 'Cybersecurity',
    tone: 'Tactical Lesson',
    prompt:
      'The weakest link in modern IT and defence programmes is often a third-party dependency buried deep in the build. Mapping SBOMs, enforcing signed artifacts, and rehearsing vendor outage scenarios are now essential baseline controls.',
  },
  {
    id: 'dual-use-scaling',
    title: 'Moving Dual-Use Tech from Pilot to Scale',
    topic: 'Dual-Use Tech',
    tone: 'Policy & Strategy',
    prompt:
      'Startups build impressive dual-use tech, yet too many get stuck in endless pilots. Clearer problem statements, faster contracting pathways, and early operational feedback help bridge the valley of death.',
  },
];
