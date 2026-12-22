import fs from 'node:fs';
import path from 'node:path';

export function loadEnv(rootDir) {
  const envPath = path.join(rootDir, '.env');
  const loaded = {};
  if (!fs.existsSync(envPath)) {
    return loaded;
  }

  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
    loaded[key] = value;
  }
  return loaded;
}

export function getConfig() {
  const port = Number(process.env.PORT || 3000);
  const baseUrl = (process.env.APP_BASE_URL || `http://localhost:${port}`).replace(/\/+$/, '');
  return {
    port,
    baseUrl,
    linkedinClientId: (process.env.LINKEDIN_CLIENT_ID || '').trim(),
    linkedinClientSecret: (process.env.LINKEDIN_CLIENT_SECRET || '').trim(),
    linkedinRedirectUri: (
      process.env.LINKEDIN_REDIRECT_URI || `${baseUrl}/api/linkedin/callback`
    ).trim(),
    linkedinApiVersion: (process.env.LINKEDIN_API_VERSION || '202501').trim(),
    geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
    geminiModel: (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim(),
  };
}
