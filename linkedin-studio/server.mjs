import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { enhancePost, scorePost, STARTER_TEMPLATES } from './lib/enhancer.mjs';
import { getConfig, loadEnv } from './lib/env.mjs';
import {
  buildAuthorizeUrl,
  exchangeCodeForToken,
  fetchLinkedinProfile,
  isLinkedinConfigured,
  publishPostToLinkedin,
  verifyState,
} from './lib/linkedin.mjs';
import { createStore } from './lib/store.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, 'public');

loadEnv(__dirname);
const config = getConfig();
const store = createStore(__dirname);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(data));
}

function redirect(res, location) {
  res.writeHead(302, { Location: location });
  res.end();
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        req.destroy();
        reject(new Error('Request body too large'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(res, pathname) {
  const safePath = pathname === '/' ? '/index.html' : pathname;
  const normalized = path.normalize(safePath).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.join(PUBLIC_DIR, normalized);

  if (!fullPath.startsWith(PUBLIC_DIR) || !fs.existsSync(fullPath)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  const stat = fs.statSync(fullPath);
  if (stat.isDirectory()) {
    serveStatic(res, path.join(safePath, 'index.html'));
    return;
  }

  const ext = path.extname(fullPath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=300',
  });
  fs.createReadStream(fullPath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const { pathname, searchParams } = url;

  try {
    // Health & state
    if (req.method === 'GET' && pathname === '/api/state') {
      const publicState = store.getPublicState();
      return sendJson(res, 200, {
        ...publicState,
        templates: STARTER_TEMPLATES,
        capabilities: {
          linkedinConfigured: isLinkedinConfigured(config),
          redirectUri: config.linkedinRedirectUri,
          geminiConfigured: Boolean(config.geminiApiKey),
          geminiModel: config.geminiModel,
        },
      });
    }

    // Score & OPSEC analysis
    if (req.method === 'POST' && pathname === '/api/analyze') {
      const body = await readJsonBody(req);
      return sendJson(res, 200, scorePost(body.text || ''));
    }

    // Enhance post
    if (req.method === 'POST' && pathname === '/api/enhance') {
      const body = await readJsonBody(req);
      const draft = String(body.draft || '').trim();
      if (!draft) {
        return sendJson(res, 400, { error: 'Please enter a draft or idea first.' });
      }
      const state = store.getPublicState();
      const result = await enhancePost({
        config,
        draft,
        topic: body.topic,
        tone: body.tone,
        options: body.options || {},
        voiceProfile: state.voiceProfile,
      });
      return sendJson(res, 200, result);
    }

    // Voice profile
    if (req.method === 'PUT' && pathname === '/api/voice') {
      const body = await readJsonBody(req);
      const updated = store.updateVoiceProfile(body);
      return sendJson(res, 200, { voiceProfile: updated });
    }

    // Drafts CRUD
    if (req.method === 'POST' && pathname === '/api/drafts') {
      const body = await readJsonBody(req);
      const saved = store.saveDraft(body);
      return sendJson(res, 200, { draft: saved });
    }

    if (req.method === 'DELETE' && pathname.startsWith('/api/drafts/')) {
      const id = decodeURIComponent(pathname.slice('/api/drafts/'.length));
      const deleted = store.deleteDraft(id);
      return sendJson(res, deleted ? 200 : 404, { deleted });
    }

    // LinkedIn OAuth: start
    if (req.method === 'GET' && pathname === '/api/linkedin/auth') {
      if (!isLinkedinConfigured(config)) {
        return redirect(res, '/?linkedin=missing_config');
      }
      const { url: authUrl } = buildAuthorizeUrl(config);
      return redirect(res, authUrl);
    }

    // LinkedIn OAuth: callback
    if (req.method === 'GET' && pathname === '/api/linkedin/callback') {
      const error = searchParams.get('error');
      const errorDesc = searchParams.get('error_description');
      if (error) {
        const msg = encodeURIComponent(errorDesc || error);
        return redirect(res, `/?linkedin=error&message=${msg}`);
      }

      const code = searchParams.get('code');
      const state = searchParams.get('state');
      if (!verifyState(state)) {
        return redirect(res, '/?linkedin=error&message=Invalid+or+expired+OAuth+state');
      }
      if (!code) {
        return redirect(res, '/?linkedin=error&message=Missing+authorization+code');
      }

      try {
        const tokenData = await exchangeCodeForToken(config, code);
        const profile = await fetchLinkedinProfile(tokenData.accessToken);
        store.setLinkedinSession({
          connected: true,
          accessToken: tokenData.accessToken,
          expiresAt: tokenData.expiresAt,
          scope: tokenData.scope,
          profile,
          connectedAt: new Date().toISOString(),
        });
        return redirect(res, '/?linkedin=connected');
      } catch (err) {
        const msg = encodeURIComponent(err.message || 'OAuth failed');
        return redirect(res, `/?linkedin=error&message=${msg}`);
      }
    }

    // LinkedIn disconnect
    if (req.method === 'POST' && pathname === '/api/linkedin/disconnect') {
      store.clearLinkedinSession();
      return sendJson(res, 200, { connected: false });
    }

    // LinkedIn publish (live or dry-run)
    if (req.method === 'POST' && pathname === '/api/linkedin/publish') {
      const body = await readJsonBody(req);
      const commentary = String(body.text || '').trim();
      const visibility = body.visibility === 'CONNECTIONS' ? 'CONNECTIONS' : 'PUBLIC';
      const draftId = body.draftId || null;
      const dryRun = Boolean(body.dryRun);

      if (!commentary) {
        return sendJson(res, 400, { error: 'Post content is empty.' });
      }
      if (commentary.length > 3000) {
        return sendJson(res, 400, { error: 'LinkedIn posts must be 3,000 characters or fewer.' });
      }

      const analysis = scorePost(commentary);
      if (analysis.opsec.status === 'risk' && !body.confirmOpsecOverride) {
        return sendJson(res, 409, {
          error: 'High-severity OPSEC warning detected. Review and resolve before publishing.',
          opsec: analysis.opsec,
        });
      }

      if (dryRun) {
        const entry = store.recordPublish({
          draftId,
          text: commentary,
          urn: `dry-run:${Date.now()}`,
          visibility,
          mode: 'dry-run',
        });
        return sendJson(res, 200, { ok: true, mode: 'dry-run', entry });
      }

      const session = store.getLinkedinSession();
      if (!session.connected || !session.accessToken || !session.profile?.sub) {
        return sendJson(res, 401, {
          error: 'LinkedIn account is not connected. Connect your account in the LinkedIn tab first.',
        });
      }
      if (session.expiresAt && Date.now() >= session.expiresAt) {
        return sendJson(res, 401, {
          error: 'Your LinkedIn session token has expired. Please reconnect your account.',
        });
      }

      const result = await publishPostToLinkedin({
        accessToken: session.accessToken,
        authorSub: session.profile.sub,
        commentary,
        visibility,
        apiVersion: config.linkedinApiVersion,
      });

      const entry = store.recordPublish({
        draftId,
        text: commentary,
        urn: result.urn,
        visibility,
        mode: 'live',
      });

      return sendJson(res, 200, { ok: true, mode: 'live', urn: result.urn, entry });
    }

    // Serve frontend static files
    if (req.method === 'GET') {
      return serveStatic(res, pathname);
    }

    return sendJson(res, 404, { error: 'Not found' });
  } catch (err) {
    console.error('[server error]', err);
    return sendJson(res, 500, { error: err.message || 'Internal server error' });
  }
});

server.listen(config.port, () => {
  console.log(`LinkedIn IT & Defence Studio running at ${config.baseUrl}`);
  console.log(`  LinkedIn OAuth configured: ${isLinkedinConfigured(config) ? 'yes' : 'no (add keys in .env)'}`);
  console.log(`  Gemini Live AI configured: ${config.geminiApiKey ? `yes (${config.geminiModel})` : 'no (using built-in engine)'}`);
});
