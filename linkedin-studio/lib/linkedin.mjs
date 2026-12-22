import crypto from 'node:crypto';

const AUTH_URL = 'https://www.linkedin.com/oauth/v2/authorization';
const TOKEN_URL = 'https://www.linkedin.com/oauth/v2/accessToken';
const USERINFO_URL = 'https://api.linkedin.com/v2/userinfo';
const POSTS_URL = 'https://api.linkedin.com/rest/posts';

// Short-lived in-memory OAuth CSRF state tokens
const pendingStates = new Map();

function pruneStates() {
  const now = Date.now();
  for (const [key, expiresAt] of pendingStates.entries()) {
    if (now > expiresAt) pendingStates.delete(key);
  }
}

export function isLinkedinConfigured(config) {
  return Boolean(config.linkedinClientId && config.linkedinClientSecret);
}

export function buildAuthorizeUrl(config) {
  pruneStates();
  const state = crypto.randomBytes(24).toString('hex');
  pendingStates.set(state, Date.now() + 10 * 60 * 1000); // 10 minutes

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: config.linkedinClientId,
    redirect_uri: config.linkedinRedirectUri,
    state,
    scope: 'openid profile w_member_social',
  });

  return {
    url: `${AUTH_URL}?${params.toString()}`,
    state,
  };
}

export function verifyState(state) {
  pruneStates();
  if (!state || !pendingStates.has(state)) {
    return false;
  }
  pendingStates.delete(state);
  return true;
}

export async function exchangeCodeForToken(config, code) {
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: config.linkedinRedirectUri,
    client_id: config.linkedinClientId,
    client_secret: config.linkedinClientSecret,
  });

  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || `Token exchange failed (${res.status})`);
  }

  return {
    accessToken: data.access_token,
    expiresAt: Date.now() + Number(data.expires_in || 5184000) * 1000,
    scope: data.scope || 'openid profile w_member_social',
  };
}

export async function fetchLinkedinProfile(accessToken) {
  const res = await fetch(USERINFO_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.sub) {
    throw new Error(data.message || `Failed to load LinkedIn profile (${res.status})`);
  }

  return {
    sub: data.sub,
    name: data.name || `${data.given_name || ''} ${data.family_name || ''}`.trim() || 'LinkedIn Member',
    givenName: data.given_name || '',
    familyName: data.family_name || '',
    picture: data.picture || null,
    email: data.email || null,
  };
}

export async function publishPostToLinkedin({
  accessToken,
  authorSub,
  commentary,
  visibility = 'PUBLIC',
  apiVersion = '202501',
}) {
  const payload = {
    author: `urn:li:person:${authorSub}`,
    commentary,
    visibility: visibility === 'CONNECTIONS' ? 'CONNECTIONS' : 'PUBLIC',
    distribution: {
      feedDistribution: 'MAIN_FEED',
      targetEntities: [],
      thirdPartyDistributionChannels: [],
    },
    lifecycleState: 'PUBLISHED',
    isReshareDisabledByAuthor: false,
  };

  const res = await fetch(POSTS_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      'X-Restli-Protocol-Version': '2.0.0',
      'LinkedIn-Version': apiVersion,
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    let errMsg = `LinkedIn API returned HTTP ${res.status}`;
    try {
      const parsed = JSON.parse(errText);
      errMsg = parsed.message || parsed.error_description || errMsg;
    } catch {
      if (errText) errMsg = `${errMsg}: ${errText.slice(0, 220)}`;
    }
    throw new Error(errMsg);
  }

  const urn = res.headers.get('x-restli-id') || null;
  return { urn };
}
