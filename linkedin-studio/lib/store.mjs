import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_STORE = {
  linkedin: {
    connected: false,
    accessToken: null,
    expiresAt: null,
    scope: null,
    profile: null,
    connectedAt: null,
  },
  voiceProfile: {
    role: 'IT & Defence Leader',
    audience: 'CISOs, Defence Tech Architects, Programme Directors, Policy Leaders',
    tone: 'Executive Brief',
    signature: '',
  },
  drafts: [
    {
      id: 'sample-zero-trust',
      title: 'Zero Trust in Contested Environments',
      topic: 'Zero Trust',
      tone: 'Executive Brief',
      status: 'draft',
      originalText:
        'Zero trust is very important for defence IT systems today because perimeter firewalls are not enough anymore. Agencies need to verify every user and device continuously even when networks are degraded.',
      enhancedText:
        'The perimeter didn’t just dissolve—in defence IT, it became a target.\n\nMost legacy architectures still assume that once a user or device is inside the network boundary, it can be trusted. In contested or coalition environments, that assumption is a single point of failure.\n\nThree shifts that make Zero Trust work operationally:\n→ Treat identity and device posture as continuous signals, not a one-time gate.\n→ Design for DDIL (Denied, Degraded, Intermittent, Limited) links—verification must survive disconnected ops.\n→ Segment mission workloads so compromise in one enclave never cascades to C4ISR.\n\nZero Trust isn’t a product you procure. It’s an operational discipline you rehearse.\n\nHow is your team balancing strict identity verification with mission speed?\n\n#ZeroTrust #DefenceTech #Cybersecurity #C4ISR #NationalSecurity',
      score: 92,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      publishedAt: null,
      linkedinPostUrn: null,
    },
  ],
  history: [],
};

export function createStore(rootDir) {
  const dataDir = path.join(rootDir, 'data');
  const storePath = path.join(dataDir, 'store.json');

  function ensureStore() {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    if (!fs.existsSync(storePath)) {
      fs.writeFileSync(storePath, JSON.stringify(DEFAULT_STORE, null, 2), 'utf8');
    }
  }

  function read() {
    ensureStore();
    try {
      const raw = fs.readFileSync(storePath, 'utf8');
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_STORE,
        ...parsed,
        linkedin: { ...DEFAULT_STORE.linkedin, ...(parsed.linkedin || {}) },
        voiceProfile: { ...DEFAULT_STORE.voiceProfile, ...(parsed.voiceProfile || {}) },
        drafts: Array.isArray(parsed.drafts) ? parsed.drafts : [],
        history: Array.isArray(parsed.history) ? parsed.history : [],
      };
    } catch {
      return structuredClone(DEFAULT_STORE);
    }
  }

  function write(data) {
    ensureStore();
    const tmpPath = `${storePath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmpPath, storePath);
  }

  return {
    getPublicState() {
      const state = read();
      const isExpired =
        Boolean(state.linkedin.expiresAt) && Date.now() >= state.linkedin.expiresAt;
      return {
        linkedin: {
          connected: Boolean(state.linkedin.connected && state.linkedin.accessToken && !isExpired),
          expired: Boolean(state.linkedin.connected && isExpired),
          expiresAt: state.linkedin.expiresAt,
          scope: state.linkedin.scope,
          profile: state.linkedin.profile,
          connectedAt: state.linkedin.connectedAt,
        },
        voiceProfile: state.voiceProfile,
        drafts: state.drafts,
        history: state.history,
      };
    },

    getLinkedinSession() {
      return read().linkedin;
    },

    setLinkedinSession(session) {
      const state = read();
      state.linkedin = { ...DEFAULT_STORE.linkedin, ...session };
      write(state);
      return state.linkedin;
    },

    clearLinkedinSession() {
      const state = read();
      state.linkedin = { ...DEFAULT_STORE.linkedin };
      write(state);
    },

    updateVoiceProfile(patch) {
      const state = read();
      state.voiceProfile = {
        ...state.voiceProfile,
        role: String(patch.role ?? state.voiceProfile.role).slice(0, 120),
        audience: String(patch.audience ?? state.voiceProfile.audience).slice(0, 200),
        tone: String(patch.tone ?? state.voiceProfile.tone).slice(0, 60),
        signature: String(patch.signature ?? state.voiceProfile.signature).slice(0, 240),
      };
      write(state);
      return state.voiceProfile;
    },

    saveDraft(payload) {
      const state = read();
      const now = new Date().toISOString();
      if (payload.id) {
        const idx = state.drafts.findIndex((d) => d.id === payload.id);
        if (idx !== -1) {
          state.drafts[idx] = {
            ...state.drafts[idx],
            ...payload,
            updatedAt: now,
          };
          write(state);
          return state.drafts[idx];
        }
      }

      const draft = {
        id: payload.id || crypto.randomUUID(),
        title: String(payload.title || 'Untitled Post').slice(0, 140),
        topic: String(payload.topic || 'IT & Defence').slice(0, 80),
        tone: String(payload.tone || 'Executive Brief').slice(0, 60),
        status: payload.status || 'draft',
        originalText: String(payload.originalText || ''),
        enhancedText: String(payload.enhancedText || ''),
        score: typeof payload.score === 'number' ? payload.score : null,
        createdAt: now,
        updatedAt: now,
        publishedAt: payload.publishedAt || null,
        linkedinPostUrn: payload.linkedinPostUrn || null,
      };
      state.drafts.unshift(draft);
      write(state);
      return draft;
    },

    deleteDraft(id) {
      const state = read();
      const before = state.drafts.length;
      state.drafts = state.drafts.filter((d) => d.id !== id);
      write(state);
      return state.drafts.length < before;
    },

    recordPublish({ draftId, text, urn, visibility, mode }) {
      const state = read();
      const now = new Date().toISOString();
      const entry = {
        id: crypto.randomUUID(),
        draftId: draftId || null,
        text,
        urn: urn || null,
        visibility: visibility || 'PUBLIC',
        mode: mode || 'live',
        publishedAt: now,
      };
      state.history.unshift(entry);
      if (draftId) {
        const idx = state.drafts.findIndex((d) => d.id === draftId);
        if (idx !== -1) {
          state.drafts[idx].status = 'published';
          state.drafts[idx].publishedAt = now;
          state.drafts[idx].linkedinPostUrn = urn || null;
          state.drafts[idx].updatedAt = now;
        }
      }
      write(state);
      return entry;
    },
  };
}
