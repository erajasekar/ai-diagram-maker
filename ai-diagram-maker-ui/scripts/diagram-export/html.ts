import type { DayData, DiagramData, PlanData, UserData, ConversationData, RevisionData } from './fetch-data';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function esc(s: string | null | undefined): string {
  return (s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmt(n: number): string {
  return n.toLocaleString('en-US');
}

function fmtDateTime(d: Date): string {
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
    timeZoneName: 'short',
  });
}

// ---------------------------------------------------------------------------
// CSS — identical color palette to combined-report/html.ts
// ---------------------------------------------------------------------------

const CSS = `
:root {
  --primary: #4F46E5;
  --primary-light: #EEF2FF;
  --success: #10B981;
  --success-light: #ECFDF5;
  --warning: #F59E0B;
  --warning-light: #FFFBEB;
  --danger: #EF4444;
  --danger-light: #FEF2F2;
  --neutral: #6B7280;
  --bg: #F3F4F6;
  --card: #FFFFFF;
  --border: #E5E7EB;
  --text: #111827;
  --text-muted: #6B7280;
  --text-light: #9CA3AF;
}
* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: var(--bg); color: var(--text); line-height: 1.5; }
.container { max-width: 1100px; margin: 0 auto; padding: 32px 24px; }

/* Header */
.report-header { background: var(--primary); color: white; padding: 28px 32px; border-radius: 12px; margin-bottom: 28px; }
.report-header h1 { font-size: 22px; font-weight: 700; margin-bottom: 2px; }
.report-header .meta { opacity: 0.75; font-size: 13px; margin-bottom: 20px; }
.hero-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; }
.hero-card { background: rgba(255,255,255,0.15); border-radius: 8px; padding: 14px 16px; }
.hero-card .value { font-size: 28px; font-weight: 700; }
.hero-card .label { font-size: 11px; opacity: 0.8; text-transform: uppercase; letter-spacing: 0.06em; margin-top: 3px; }

/* Sections */
.section { margin-bottom: 20px; }
.section-title { font-size: 16px; font-weight: 600; color: var(--text); margin-bottom: 12px; display: flex; align-items: center; gap: 8px; }
.section-title::before { content: ''; display: block; width: 4px; height: 18px; background: var(--primary); border-radius: 2px; }

/* User card */
.user-card { background: var(--card); border: 1px solid var(--border); border-radius: 10px; margin-bottom: 16px; overflow: hidden; }
.user-card summary { padding: 14px 18px; cursor: pointer; display: flex; align-items: center; gap: 10px; font-weight: 600; font-size: 15px; user-select: none; }
.user-card summary:hover { background: var(--bg); }
.user-card summary .user-email { color: var(--text-muted); font-size: 13px; font-weight: 400; margin-left: 4px; }
.user-card summary .user-stats { margin-left: auto; display: flex; gap: 10px; font-size: 12px; font-weight: 400; color: var(--text-muted); }
.user-card summary .user-stats span { background: var(--bg); border: 1px solid var(--border); border-radius: 9999px; padding: 2px 8px; }
.user-body { padding: 0 18px 18px; }

/* Diagram block */
.diagram-block { border: 1px solid var(--border); border-radius: 8px; margin-bottom: 14px; overflow: hidden; }
.diagram-header { background: var(--bg); padding: 10px 14px; display: flex; align-items: center; gap: 8px; border-bottom: 1px solid var(--border); }
.diagram-title { font-weight: 600; font-size: 14px; }
.diagram-id { font-size: 11px; color: var(--text-light); font-family: monospace; }
.diagram-body { padding: 14px; }

/* Sub-section inside diagram */
.sub-section { margin-bottom: 14px; }
.sub-section:last-child { margin-bottom: 0; }
.sub-title { font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted); margin-bottom: 8px; display: flex; align-items: center; gap: 6px; }

/* Conversation item */
.conv-item { border: 1px solid var(--border); border-radius: 6px; margin-bottom: 8px; overflow: hidden; }
.conv-item:last-child { margin-bottom: 0; }
.conv-meta { background: var(--bg); padding: 6px 10px; font-size: 12px; color: var(--text-muted); display: flex; flex-wrap: wrap; gap: 10px; border-bottom: 1px solid var(--border); }
.conv-meta strong { color: var(--text); }
.conv-body { padding: 10px; }
.conv-label { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); margin-bottom: 4px; margin-top: 10px; }
.conv-label:first-child { margin-top: 0; }

/* Code/text blocks */
pre { background: #1E1E2E; color: #CDD6F4; border-radius: 6px; padding: 10px 12px; font-size: 12px; line-height: 1.6; overflow: auto; max-height: 320px; white-space: pre-wrap; word-break: break-word; margin: 0; }
.error-pre { background: var(--danger-light); color: #7F1D1D; border: 1px solid #FCA5A5; }
.plan-content { background: var(--primary-light); border: 1px solid #C7D2FE; border-radius: 6px; padding: 10px 12px; font-size: 13px; line-height: 1.7; overflow: auto; max-height: 320px; white-space: pre-wrap; word-break: break-word; }

/* Revision */
.revision-item { border: 1px solid var(--border); border-radius: 6px; margin-bottom: 8px; overflow: hidden; }
.revision-item:last-child { margin-bottom: 0; }
.revision-header { background: var(--bg); padding: 6px 10px; font-size: 12px; color: var(--text-muted); display: flex; align-items: center; gap: 10px; border-bottom: 1px solid var(--border); }
.revision-header strong { color: var(--text); }
.revision-body { padding: 10px; }

/* Collapsible section (LLM response, plan content) */
.collapsible-section { margin-top: 8px; }
.collapsible-section:first-child { margin-top: 0; }
.collapsible-summary { cursor: pointer; user-select: none; display: inline-flex; align-items: center; gap: 6px; padding: 3px 8px; border-radius: 4px; background: var(--bg); border: 1px solid var(--border); color: var(--text-muted); list-style: none; }
.collapsible-summary::-webkit-details-marker { display: none; }
.collapsible-summary::before { content: '▸'; font-size: 10px; transition: transform 0.15s; display: inline-block; }
details[open] > .collapsible-summary::before { transform: rotate(90deg); }
.collapsible-summary:hover { background: var(--border); color: var(--text); }

/* Plan block */
.plan-block { border: 1px solid #C7D2FE; border-radius: 6px; background: var(--primary-light); padding: 12px 14px; margin-bottom: 8px; }
.plan-meta { font-size: 12px; color: var(--text-muted); margin-bottom: 6px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.plan-title-text { font-weight: 600; font-size: 13px; color: var(--text); margin-bottom: 4px; }

/* Standalone plans section */
.standalone-plans { border: 1px dashed var(--border); border-radius: 8px; padding: 14px; margin-top: 4px; }
.standalone-plans-title { font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted); margin-bottom: 10px; }

/* Badges */
.badge { display: inline-block; padding: 2px 7px; border-radius: 9999px; font-size: 11px; font-weight: 600; }
.badge-draft     { background: var(--bg); color: var(--neutral); border: 1px solid var(--border); }
.badge-approved  { background: var(--success-light); color: var(--success); }
.badge-generating { background: var(--warning-light); color: var(--warning); }
.badge-completed { background: #EFF6FF; color: #1D4ED8; }

/* Empty states */
.empty { text-align: center; padding: 20px; color: var(--text-light); font-size: 13px; }

/* Code/Image toggle */
.toggle-tabs { display: flex; gap: 0; margin-bottom: 6px; border: 1px solid var(--border); border-radius: 6px; overflow: hidden; width: fit-content; }
.toggle-tab { padding: 4px 12px; font-size: 11px; font-weight: 600; cursor: pointer; border: none; background: var(--bg); color: var(--text-muted); }
.toggle-tab.active { background: var(--primary); color: white; }
.toggle-pane { display: none; }
.toggle-pane.active { display: block; }
.svg-wrap { position: relative; background: white; border: 1px solid var(--border); border-radius: 6px; padding: 10px; overflow: auto; max-height: 420px; text-align: center; }
.svg-wrap svg { max-width: 100%; height: auto; }
.svg-error { color: var(--text-muted); font-size: 12px; padding: 20px; text-align: center; }
.fullscreen-btn { position: absolute; top: 8px; right: 8px; background: var(--bg); border: 1px solid var(--border); border-radius: 5px; padding: 4px 8px; font-size: 11px; font-weight: 600; color: var(--text-muted); cursor: pointer; display: flex; align-items: center; gap: 4px; z-index: 1; transition: background 0.1s, color 0.1s; }
.fullscreen-btn:hover { background: var(--primary); color: white; border-color: var(--primary); }

/* Fullscreen modal */
.fs-overlay { display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.92); z-index: 9999; flex-direction: column; }
.fs-overlay.open { display: flex; }
.fs-toolbar { display: flex; align-items: center; justify-content: space-between; flex-shrink: 0; padding: 10px 16px; background: #1a1a2e; border-bottom: 1px solid rgba(255,255,255,0.1); }
.fs-title { font-size: 13px; font-weight: 600; color: rgba(255,255,255,0.7); }
.fs-close { background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2); border-radius: 6px; padding: 5px 14px; font-size: 12px; font-weight: 600; cursor: pointer; color: white; }
.fs-close:hover { background: var(--danger); border-color: var(--danger); }
.fs-svg-wrap { flex: 1; overflow: auto; display: flex; align-items: center; justify-content: center; padding: 24px; background: white; }
.fs-svg-wrap svg { max-width: 100%; max-height: 100%; width: auto; height: auto; }

/* Footer */
footer { text-align: center; padding: 20px; font-size: 11px; color: var(--text-light); border-top: 1px solid var(--border); margin-top: 32px; }

/* Index page */
table { width: 100%; border-collapse: collapse; font-size: 14px; }
th { text-align: left; padding: 10px 14px; background: #F9FAFB; color: var(--text-muted); font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid var(--border); }
td { padding: 11px 14px; border-bottom: 1px solid var(--border); }
tr:last-child td { border-bottom: none; }
tr:hover td { background: #F9FAFB; }
a { color: var(--primary); text-decoration: none; font-weight: 600; }
a:hover { text-decoration: underline; }

@media (max-width: 700px) {
  .hero-grid { grid-template-columns: repeat(2, 1fr); }
}
@media print {
  body { background: white; }
  .container { padding: 16px; }
  details { open: true; }
}
`;

