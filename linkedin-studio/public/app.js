const state = {
  activeTab: 'studio',
  mode: 'draft',
  draftId: null,
  topic: 'Zero Trust',
  draftsFilter: 'all',
  previewExpanded: false,
  linkedin: { connected: false, profile: null },
  voiceProfile: {},
  capabilities: { linkedinConfigured: false, geminiConfigured: false, redirectUri: '' },
  drafts: [],
  history: [],
  templates: [],
  lastAnalysis: null,
  lastCarousel: [],
  lastFirstComment: '',
};

const el = (id) => document.getElementById(id);

function showToast(message, type = 'info') {
  const toast = el('toast');
  toast.textContent = message;
  toast.className = `toast ${type}`;
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    toast.classList.add('hidden');
  }, 3800);
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatPreviewHtml(text) {
  const safe = escapeHtml(text);
  return safe.replace(/(#[A-Za-z][A-Za-z0-9_]+)/g, '<span class="li-tag">$1</span>');
}

function switchTab(tabName) {
  state.activeTab = tabName;
  document.querySelectorAll('.nav-tab').forEach((btn) => {
    const active = btn.dataset.tab === tabName;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  document.querySelectorAll('.tab-panel').forEach((panel) => {
    panel.classList.toggle('active', panel.id === `tab-${tabName}`);
  });
}

async function fetchState() {
  const res = await fetch('/api/state');
  const data = await res.json();
  state.linkedin = data.linkedin || { connected: false };
  state.voiceProfile = data.voiceProfile || {};
  state.capabilities = data.capabilities || {};
  state.drafts = data.drafts || [];
  state.history = data.history || [];
  state.templates = data.templates || [];
  renderAll();
}

function renderAll() {
  renderStatusHeader();
  renderVoiceProfile();
  renderDrafts();
  renderHistory();
  renderTemplates();
  renderPreview();
  el('draft-count').textContent = String(state.drafts.length);
}

function renderStatusHeader() {
  const aiPill = el('ai-mode-pill');
  if (state.capabilities.geminiConfigured) {
    aiPill.textContent = 'Gemini Live AI';
    aiPill.className = 'pill pill-neutral live';
  } else {
    aiPill.textContent = 'Built-in Engine';
    aiPill.className = 'pill pill-neutral';
  }

  const headerBtn = el('header-connect-btn');
  const headerLabel = el('header-connect-label');
  const connBadge = el('conn-badge');
  const profileBox = el('conn-profile-box');
  const actionBox = el('conn-action-box');
  const configWarn = el('oauth-config-warning');
  const oauthLink = el('oauth-connect-link');
  const publishHint = el('publish-hint');

  el('redirect-uri-code').textContent = state.capabilities.redirectUri || 'http://localhost:3000/api/linkedin/callback';

  if (state.linkedin.connected && state.linkedin.profile) {
    const p = state.linkedin.profile;
    headerBtn.classList.add('connected');
    headerLabel.textContent = p.name;
    connBadge.textContent = 'Connected';
    connBadge.className = 'pill pill-status connected';
    profileBox.classList.remove('hidden');
    actionBox.classList.add('hidden');
    el('conn-name').textContent = p.name;
    const expires = state.linkedin.expiresAt ? new Date(state.linkedin.expiresAt).toLocaleDateString() : '—';
    el('conn-meta').textContent = `OAuth token active · Expires ${expires}`;
    const avatar = el('conn-avatar');
    avatar.innerHTML = p.picture ? `<img src="${escapeHtml(p.picture)}" alt="" />` : escapeHtml((p.name || 'LI').slice(0, 2).toUpperCase());
    publishHint.innerHTML = `Ready to publish directly as <strong>${escapeHtml(p.name)}</strong>.`;
  } else {
    headerBtn.classList.remove('connected');
    headerLabel.textContent = state.linkedin.expired ? 'Token expired' : 'Not connected';
    connBadge.textContent = state.linkedin.expired ? 'Expired' : 'Not connected';
    connBadge.className = 'pill pill-neutral';
    profileBox.classList.add('hidden');
    actionBox.classList.remove('hidden');
    if (!state.capabilities.linkedinConfigured) {
      configWarn.classList.remove('hidden');
      oauthLink.setAttribute('aria-disabled', 'true');
      oauthLink.classList.add('btn-secondary');
      oauthLink.classList.remove('btn-linkedin');
    } else {
      configWarn.classList.add('hidden');
      oauthLink.removeAttribute('aria-disabled');
      oauthLink.classList.add('btn-linkedin');
      oauthLink.classList.remove('btn-secondary');
    }
    publishHint.innerHTML = 'Connect your LinkedIn account in the <strong>LinkedIn Connect</strong> tab to publish directly.';
  }
}

function renderVoiceProfile() {
  el('voice-role').value = state.voiceProfile.role || '';
  el('voice-audience').value = state.voiceProfile.audience || '';
  el('voice-signature').value = state.voiceProfile.signature || '';
}

function renderPreview() {
  const text = el('final-post').value.trim();
  const profile = state.linkedin.profile;
  const authorName = profile?.name || 'Your Name';
  const authorRole = state.voiceProfile.role || 'IT & Defence Leader';
  el('li-author-name').textContent = authorName;
  el('li-author-role').textContent = authorRole;

  const avatar = el('li-avatar');
  if (profile?.picture) {
    avatar.innerHTML = `<img src="${escapeHtml(profile.picture)}" alt="" />`;
  } else {
    avatar.textContent = authorName
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0] || '')
      .join('')
      .toUpperCase() || 'IT';
  }

  const bodyEl = el('li-body');
  const seeMoreBtn = el('li-seemore-btn');

  if (!text) {
    bodyEl.innerHTML = '<span style="color:#94a3b8;">Your live LinkedIn post preview will appear here...</span>';
    seeMoreBtn.classList.add('hidden');
    return;
  }

  const foldLimit = el('li-preview-frame').classList.contains('mobile') ? 210 : 300;
  if (text.length > foldLimit && !state.previewExpanded) {
    bodyEl.innerHTML = formatPreviewHtml(text.slice(0, foldLimit).trimEnd());
    seeMoreBtn.classList.remove('hidden');
    seeMoreBtn.textContent = '...see more';
  } else {
    bodyEl.innerHTML = formatPreviewHtml(text);
    if (text.length > foldLimit) {
      seeMoreBtn.classList.remove('hidden');
      seeMoreBtn.textContent = 'Show less';
    } else {
      seeMoreBtn.classList.add('hidden');
    }
  }
}

function setMetricBar(key, value) {
  el(`val-${key}`).textContent = String(value);
  const bar = el(`bar-${key}`);
  bar.style.width = `${value}%`;
  bar.className = 'bar-fill';
  if (value >= 80) bar.classList.add('good');
  else if (value >= 55) bar.classList.add('warn');
  else bar.classList.add('risk');
}

function renderAnalysis(analysis) {
  state.lastAnalysis = analysis;
  const charCount = analysis.charCount || 0;
  el('char-count').textContent = `${charCount.toLocaleString()} / 3,000 chars`;
  el('read-time').textContent = `${analysis.readingTimeSec || 0}s read`;
  el('score-total').textContent = String(analysis.total || 0);

  const b = analysis.breakdown || {};
  setMetricBar('hook', b.hook ?? 0);
  setMetricBar('readability', b.readability ?? 0);
  setMetricBar('domain', b.domain ?? 0);
  setMetricBar('cta', b.cta ?? 0);
  setMetricBar('opsec', b.opsec ?? 100);

  const badge = el('opsec-badge');
  const badgeText = el('opsec-badge-text');
  const findingsBox = el('opsec-findings');
  const opsec = analysis.opsec || { status: 'clear', findings: [] };

  badge.className = `opsec-badge ${opsec.status}`;
  badgeText.textContent =
    opsec.status === 'risk'
      ? 'OPSEC Risk'
      : opsec.status === 'caution'
        ? 'OPSEC Caution'
        : 'OPSEC Clear';

  if (opsec.findings && opsec.findings.length > 0) {
    findingsBox.classList.remove('hidden');
    findingsBox.className = `opsec-findings ${opsec.status === 'risk' ? 'high' : ''}`;
    findingsBox.innerHTML = opsec.findings
      .map(
        (f) => `
      <div class="opsec-finding-item">
        <strong>${escapeHtml(f.label)}</strong> (<code>${escapeHtml(f.snippet)}</code>)<br/>
        <span>${escapeHtml(f.advice)}</span>
      </div>`
      )
      .join('');
  } else {
    findingsBox.classList.add('hidden');
    findingsBox.innerHTML = '';
  }

  el('score-tips').innerHTML = (analysis.tips || []).map((t) => `<li>${escapeHtml(t)}</li>`).join('');
}

let analyzeTimer = null;
function scheduleAnalyze() {
  clearTimeout(analyzeTimer);
  analyzeTimer = setTimeout(async () => {
    const text = el('final-post').value;
    const res = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    const data = await res.json();
    renderAnalysis(data);
  }, 180);
}

function renderHooks(hooks) {
  const panel = el('hooks-panel');
  const list = el('hooks-list');
  if (!hooks || hooks.length === 0) {
    panel.classList.add('hidden');
    return;
  }
  panel.classList.remove('hidden');
  list.innerHTML = hooks
    .map(
      (h, idx) => `
    <button type="button" class="hook-item" data-hook-idx="${idx}">
      <span class="hook-label">${escapeHtml(h.label)}</span>
      <span class="hook-text">${escapeHtml(h.text)}</span>
    </button>`
    )
    .join('');

  list.querySelectorAll('.hook-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      const hook = hooks[Number(btn.dataset.hookIdx)];
      if (!hook) return;
      const current = el('final-post').value.trim();
      const parts = current.split(/\n\s*\n/);
      if (parts.length > 1) {
        parts[0] = hook.text;
        el('final-post').value = parts.join('\n\n');
      } else {
        el('final-post').value = `${hook.text}\n\n${current}`;
      }
      state.previewExpanded = false;
      renderPreview();
      scheduleAnalyze();
      showToast('Opening hook updated.', 'success');
    });
  });
}