// ---------------------------------------------------------------------------
// Status badge
// ---------------------------------------------------------------------------

function planStatusBadge(status: string): string {
  const cls =
    status === 'approved' ? 'badge-approved' :
    status === 'generating' ? 'badge-generating' :
    status === 'completed' ? 'badge-completed' :
    'badge-draft';
  return `<span class="badge ${cls}">${esc(status)}</span>`;
}

// ---------------------------------------------------------------------------
// Conversation block
// ---------------------------------------------------------------------------

function renderConversation(conv: ConversationData, index: number): string {
  const tokens = `${fmt(conv.totalTokens)} tokens (in: ${fmt(conv.inputTokens)} / out: ${fmt(conv.outputTokens)})`;
  const cost = conv.costUsd ? ` · $${conv.costUsd}` : '';
  const convType = conv.conversationType ? ` · ${conv.conversationType}` : '';

  const llmResponseHtml = conv.llmResponse
    ? `<details class="collapsible-section"><summary class="conv-label collapsible-summary">LLM Response</summary><pre>${esc(conv.llmResponse)}</pre></details>`
    : '';

  const errorHtml = conv.errorMessage
    ? `<div class="conv-label">Error</div><pre class="error-pre">${esc(conv.errorMessage)}</pre>`
    : '';

  return `
<div class="conv-item">
  <div class="conv-meta">
    <span><strong>#${index + 1}</strong> ${esc(fmtDateTime(conv.createdAt))}</span>
    <span>Model: <strong>${esc(conv.modelUsed)}</strong>${convType}</span>
    <span>${tokens}${cost}</span>
    <span>Credits: <strong>${conv.creditsUsed}</strong></span>
  </div>
  <div class="conv-body">
    <div class="conv-label">User Prompt</div>
    <pre>${esc(conv.prompt)}</pre>
    ${llmResponseHtml}
    ${errorHtml}
  </div>
</div>`;
}

// ---------------------------------------------------------------------------
// Revision block
// ---------------------------------------------------------------------------

let _toggleIdCounter = 0;

function renderRevision(rev: RevisionData): string {
  const comment = rev.changeComment ? ` · ${esc(rev.changeComment)}` : '';
  const errorHtml = rev.compilationError
    ? `<div class="conv-label" style="margin-top:8px">Compilation Error</div><pre class="error-pre">${esc(rev.compilationError)}</pre>`
    : '';

  const hasCode = !!rev.diagramCode;
  const hasSvg = !!rev.svg;

  // No toggle needed if nothing to show
  if (!hasCode && !hasSvg) {
    return `
<div class="revision-item">
  <div class="revision-header"><strong>v${rev.version}</strong><span>${esc(fmtDateTime(rev.createdAt))}${comment}</span></div>
  <div class="revision-body"><span class="svg-error">(no code)</span>${errorHtml}</div>
</div>`;
  }

  // Simple toggle if both code and SVG are available
  if (hasCode && hasSvg) {
    const id = `rv-${++_toggleIdCounter}`;
    const svgContent = rev.svg!
      // Remove XML declaration and make SVG fill its container
      .replace(/<\?xml[^?]*\?>\s*/g, '')
      .replace(/width="[^"]*"/, 'width="100%"')
      .replace(/height="[^"]*"/, 'height="auto"');

    const label = `v${rev.version} · ${fmtDateTime(rev.createdAt)}`;

    return `
<div class="revision-item">
  <div class="revision-header"><strong>v${rev.version}</strong><span>${esc(fmtDateTime(rev.createdAt))}${comment}</span></div>
  <div class="revision-body">
    <div class="toggle-tabs">
      <button class="toggle-tab" onclick="toggleRevPane('${id}','code',this)">D2 Code</button>
      <button class="toggle-tab active" onclick="toggleRevPane('${id}','diagram',this)">Diagram</button>
    </div>
    <div id="${id}-code" class="toggle-pane"><pre>${esc(rev.diagramCode!)}</pre></div>
    <div id="${id}-diagram" class="toggle-pane active">
      <div class="svg-wrap">
        <button class="fullscreen-btn" onclick="openFullscreen('${id}',this)" title="View fullscreen">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>
          Fullscreen
        </button>
        <div id="${id}-svg">${svgContent}</div>
      </div>
    </div>
    ${errorHtml}
  </div>
</div>
<div id="${id}-fs" class="fs-overlay">
  <div class="fs-toolbar">
    <span class="fs-title">Revision ${esc(label)}</span>
    <button class="fs-close" onclick="closeFullscreen('${id}')">✕ Close &nbsp;<span style="opacity:0.5;font-weight:400">Esc</span></button>
  </div>
  <div class="fs-svg-wrap" id="${id}-fs-svg"></div>
</div>`;
  }

  // Code only (SVG failed to compile)
  return `
<div class="revision-item">
  <div class="revision-header"><strong>v${rev.version}</strong><span>${esc(fmtDateTime(rev.createdAt))}${comment}</span></div>
  <div class="revision-body">
    <pre>${esc(rev.diagramCode ?? '(no code)')}</pre>
    ${errorHtml}
  </div>
</div>`;
}