function renderChanges(changes) {
  const panel = el('changes-panel');
  const list = el('changes-list');
  if (!changes || changes.length === 0) {
    panel.classList.add('hidden');
    return;
  }
  panel.classList.remove('hidden');
  list.innerHTML = changes.map((c) => `<li>${escapeHtml(c)}</li>`).join('');
}

function renderFirstComment(comment) {
  state.lastFirstComment = comment || '';
  const panel = el('first-comment-panel');
  if (!comment) {
    panel.classList.add('hidden');
    el('first-comment-text').textContent = '';
    return;
  }
  panel.classList.remove('hidden');
  el('first-comment-text').textContent = comment;
}

function renderCarousel(slides) {
  state.lastCarousel = Array.isArray(slides) ? slides : [];
  const panel = el('carousel-panel');
  const list = el('carousel-list');
  if (state.lastCarousel.length === 0) {
    panel.classList.add('hidden');
    list.innerHTML = '';
    return;
  }
  panel.classList.remove('hidden');
  list.innerHTML = state.lastCarousel
    .map(
      (s) => `
    <div class="slide-card">
      <span class="slide-num">Slide ${s.slide} · ${escapeHtml(s.title)}</span>
      <div class="slide-body">${escapeHtml(s.body)}</div>
    </div>`
    )
    .join('');
}