// ---------------------------------------------------------------------------
// Plan block (linked to a diagram)
// ---------------------------------------------------------------------------

function renderLinkedPlan(plan: PlanData): string {
  return `
<div class="plan-block">
  <div class="plan-meta">
    ${planStatusBadge(plan.status)}
    <span>Created ${esc(fmtDateTime(plan.createdAt))}</span>
    ${plan.updatedAt.getTime() !== plan.createdAt.getTime()
      ? `<span>Updated ${esc(fmtDateTime(plan.updatedAt))}</span>` : ''}
  </div>
  ${plan.title ? `<div class="plan-title-text">${esc(plan.title)}</div>` : ''}
  <details class="collapsible-section"><summary class="collapsible-summary">View plan content</summary><div class="plan-content" style="margin-top:6px">${esc(plan.content)}</div></details>
</div>`;
}

// ---------------------------------------------------------------------------
// Standalone plan block
// ---------------------------------------------------------------------------

function renderStandalonePlan(plan: PlanData, index: number): string {
  return `
<div class="plan-block" style="margin-bottom:8px">
  <div class="plan-meta">
    <strong>#${index + 1}</strong>
    ${planStatusBadge(plan.status)}
    <span>Created ${esc(fmtDateTime(plan.createdAt))}</span>
    ${plan.updatedAt.getTime() !== plan.createdAt.getTime()
      ? `<span>Updated ${esc(fmtDateTime(plan.updatedAt))}</span>` : ''}
  </div>
  ${plan.title ? `<div class="plan-title-text">${esc(plan.title)}</div>` : ''}
  <details class="collapsible-section"><summary class="collapsible-summary">View plan content</summary><div class="plan-content" style="margin-top:6px">${esc(plan.content)}</div></details>
</div>`;
}

// ---------------------------------------------------------------------------
// Diagram block
// ---------------------------------------------------------------------------

function renderDiagram(diagram: DiagramData): string {
  const planSection = diagram.plan
    ? `<div class="sub-section">
        <div class="sub-title">Plan</div>
        ${renderLinkedPlan(diagram.plan)}
       </div>`
    : '';

  const convSection = diagram.conversations.length > 0
    ? `<div class="sub-section">
        <div class="sub-title">Conversations (${diagram.conversations.length})</div>
        ${diagram.conversations.map((c, i) => renderConversation(c, i)).join('')}
       </div>`
    : `<div class="sub-section"><div class="empty" style="padding:10px">No conversations</div></div>`;

  const revSection = diagram.revisions.length > 0
    ? `<div class="sub-section">
        <div class="sub-title">Revisions (${diagram.revisions.length})</div>
        ${diagram.revisions.map(renderRevision).join('')}
       </div>`
    : `<div class="sub-section"><div class="empty" style="padding:10px">No revisions</div></div>`;

  return `
<div class="diagram-block">
  <div class="diagram-header">
    <span class="diagram-title">${esc(diagram.diagramTitle)}</span>
    <span class="diagram-id">${esc(diagram.diagramId)}</span>
    ${diagram.plan ? planStatusBadge(diagram.plan.status) : ''}
  </div>
  <div class="diagram-body">
    ${planSection}
    ${convSection}
    ${revSection}
  </div>
</div>`;
}

// ---------------------------------------------------------------------------
// User card
// ---------------------------------------------------------------------------

function renderUser(user: UserData): string {
  const totalConvs = user.diagrams.reduce((s, d) => s + d.conversations.length, 0);
  const totalRevs = user.diagrams.reduce((s, d) => s + d.revisions.length, 0);
  const totalPlans = user.diagrams.filter((d) => d.plan).length + user.standalonePlans.length;

  const diagramsHtml = user.diagrams.length > 0
    ? user.diagrams.map(renderDiagram).join('')
    : '<div class="empty">No diagrams with conversations on this day</div>';

  const standaloneHtml = user.standalonePlans.length > 0
    ? `<div class="standalone-plans">
        <div class="standalone-plans-title">Standalone Plans (not yet linked to a diagram)</div>
        ${user.standalonePlans.map((p, i) => renderStandalonePlan(p, i)).join('')}
       </div>`
    : '';

  const displayName = user.fullName || user.email.split('@')[0];

  return `
<div class="user-card">
  <details open>
    <summary>
      ${esc(displayName)}
      <span class="user-email">${esc(user.email)}</span>
      <div class="user-stats">
        <span>${user.diagrams.length} diagram${user.diagrams.length !== 1 ? 's' : ''}</span>
        <span>${totalConvs} conv${totalConvs !== 1 ? 's' : ''}</span>
        <span>${totalRevs} rev${totalRevs !== 1 ? 's' : ''}</span>
        ${totalPlans > 0 ? `<span>${totalPlans} plan${totalPlans !== 1 ? 's' : ''}</span>` : ''}
      </div>
    </summary>
    <div class="user-body">
      ${diagramsHtml}
      ${standaloneHtml}
    </div>
  </details>
</div>`;
}