function setMode(mode) {
  state.mode = mode === 'blog' ? 'blog' : 'draft';
  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === state.mode);
  });
  const blogRow = el('blog-options-row');
  const label = el('raw-draft-label');
  const hint = el('raw-draft-hint');
  const textarea = el('raw-draft');
  if (state.mode === 'blog') {
    blogRow.classList.remove('hidden');
    label.textContent = 'Paste Your Blog Article or Notes';
    hint.textContent = 'We’ll extract key defence/IT insights + build a carousel outline';
    textarea.rows = 7;
    textarea.placeholder = 'Paste your blog article or key sections here...';
  } else {
    blogRow.classList.add('hidden');
    label.textContent = 'Your Draft or Rough Idea';
    hint.textContent = 'Write freely—we’ll sharpen it and check OPSEC';
    textarea.rows = 4;
    textarea.placeholder = 'Example: Zero trust is very important for defence IT systems because perimeter firewalls are not enough anymore...';
  }
}

function renderDrafts() {
  const grid = el('drafts-grid');
  const filtered = state.drafts.filter((d) =>
    state.draftsFilter === 'all' ? true : d.status === state.draftsFilter
  );

  if (filtered.length === 0) {
    grid.innerHTML = '<div class="card"><p class="body-copy">No drafts in this view yet. Create one in the Studio.</p></div>';
    return;
  }

  grid.innerHTML = filtered
    .map(
      (d) => `
    <article class="item-card">
      <div class="item-card-top">
        <h3 class="item-title">${escapeHtml(d.title)}</h3>
        <span class="status-tag ${d.status === 'published' ? 'published' : ''}">${escapeHtml(d.status)}</span>
      </div>
      <div class="item-meta">
        <span class="pill">${escapeHtml(d.topic)}</span>
        <span class="pill">${escapeHtml(d.tone)}</span>
        ${typeof d.score === 'number' ? `<span class="pill">Score ${d.score}</span>` : ''}
      </div>
      <p class="item-snippet">${escapeHtml(d.enhancedText || d.originalText)}</p>
      <div class="item-actions">
        <button class="btn btn-primary btn-sm" data-load-draft="${escapeHtml(d.id)}">Open in Studio</button>
        <button class="btn btn-ghost btn-sm" data-del-draft="${escapeHtml(d.id)}">Delete</button>
      </div>
    </article>`
    )
    .join('');

  grid.querySelectorAll('[data-load-draft]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const draft = state.drafts.find((d) => d.id === btn.dataset.loadDraft);
      if (!draft) return;
      loadDraftIntoStudio(draft);
      switchTab('studio');
    });
  });

  grid.querySelectorAll('[data-del-draft]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.delDraft;
      await fetch(`/api/drafts/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (state.draftId === id) state.draftId = null;
      await fetchState();
      showToast('Draft deleted.');
    });
  });
}

function renderHistory() {
  const list = el('history-list');
  if (!state.history.length) {
    list.innerHTML = '<div class="history-row"><span class="meta-text">No posts published yet. Try a dry-run publish from the Studio!</span></div>';
    return;
  }
  list.innerHTML = state.history
    .map(
      (h) => `
    <div class="history-row">
      <div>
        <strong>${escapeHtml((h.text || '').slice(0, 110))}${h.text?.length > 110 ? '…' : ''}</strong>
        <div class="meta-text">${new Date(h.publishedAt).toLocaleString()} · ${escapeHtml(h.visibility)} · ${h.mode === 'dry-run' ? 'Dry Run' : 'Live LinkedIn Post'}</div>
      </div>
      <span class="status-tag ${h.mode === 'live' ? 'published' : ''}">${escapeHtml(h.mode)}</span>
    </div>`
    )
    .join('');
}

function renderTemplates() {
  const grid = el('templates-grid');
  grid.innerHTML = state.templates
    .map(
      (t) => `
    <article class="item-card">
      <h3 class="item-title">${escapeHtml(t.title)}</h3>
      <div class="item-meta">
        <span class="pill">${escapeHtml(t.topic)}</span>
        <span class="pill">${escapeHtml(t.tone)}</span>
      </div>
      <p class="item-snippet">${escapeHtml(t.prompt)}</p>
      <div class="item-actions">
        <button class="btn btn-primary btn-sm" data-use-template="${escapeHtml(t.id)}">Use Template</button>
      </div>
    </article>`
    )
    .join('');

  grid.querySelectorAll('[data-use-template]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tpl = state.templates.find((t) => t.id === btn.dataset.useTemplate);
      if (!tpl) return;
      state.draftId = null;
      el('post-title').value = tpl.title;
      setTopic(tpl.topic);
      el('tone-select').value = tpl.tone;
      el('raw-draft').value = tpl.prompt;
      el('final-post').value = '';
      switchTab('studio');
      showToast('Template loaded—click "Enhance Post" to polish it.', 'info');
    });
  });
}

function setTopic(topic) {
  state.topic = topic;
  document.querySelectorAll('#topic-pills .chip').forEach((chip) => {
    chip.classList.toggle('active', chip.dataset.topic === topic);
  });
}

function loadDraftIntoStudio(draft) {
  state.draftId = draft.id;
  el('post-title').value = draft.title || '';
  setTopic(draft.topic || 'Zero Trust');
  el('tone-select').value = draft.tone || 'Executive Brief';
  el('raw-draft').value = draft.originalText || '';
  el('final-post').value = draft.enhancedText || '';
  state.previewExpanded = false;
  renderPreview();
  scheduleAnalyze();
}

async function handleEnhance() {
  const draft = el('raw-draft').value.trim();
  if (!draft) {
    showToast('Write a draft or rough idea first.', 'error');
    el('raw-draft').focus();
    return;
  }

  const btn = el('enhance-btn');
  btn.disabled = true;
  btn.textContent = 'Enhancing...';
  try {
    const res = await fetch('/api/enhance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        draft,
        topic: state.topic,
        tone: el('tone-select').value,
        options: {
          mode: state.mode,
          blogUrl: el('blog-url-input').value.trim(),
          linkPlacement: el('link-placement-select').value,
          includeBullets: el('opt-bullets').checked,
          includeCta: el('opt-cta').checked,
          includeHashtags: el('opt-hashtags').checked,
          includeSignature: Boolean(state.voiceProfile.signature),
        },
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Enhancement failed');

    el('final-post').value = data.enhancedText || '';
    el('enhance-meta').textContent = data.notice
      ? data.notice
      : `Enhanced with ${data.engine === 'gemini' ? 'Gemini Live AI' : 'built-in IT & Defence engine'}${data.mode === 'blog' ? ' (Blog mode)' : ''}`;
    state.previewExpanded = false;
    renderPreview();
    renderAnalysis(data.analysis);
    renderHooks(data.hooks);
    renderFirstComment(data.firstComment);
    renderCarousel(data.carouselSlides);
    renderChanges(data.changes);
    showToast('Post enhanced and OPSEC-checked!', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8h6.1l-4.9 3.6 1.9 5.8-5-3.6-5 3.6 1.9-5.8-4.9-3.6h6.1z"/></svg> Enhance Post`;
  }
}