// ---------------------------------------------------------------------------
// Per-day report
// ---------------------------------------------------------------------------

const TOGGLE_JS = `
<script>
function toggleRevPane(id, pane, btn) {
  var parent = btn.closest('.toggle-tabs');
  parent.querySelectorAll('.toggle-tab').forEach(function(t) { t.classList.remove('active'); });
  btn.classList.add('active');
  var body = btn.closest('.revision-body');
  body.querySelectorAll('.toggle-pane').forEach(function(p) { p.classList.remove('active'); });
  var target = document.getElementById(id + '-' + pane);
  if (target) target.classList.add('active');
}

function openFullscreen(id, btn) {
  var srcEl = document.getElementById(id + '-svg');
  var fsEl = document.getElementById(id + '-fs');
  var fsSvgEl = document.getElementById(id + '-fs-svg');
  if (!srcEl || !fsEl || !fsSvgEl) return;
  fsSvgEl.innerHTML = srcEl.innerHTML;
  var svg = fsSvgEl.querySelector('svg');
  if (svg) {
    svg.removeAttribute('width');
    svg.removeAttribute('height');
    svg.style.maxWidth = '100%';
    svg.style.maxHeight = 'calc(100vh - 52px)';
    svg.style.width = 'auto';
    svg.style.height = 'auto';
  }
  fsEl.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeFullscreen(id) {
  var fsEl = document.getElementById(id + '-fs');
  if (fsEl) fsEl.classList.remove('open');
  document.body.style.overflow = '';
}

document.addEventListener('keydown', function(e) {
  if (e.key === 'Escape') {
    document.querySelectorAll('.fs-overlay.open').forEach(function(el) {
      el.classList.remove('open');
    });
    document.body.style.overflow = '';
  }
});
</script>`;

export function generateDayHtml(data: DayData): string {
  // Reset the counter so IDs are stable per-file
  _toggleIdCounter = 0;

  const totalUsers = data.users.length;
  const totalDiagrams = data.users.reduce((s, u) => s + u.diagrams.length, 0);

  const { plansByStatus } = data;
  const planStatusSub: string[] = [];
  if (plansByStatus.completed > 0)  planStatusSub.push(`${plansByStatus.completed} completed`);
  if (plansByStatus.generating > 0) planStatusSub.push(`${plansByStatus.generating} generating`);
  if (plansByStatus.approved > 0)   planStatusSub.push(`${plansByStatus.approved} approved`);
  if (plansByStatus.draft > 0)      planStatusSub.push(`${plansByStatus.draft} draft`);

  const heroHtml = `
<div class="report-header">
  <h1>Diagram Export — ${esc(data.date)}</h1>
  <div class="meta">Generated ${new Date().toLocaleString('en-US', { timeZone: 'UTC' })} UTC</div>
  <div class="hero-grid">
    <div class="hero-card"><div class="value">${totalUsers}</div><div class="label">Users</div></div>
    <div class="hero-card"><div class="value">${totalDiagrams}</div><div class="label">Diagrams</div></div>
    <div class="hero-card"><div class="value">${data.totalConversations}</div><div class="label">Conversations</div></div>
    <div class="hero-card"><div class="value">${data.totalRevisions}</div><div class="label">Revisions</div></div>
    <div class="hero-card">
      <div class="value">${data.totalPlans}</div>
      <div class="label">Plans</div>
      <div style="font-size:11px;opacity:0.75;margin-top:4px">
        ${data.linkedPlans > 0 ? `${data.linkedPlans} linked · ` : ''}${data.standalonePlans} standalone
      </div>
      ${planStatusSub.length > 0 ? `<div style="font-size:10px;opacity:0.65;margin-top:2px">${planStatusSub.join(' · ')}</div>` : ''}
    </div>
  </div>
</div>`;

  const usersHtml = data.users.length > 0
    ? `<div class="section">
        <div class="section-title">Users &amp; Diagrams</div>
        ${data.users.map(renderUser).join('')}
       </div>`
    : `<div class="section"><div class="user-card"><div class="empty">No activity found for this date.</div></div></div>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Diagram Export — ${esc(data.date)}</title>
<style>${CSS}</style>
</head>
<body>
<div class="container">
${heroHtml}
${usersHtml}
</div>
<footer>Generated ${new Date().toLocaleString('en-US', { timeZone: 'UTC' })} UTC · Diagram Export Report</footer>
${TOGGLE_JS}
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// Index page
// ---------------------------------------------------------------------------

export interface IndexRow {
  date: string;
  fileName: string;
  users: number;
  diagrams: number;
  conversations: number;
  revisions: number;
  linkedPlans: number;
  standalonePlans: number;
  planDraft: number;
  planApproved: number;
  planGenerating: number;
  planCompleted: number;
}

export function generateIndexHtml(rows: IndexRow[]): string {
  const tableRows = rows
    .map((r) => {
      const totalPlans = r.linkedPlans + r.standalonePlans;

      // Build status pill badges — only show non-zero statuses
      const statusParts: string[] = [];
      if (r.planCompleted > 0)  statusParts.push(`<span class="badge badge-completed">${r.planCompleted} completed</span>`);
      if (r.planGenerating > 0) statusParts.push(`<span class="badge badge-generating">${r.planGenerating} generating</span>`);
      if (r.planApproved > 0)   statusParts.push(`<span class="badge badge-approved">${r.planApproved} approved</span>`);
      if (r.planDraft > 0)      statusParts.push(`<span class="badge badge-draft">${r.planDraft} draft</span>`);

      const plansCell = totalPlans === 0
        ? '<span style="color:var(--text-light)">—</span>'
        : `<div style="display:flex;flex-direction:column;gap:4px">
            <span style="font-weight:600">${totalPlans}</span>
            ${statusParts.length > 0 ? `<div style="display:flex;flex-wrap:wrap;gap:3px">${statusParts.join('')}</div>` : ''}
          </div>`;

      return `
    <tr>
      <td><a href="${esc(r.fileName)}">${esc(r.date)}</a></td>
      <td>${r.users}</td>
      <td>${r.diagrams}</td>
      <td>${r.conversations}</td>
      <td>${r.revisions}</td>
      <td>${plansCell}</td>
    </tr>`;
    })
    .join('');

  const tableHtml =
    rows.length === 0
      ? '<div class="empty">No exports yet. Run <code>npm run db:export-diagrams</code> first.</div>'
      : `<table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Users</th>
              <th>Diagrams</th>
              <th>Conversations</th>
              <th>Revisions</th>
              <th>Plans</th>
            </tr>
          </thead>
          <tbody>${tableRows}</tbody>
        </table>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Diagram Exports</title>
<style>${CSS}</style>
</head>
<body>
<div class="container">
  <div class="report-header">
    <h1>Diagram Exports</h1>
    <div class="meta">Generated ${new Date().toLocaleString('en-US', { timeZone: 'UTC' })} UTC · ${rows.length} export${rows.length !== 1 ? 's' : ''}</div>
  </div>
  <div class="user-card" style="overflow:hidden">${tableHtml}</div>
</div>
<footer>Generated ${new Date().toLocaleString('en-US', { timeZone: 'UTC' })} UTC</footer>
</body>
</html>`;
}