async function handleSaveDraft() {
  const originalText = el('raw-draft').value.trim();
  const enhancedText = el('final-post').value.trim();
  if (!originalText && !enhancedText) {
    showToast('Nothing to save yet.', 'error');
    return;
  }

  const res = await fetch('/api/drafts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id: state.draftId,
      title: el('post-title').value.trim() || `${state.topic} Post`,
      topic: state.topic,
      tone: el('tone-select').value,
      originalText,
      enhancedText,
      score: state.lastAnalysis?.total ?? null,
    }),
  });
  const data = await res.json();
  if (data.draft) {
    state.draftId = data.draft.id;
    await fetchState();
    showToast('Draft saved locally.', 'success');
  }
}

async function executePublish({ dryRun, confirmOpsecOverride = false }) {
  const text = el('final-post').value.trim();
  if (!text) {
    showToast('Final post is empty.', 'error');
    return;
  }

  const res = await fetch('/api/linkedin/publish', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text,
      draftId: state.draftId,
      visibility: el('visibility-select').value,
      dryRun,
      confirmOpsecOverride,
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Publish failed');
  }

  await fetchState();
  showToast(
    dryRun ? 'Dry run logged in Drafts & History.' : 'Published live to LinkedIn!',
    'success'
  );
}

function wireEvents() {
  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  el('header-connect-btn').addEventListener('click', () => switchTab('linkedin'));

  document.querySelectorAll('#topic-pills .chip').forEach((chip) => {
    chip.addEventListener('click', () => setTopic(chip.dataset.topic));
  });

  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => setMode(btn.dataset.mode));
  });

  el('copy-comment-btn').addEventListener('click', async () => {
    if (!state.lastFirstComment) return;
    await navigator.clipboard.writeText(state.lastFirstComment);
    showToast('First comment copied to clipboard.', 'success');
  });

  el('copy-carousel-btn').addEventListener('click', async () => {
    if (!state.lastCarousel.length) return;
    const text = state.lastCarousel
      .map((s) => `Slide ${s.slide} — ${s.title}\n${s.body}`)
      .join('\n\n');
    await navigator.clipboard.writeText(text);
    showToast('Carousel outline copied to clipboard.', 'success');
  });

  document.querySelectorAll('[data-filter]').forEach((chip) => {
    chip.addEventListener('click', () => {
      state.draftsFilter = chip.dataset.filter;
      document.querySelectorAll('[data-filter]').forEach((c) => c.classList.toggle('active', c === chip));
      renderDrafts();
    });
  });

  el('enhance-btn').addEventListener('click', handleEnhance);
  el('save-draft-btn').addEventListener('click', handleSaveDraft);
  el('new-draft-btn').addEventListener('click', () => {
    state.draftId = null;
    el('post-title').value = '';
    el('raw-draft').value = '';
    el('final-post').value = '';
    el('enhance-meta').textContent = '';
    renderHooks([]);
    renderChanges([]);
    renderPreview();
    scheduleAnalyze();
  });

  el('final-post').addEventListener('input', () => {
    renderPreview();
    scheduleAnalyze();
  });

  el('preview-mobile-btn').addEventListener('click', () => {
    el('li-preview-frame').classList.add('mobile');
    el('li-preview-frame').classList.remove('desktop');
    el('preview-mobile-btn').classList.add('active');
    el('preview-desktop-btn').classList.remove('active');
    renderPreview();
  });

  el('preview-desktop-btn').addEventListener('click', () => {
    el('li-preview-frame').classList.remove('mobile');
    el('li-preview-frame').classList.add('desktop');
    el('preview-desktop-btn').classList.add('active');
    el('preview-mobile-btn').classList.remove('active');
    renderPreview();
  });

  el('li-seemore-btn').addEventListener('click', () => {
    state.previewExpanded = !state.previewExpanded;
    renderPreview();
  });

  el('copy-post-btn').addEventListener('click', async () => {
    const text = el('final-post').value.trim();
    if (!text) return showToast('Nothing to copy.', 'error');
    await navigator.clipboard.writeText(text);
    showToast('Copied post text to clipboard.', 'success');
  });

  el('copy-redirect-btn').addEventListener('click', async () => {
    await navigator.clipboard.writeText(el('redirect-uri-code').textContent);
    showToast('Redirect URL copied.', 'success');
  });

  el('dryrun-btn').addEventListener('click', async () => {
    try {
      await executePublish({ dryRun: true, confirmOpsecOverride: true });
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  el('publish-btn').addEventListener('click', () => {
    const text = el('final-post').value.trim();
    if (!text) return showToast('Write or enhance a post first.', 'error');
    if (!state.linkedin.connected) {
      switchTab('linkedin');
      return showToast('Connect your LinkedIn account first.', 'error');
    }
    el('modal-visibility').textContent = el('visibility-select').value;
    el('modal-preview').textContent = text;
    const warn = el('modal-opsec-warning');
    if (state.lastAnalysis?.opsec?.status === 'risk') {
      warn.classList.remove('hidden');
      warn.textContent = 'High-severity OPSEC warning detected! Please review sensitive items before confirming.';
    } else {
      warn.classList.add('hidden');
    }
    el('publish-modal').classList.remove('hidden');
  });

  el('modal-cancel-btn').addEventListener('click', () => el('publish-modal').classList.add('hidden'));
  el('modal-confirm-btn').addEventListener('click', async () => {
    el('publish-modal').classList.add('hidden');
    try {
      await executePublish({
        dryRun: false,
        confirmOpsecOverride: state.lastAnalysis?.opsec?.status === 'risk',
      });
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  el('save-voice-btn').addEventListener('click', async () => {
    const res = await fetch('/api/voice', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: el('voice-role').value.trim(),
        audience: el('voice-audience').value.trim(),
        signature: el('voice-signature').value.trim(),
      }),
    });
    if (res.ok) {
      await fetchState();
      showToast('Voice profile saved.', 'success');
    }
  });

  el('disconnect-btn').addEventListener('click', async () => {
    await fetch('/api/linkedin/disconnect', { method: 'POST' });
    await fetchState();
    showToast('Disconnected from LinkedIn.');
  });
}

function handleOAuthRedirectQuery() {
  const params = new URLSearchParams(window.location.search);
  const status = params.get('linkedin');
  if (!status) return;
  if (status === 'connected') {
    showToast('LinkedIn account connected!', 'success');
    switchTab('linkedin');
  } else if (status === 'missing_config') {
    showToast('Add LinkedIn Client ID & Secret to .env first.', 'error');
    switchTab('linkedin');
  } else if (status === 'error') {
    showToast(`LinkedIn connection error: ${params.get('message') || 'unknown'}`, 'error');
    switchTab('linkedin');
  }
  window.history.replaceState({}, '', '/');
}

(async function init() {
  wireEvents();
  await fetchState();
  handleOAuthRedirectQuery();

  // Preload the sample draft so the Studio looks immediately useful
  if (state.drafts.length > 0) {
    loadDraftIntoStudio(state.drafts[0]);
  }
})();
