import type { DailyMetrics } from '../daily-metrics/types';
import type { AnalysisRun } from '../conversion-analysis/types';
import type { ChurnAnalysisRun } from '../churn-analysis/types';

export interface TrendPoint {
  date: string;            // YYYY-MM-DD
  conversionRate: number;
  dau: number;
  atCreditLimit: number;
  churnCandidates: number;
}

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

function fmt(n: number, decimals = 0): string {
  return n.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function pct(n: number): string {
  return `${fmt(n, 1)}%`;
}

function conversionColor(rate: number): string {
  if (rate >= 10) return 'success';
  if (rate >= 5) return 'warning';
  return 'danger';
}

function usagePctColor(pct: number): string {
  if (pct >= 100) return 'high';
  if (pct >= 90) return 'medium';
  return 'low';
}

const PRIORITY_CLASS: Record<string, string> = {
  critical: 'badge-critical',
  high: 'badge-high',
  medium: 'badge-medium',
  low: 'badge-low',
};

const DEMAND_LABEL: Record<string, string> = {
  very_high: 'Very High',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

// ---------------------------------------------------------------------------
// CSS (self-contained, no external dependencies)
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
.container { max-width: 1080px; margin: 0 auto; padding: 32px 24px; }

/* Header */
.report-header { background: var(--primary); color: white; padding: 28px 32px; border-radius: 12px; margin-bottom: 28px; }
.report-header h1 { font-size: 22px; font-weight: 700; margin-bottom: 2px; }
.report-header .meta { opacity: 0.75; font-size: 13px; margin-bottom: 20px; }
.hero-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
.hero-card { background: rgba(255,255,255,0.15); border-radius: 8px; padding: 14px 16px; }
.hero-card .value { font-size: 28px; font-weight: 700; }
.hero-card .label { font-size: 11px; opacity: 0.8; text-transform: uppercase; letter-spacing: 0.06em; margin-top: 3px; }
.hero-card .sub { font-size: 12px; opacity: 0.65; margin-top: 2px; }
.hero-card.highlight { background: rgba(255,255,255,0.25); }

/* Sections */
.section { margin-bottom: 24px; }
.section-title { font-size: 16px; font-weight: 600; color: var(--text); margin-bottom: 14px; display: flex; align-items: center; gap: 8px; }
.section-title::before { content: ''; display: block; width: 4px; height: 18px; background: var(--primary); border-radius: 2px; }

/* Cards */
.card { background: var(--card); border: 1px solid var(--border); border-radius: 10px; padding: 20px; }
.card + .card { margin-top: 16px; }
.two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.three-col { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
.card-title { font-size: 13px; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 14px; }

/* Metric rows inside cards */
.metric-row { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid var(--border); }
.metric-row:last-child { border-bottom: none; }
.metric-row .key { font-size: 13px; color: var(--text-muted); }
.metric-row .val { font-size: 15px; font-weight: 600; color: var(--text); }
.metric-row .val.success { color: var(--success); }
.metric-row .val.warning { color: var(--warning); }
.metric-row .val.danger { color: var(--danger); }

/* Tables */
table { width: 100%; border-collapse: collapse; font-size: 13px; }
th { text-align: left; padding: 7px 10px; background: var(--bg); color: var(--text-muted); font-weight: 600; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid var(--border); }
td { padding: 9px 10px; border-bottom: 1px solid var(--border); }
tr:last-child td { border-bottom: none; }

/* Progress bar */
.progress { background: var(--bg); border-radius: 4px; height: 6px; overflow: hidden; margin-top: 3px; }
.progress-fill { height: 100%; border-radius: 4px; }
.progress-fill.low { background: var(--success); }
.progress-fill.medium { background: var(--warning); }
.progress-fill.high { background: var(--danger); }

/* Badges */
.badge { display: inline-block; padding: 2px 7px; border-radius: 9999px; font-size: 11px; font-weight: 600; text-transform: uppercase; }
.badge-paid { background: var(--success-light); color: var(--success); }
.badge-free { background: var(--bg); color: var(--neutral); border: 1px solid var(--border); }
.badge-critical { background: var(--danger-light); color: var(--danger); }
.badge-high { background: var(--warning-light); color: var(--warning); }
.badge-medium { background: #EFF6FF; color: #1D4ED8; }
.badge-low { background: var(--bg); color: var(--neutral); }

/* Alert box */
.alert { border-radius: 8px; padding: 10px 14px; font-size: 13px; margin-bottom: 12px; }
.alert-upgrade { background: var(--warning-light); border: 1px solid #FDE68A; color: #92400E; font-weight: 500; }

/* Sentiment bars */
.sentiment-row { display: flex; align-items: center; gap: 10px; margin-bottom: 9px; }
.sentiment-label { width: 65px; font-size: 12px; color: var(--text-muted); }
.sentiment-bar-wrap { flex: 1; background: var(--bg); border-radius: 4px; height: 18px; overflow: hidden; }
.sentiment-fill { height: 100%; border-radius: 4px; display: flex; align-items: center; padding-left: 8px; font-size: 11px; font-weight: 600; color: white; min-width: 24px; }
.sentiment-fill.positive { background: var(--success); }
.sentiment-fill.neutral  { background: var(--neutral); }
.sentiment-fill.negative { background: var(--danger); }
.sentiment-pct { width: 42px; font-size: 12px; font-weight: 600; text-align: right; }

/* Summary box */
.summary-box { background: var(--primary-light); border-left: 4px solid var(--primary); padding: 14px 18px; border-radius: 0 8px 8px 0; font-size: 14px; line-height: 1.7; margin-bottom: 18px; }

/* Finding items */
.finding { padding: 14px; border: 1px solid var(--border); border-radius: 8px; margin-bottom: 10px; }
.finding:last-child { margin-bottom: 0; }
.finding-header { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
.finding-num { font-size: 12px; color: var(--text-light); font-weight: 600; }
.finding-title { font-weight: 600; font-size: 14px; }
.finding-meta { font-size: 12px; color: var(--text-muted); margin-bottom: 6px; }
.finding-rec { font-size: 13px; background: var(--bg); padding: 7px 10px; border-radius: 6px; margin-top: 7px; }
.finding-quotes { margin-top: 7px; }
.finding-quotes blockquote { font-size: 12px; color: var(--text-muted); font-style: italic; padding: 3px 10px; border-left: 2px solid var(--border); margin-bottom: 3px; }

/* Action items */
.action-group { margin-bottom: 14px; }
.action-group-label { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-muted); margin-bottom: 7px; }
.action-item { display: flex; gap: 7px; font-size: 13px; margin-bottom: 5px; line-height: 1.4; }
.action-item::before { content: '☐'; font-size: 14px; flex-shrink: 0; color: var(--primary); }

/* Empty state */
.empty { text-align: center; padding: 32px; color: var(--text-light); font-size: 13px; }

/* Trend chart */
.trend-chart { display: flex; align-items: flex-end; gap: 4px; height: 80px; padding: 0 4px; }
.trend-bar-wrap { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 3px; min-width: 0; }
.trend-bar { width: 100%; border-radius: 3px 3px 0 0; transition: opacity 0.1s; position: relative; }
.trend-bar:hover::after { content: attr(title); position: absolute; bottom: 105%; left: 50%; transform: translateX(-50%); background: rgba(0,0,0,0.8); color: white; font-size: 11px; padding: 3px 6px; border-radius: 4px; white-space: nowrap; z-index: 10; pointer-events: none; }
.trend-date { font-size: 9px; color: var(--text-light); writing-mode: vertical-rl; transform: rotate(180deg); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-height: 36px; }
.trend-goal-line { border-top: 2px dashed var(--success); position: relative; }
.trend-goal-line::after { content: '10% goal'; position: absolute; right: 4px; top: -14px; font-size: 10px; color: var(--success); font-weight: 600; }
.trend-chart-wrap { position: relative; }
.trend-charts { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.trend-metric-label { font-size: 11px; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 8px; display: flex; justify-content: space-between; }
.trend-metric-label span { font-weight: 400; color: var(--text); font-size: 13px; text-transform: none; letter-spacing: 0; }

/* Churn section */
.exit-reason { padding: 12px 14px; border: 1px solid var(--border); border-radius: 8px; margin-bottom: 8px; }
.exit-reason:last-child { margin-bottom: 0; }
.exit-reason-header { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
.exit-reason-title { font-weight: 600; font-size: 14px; flex: 1; }
.exit-reason-freq { font-size: 12px; color: var(--text-muted); }
.exit-reason-desc { font-size: 13px; color: var(--text-muted); margin-bottom: 6px; }
.exit-reason-fix { font-size: 13px; background: var(--bg); padding: 6px 10px; border-radius: 6px; }
.stat-highlight { background: var(--primary-light); border-radius: 8px; padding: 14px 16px; text-align: center; }
.stat-highlight .value { font-size: 26px; font-weight: 700; color: var(--primary); }
.stat-highlight .label { font-size: 12px; color: var(--text-muted); margin-top: 3px; }
.churn-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 16px; }

/* Satisfaction */
.satisfaction-bars { margin-top: 6px; }
.sat-row { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
.sat-label { width: 20px; font-size: 12px; font-weight: 600; color: var(--text-muted); text-align: right; }
.sat-bar-wrap { flex: 1; background: var(--bg); border-radius: 4px; height: 14px; overflow: hidden; }
.sat-bar { height: 100%; border-radius: 4px; }
.sat-bar.s5 { background: #059669; }
.sat-bar.s4 { background: #10B981; }
.sat-bar.s3 { background: var(--neutral); }
.sat-bar.s2 { background: #F97316; }
.sat-bar.s1 { background: var(--danger); }
.sat-pct { width: 36px; font-size: 11px; font-weight: 600; text-align: right; color: var(--text-muted); }

/* Footer */
footer { text-align: center; padding: 20px; font-size: 11px; color: var(--text-light); border-top: 1px solid var(--border); margin-top: 32px; }

@media (max-width: 700px) {
  .hero-grid, .two-col, .three-col { grid-template-columns: 1fr; }
}
@media print {
  body { background: white; }
  .container { padding: 16px; }
}
`;

// ---------------------------------------------------------------------------
// Section builders
// ---------------------------------------------------------------------------

function heroSection(m: DailyMetrics, convRate: number): string {
  const convClass = conversionColor(convRate);
  return `
<div class="report-header">
  <h1>Daily Analytics Report — ${esc(m.reportDate)}</h1>
  <div class="meta">Generated ${new Date(m.generatedAt).toLocaleString('en-US', { timeZone: 'UTC' })} UTC</div>
  <div class="hero-grid">
    <div class="hero-card">
      <div class="value">${m.userActivity.dau}</div>
      <div class="label">DAU</div>
      <div class="sub">${m.userActivity.newUsers} new · ${m.userActivity.returningUsers} returning</div>
    </div>
    <div class="hero-card">
      <div class="value">${m.diagramActivity.diagramsCreated}</div>
      <div class="label">Diagrams Created</div>
      <div class="sub">${m.diagramActivity.totalConversations} conversations</div>
    </div>
    <div class="hero-card highlight">
      <div class="value">${pct(convRate)}</div>
      <div class="label">Conversion Rate</div>
      <div class="sub">last ${m.conversion.windowDays}d · ${m.conversion.convertedInWindow}/${m.conversion.newUsersInWindow} users</div>
    </div>
    <div class="hero-card">
      <div class="value">${m.creditMetrics.usersAtCreditLimit.length}</div>
      <div class="label">At Credit Limit</div>
      <div class="sub">upgrade candidates</div>
    </div>
  </div>
</div>`;
}

function userActivitySection(m: DailyMetrics): string {
  const { userActivity: ua, diagramActivity: da, conversion: cv } = m;
  return `
<div class="section">
  <div class="section-title">User Activity &amp; Conversion</div>
  <div class="two-col">
    <div class="card">
      <div class="card-title">Today's Activity</div>
      <div class="metric-row"><span class="key">Daily Active Users</span><span class="val">${fmt(ua.dau)}</span></div>
      <div class="metric-row"><span class="key">New Users</span><span class="val">${fmt(ua.newUsers)}</span></div>
      <div class="metric-row"><span class="key">Returning Users</span><span class="val">${fmt(ua.returningUsers)}</span></div>
      <div class="metric-row"><span class="key">Active (last 30d)</span><span class="val">${fmt(ua.totalActiveUsers30d)}</span></div>
    </div>
    <div class="card">
      <div class="card-title">Conversion (last ${cv.windowDays} days)</div>
      <div class="metric-row"><span class="key">New Users in Window</span><span class="val">${fmt(cv.newUsersInWindow)}</span></div>
      <div class="metric-row"><span class="key">Converted to Paid</span><span class="val ${conversionColor(cv.conversionRate)}">${fmt(cv.convertedInWindow)}</span></div>
      <div class="metric-row"><span class="key">Conversion Rate</span><span class="val ${conversionColor(cv.conversionRate)}">${pct(cv.conversionRate)}</span></div>
      <div class="metric-row"><span class="key">Churn Candidates</span><span class="val ${cv.churnCandidates > 0 ? 'warning' : ''}">${fmt(cv.churnCandidates)}</span></div>
    </div>
  </div>
</div>`;
}

function diagramActivitySection(da: DailyMetrics['diagramActivity']): string {
  const retryClass = da.avgRevisionsPerDiagram > 3 ? 'danger' : da.avgRevisionsPerDiagram > 2 ? 'warning' : '';
  const errorClass = da.compilationErrorRate > 20 ? 'danger' : da.compilationErrorRate > 10 ? 'warning' : '';
  return `
<div class="section">
  <div class="section-title">Diagram Health</div>
  <div class="card">
    <div class="three-col" style="gap:0">
      <div style="padding:0 20px 0 0; border-right:1px solid var(--border)">
        <div class="card-title">Volume</div>
        <div class="metric-row"><span class="key">Diagrams Created</span><span class="val">${fmt(da.diagramsCreated)}</span></div>
        <div class="metric-row"><span class="key">Conversations</span><span class="val">${fmt(da.totalConversations)}</span></div>
        <div class="metric-row"><span class="key">Total Revisions</span><span class="val">${fmt(da.totalRevisions)}</span></div>
      </div>
      <div style="padding:0 20px; border-right:1px solid var(--border)">
        <div class="card-title">Satisfaction Proxy</div>
        <div class="metric-row"><span class="key">Avg Revisions/Diagram</span><span class="val ${retryClass}">${fmt(da.avgRevisionsPerDiagram, 1)}</span></div>
        <div class="metric-row"><span class="key">High-Retry Diagrams (>3)</span><span class="val ${da.highRevisionDiagrams > 0 ? 'warning' : ''}">${fmt(da.highRevisionDiagrams)}</span></div>
      </div>
      <div style="padding:0 0 0 20px">
        <div class="card-title">Quality</div>
        <div class="metric-row"><span class="key">Compile Error Rate</span><span class="val ${errorClass}">${pct(da.compilationErrorRate)}</span></div>
      </div>
    </div>
  </div>
</div>`;
}

function creditsSection(cm: DailyMetrics['creditMetrics']): string {
  const topRows = cm.topUsersByCredits.map(
    (u) => `<tr>
      <td>${esc(u.email)}</td>
      <td style="text-align:right;font-weight:600">${fmt(u.creditsUsedToday, 2)}</td>
      <td><span class="badge ${u.isPaid ? 'badge-paid' : 'badge-free'}">${u.isPaid ? 'Paid' : 'Free'}</span></td>
    </tr>`
  );

  const limitRows = cm.usersAtCreditLimit.map(
    (u) => `<tr>
      <td>${esc(u.email)}</td>
      <td>${esc(u.planName ?? 'Free')}</td>
      <td style="min-width:120px">
        <div style="font-size:12px;font-weight:600;${u.creditUsagePct >= 100 ? 'color:var(--danger)' : 'color:var(--warning)'}">${pct(u.creditUsagePct)}</div>
        <div class="progress"><div class="progress-fill ${usagePctColor(u.creditUsagePct)}" style="width:${Math.min(u.creditUsagePct, 100)}%"></div></div>
      </td>
    </tr>`
  );

  return `
<div class="section">
  <div class="section-title">Credits &amp; Upgrade Opportunities</div>
  <div class="two-col">
    <div class="card">
      <div class="card-title">Top Credit Users Today · Total: ${fmt(cm.totalCreditsUsedToday, 2)}</div>
      ${topRows.length > 0
        ? `<table><thead><tr><th>User</th><th style="text-align:right">Credits</th><th>Plan</th></tr></thead><tbody>${topRows.join('')}</tbody></table>`
        : '<div class="empty">No usage today</div>'
      }
    </div>
    <div class="card">
      <div class="card-title">At Credit Limit (≥90%) — Upgrade Candidates</div>
      ${cm.usersAtCreditLimit.length > 0
        ? `${cm.usersAtCreditLimit.some(u => u.creditUsagePct >= 100)
            ? '<div class="alert alert-upgrade">⚠ Some users have hit 100% — they cannot create more diagrams</div>'
            : ''}
           <table><thead><tr><th>User</th><th>Plan</th><th>Usage</th></tr></thead><tbody>${limitRows.join('')}</tbody></table>`
        : '<div class="empty">No users near limit</div>'
      }
    </div>
  </div>
</div>`;
}

function conversionAnalysisSection(run: AnalysisRun): string {
  const { analysis, stats } = run;
  const { positivePct, neutralPct, negativePct, interpretation } = analysis.overallSentiment;

  const bugsHtml = analysis.topBugs.length === 0
    ? '<div class="empty">No bugs identified</div>'
    : analysis.topBugs.map((bug, i) => `
    <div class="finding">
      <div class="finding-header">
        <span class="finding-num">${i + 1}.</span>
        <span class="finding-title">${esc(bug.title)}</span>
        <span class="badge ${PRIORITY_CLASS[bug.priority] ?? 'badge-low'}">${bug.priority}</span>
      </div>
      <div class="finding-meta">${esc(bug.frequency)} · ${esc(bug.userImpact)}</div>
      <div class="finding-rec">${esc(bug.recommendation)}</div>
      ${bug.exampleQuotes.length > 0
        ? `<div class="finding-quotes">${bug.exampleQuotes.map(q => `<blockquote>"${esc(q)}"</blockquote>`).join('')}</div>`
        : ''}
    </div>`).join('');

  const featuresHtml = analysis.topFeatureRequests.length === 0
    ? '<div class="empty">No feature requests identified</div>'
    : analysis.topFeatureRequests.map((feat, i) => `
    <div class="finding">
      <div class="finding-header">
        <span class="finding-num">${i + 1}.</span>
        <span class="finding-title">${esc(feat.title)}</span>
        <span class="badge badge-medium">${DEMAND_LABEL[feat.demand] ?? feat.demand}</span>
      </div>
      <div class="finding-meta">Conversion impact: ${esc(feat.conversionImpact)} · ${esc(feat.userSegment)}</div>
      <div class="finding-rec">${esc(feat.recommendation)}</div>
      ${feat.exampleQuotes.length > 0
        ? `<div class="finding-quotes">${feat.exampleQuotes.map(q => `<blockquote>"${esc(q)}"</blockquote>`).join('')}</div>`
        : ''}
    </div>`).join('');

  const barriersHtml = analysis.conversionBarriers.length === 0
    ? '<div class="empty">No barriers identified</div>'
    : analysis.conversionBarriers.map((b, i) => `
    <div class="finding">
      <div class="finding-header">
        <span class="finding-num">${i + 1}.</span>
        <span class="finding-title">${esc(b.barrier)}</span>
        <span class="badge ${PRIORITY_CLASS[b.impact] ?? 'badge-low'}">${b.impact}</span>
      </div>
      <div class="finding-rec">${esc(b.suggestedFix)}</div>
    </div>`).join('');

  const { immediate, shortTerm, longTerm } = analysis.actionItems;
  const actionsHtml = [
    immediate.length > 0 ? `<div class="action-group"><div class="action-group-label">This Week</div>${immediate.map(a => `<div class="action-item">${esc(a)}</div>`).join('')}</div>` : '',
    shortTerm.length > 0 ? `<div class="action-group"><div class="action-group-label">Next 2–4 Weeks</div>${shortTerm.map(a => `<div class="action-item">${esc(a)}</div>`).join('')}</div>` : '',
    longTerm.length > 0 ? `<div class="action-group"><div class="action-group-label">1–3 Months</div>${longTerm.map(a => `<div class="action-item">${esc(a)}</div>`).join('')}</div>` : '',
  ].join('') || '<div class="empty">No action items</div>';

  // Satisfaction distribution (may not be present in older runs)
  const sat = (analysis as unknown as Record<string, unknown>).satisfactionDistribution as {
    avgScore?: number; delightedPct?: number; disappointedPct?: number;
    topDrivers?: string[]; topDetractors?: string[];
  } | undefined;

  const satHtml = sat && (sat.avgScore ?? 0) > 0 ? `
    <div style="margin-top:14px">
      <div class="card-title" style="margin-bottom:6px">Satisfaction Score — avg ${sat.avgScore?.toFixed(1) ?? '?'}/5 · ${pct(sat.delightedPct ?? 0)} delighted · ${pct(sat.disappointedPct ?? 0)} disappointed</div>
      <div class="satisfaction-bars">
        ${[5,4,3,2,1].map((score) => {
          const total = [positivePct + neutralPct + negativePct, 100].find(v => v > 0) ?? 100;
          // rough distribution from delighted/disappointed pcts
          const barWidth =
            score === 5 ? Math.round((sat.delightedPct ?? 0) * 0.6) :
            score === 4 ? Math.round((sat.delightedPct ?? 0) * 0.4) :
            score === 3 ? Math.round(100 - (sat.delightedPct ?? 0) - (sat.disappointedPct ?? 0)) :
            score === 2 ? Math.round((sat.disappointedPct ?? 0) * 0.6) :
                          Math.round((sat.disappointedPct ?? 0) * 0.4);
          return `<div class="sat-row">
            <div class="sat-label">${score}★</div>
            <div class="sat-bar-wrap"><div class="sat-bar s${score}" style="width:${Math.max(barWidth, barWidth > 0 ? 3 : 0)}%"></div></div>
            <div class="sat-pct">${barWidth}%</div>
          </div>`;
        }).join('')}
      </div>
      ${sat.topDetractors?.length ? `<div style="font-size:12px;color:var(--danger);margin-top:8px">⚠ ${sat.topDetractors.slice(0,2).map(d => esc(d)).join(' · ')}</div>` : ''}
    </div>` : '';

  return `
<div class="section">
  <div class="section-title">Conversion Analysis (AI)</div>

  <div class="summary-box">${esc(analysis.executiveSummary)}</div>

  <div class="two-col" style="margin-bottom:16px">
    <div class="card">
      <div class="card-title">User Sentiment — ${stats.totalConversations} conversations</div>
      <div class="sentiment-row">
        <span class="sentiment-label">Positive</span>
        <div class="sentiment-bar-wrap"><div class="sentiment-fill positive" style="width:${positivePct}%">${positivePct > 15 ? pct(positivePct) : ''}</div></div>
        <span class="sentiment-pct">${pct(positivePct)}</span>
      </div>
      <div class="sentiment-row">
        <span class="sentiment-label">Neutral</span>
        <div class="sentiment-bar-wrap"><div class="sentiment-fill neutral" style="width:${neutralPct}%">${neutralPct > 15 ? pct(neutralPct) : ''}</div></div>
        <span class="sentiment-pct">${pct(neutralPct)}</span>
      </div>
      <div class="sentiment-row">
        <span class="sentiment-label">Negative</span>
        <div class="sentiment-bar-wrap"><div class="sentiment-fill negative" style="width:${negativePct}%">${negativePct > 15 ? pct(negativePct) : ''}</div></div>
        <span class="sentiment-pct">${pct(negativePct)}</span>
      </div>
      <div style="font-size:12px;color:var(--text-muted);margin-top:10px">${esc(interpretation)}</div>
      ${satHtml}
    </div>
    <div class="card">
      <div class="card-title">Free User Stats</div>
      <div class="metric-row"><span class="key">Free Users</span><span class="val">${fmt(stats.totalFreeUsers)}</span></div>
      <div class="metric-row"><span class="key">Paid Users Active</span><span class="val">${fmt(stats.totalPaidUsers)}</span></div>
      <div class="metric-row"><span class="key">Error Rate</span><span class="val ${stats.errorRate > 20 ? 'danger' : stats.errorRate > 10 ? 'warning' : ''}">${pct(stats.errorRate)}</span></div>
      <div class="metric-row"><span class="key">Credit Pressure (≥90%)</span><span class="val">${pct(stats.creditPressurePct)}</span></div>
      <div class="metric-row"><span class="key">One-time Users</span><span class="val">${pct(stats.oneTimeUserRate)}</span></div>
      <div class="metric-row"><span class="key">Avg Conv / Free User</span><span class="val">${fmt(stats.avgConversationsPerFreeUser, 1)}</span></div>
      <div class="metric-row"><span class="key">Engagement Ratio</span><span class="val">${fmt(stats.freeToPaydEngagementRatio, 2)}×</span></div>
    </div>
  </div>

  <div class="two-col" style="margin-bottom:16px">
    <div class="card">
      <div class="card-title">Top Bugs to Fix</div>
      ${bugsHtml}
    </div>
    <div class="card">
      <div class="card-title">Top Feature Requests</div>
      ${featuresHtml}
    </div>
  </div>

  <div class="two-col">
    <div class="card">
      <div class="card-title">Conversion Barriers</div>
      ${barriersHtml}
    </div>
    <div class="card">
      <div class="card-title">Action Items</div>
      ${actionsHtml}
    </div>
  </div>
</div>`;
}

function trendSection(trendData: TrendPoint[]): string {
  if (trendData.length < 2) return '';

  function renderBars(
    points: TrendPoint[],
    getValue: (p: TrendPoint) => number,
    color: string,
    goalPct?: number
  ): string {
    const values = points.map(getValue);
    const max = Math.max(...values, goalPct ?? 0, 0.001);

    const bars = points.map((p) => {
      const v = getValue(p);
      const heightPct = Math.max((v / max) * 100, 2);
      const shortDate = p.date.slice(5); // MM-DD
      return `<div class="trend-bar-wrap">
        <div class="trend-bar" style="height:${heightPct}%;background:${color}" title="${p.date}: ${v.toFixed(v < 10 ? 1 : 0)}"></div>
        <div class="trend-date">${shortDate}</div>
      </div>`;
    }).join('');

    const goalLine = goalPct !== undefined
      ? `<div class="trend-goal-line" style="position:absolute;top:${100 - (goalPct / max) * 100}%;left:0;right:0"></div>`
      : '';

    return `<div class="trend-chart-wrap" style="position:relative"><div class="trend-chart">${bars}</div>${goalLine}</div>`;
  }

  const latest = trendData[trendData.length - 1];
  const prev = trendData[trendData.length - 2];

  function delta(curr: number, last: number, lowerIsBetter = false): string {
    const d = curr - last;
    if (Math.abs(d) < 0.05) return '';
    const sign = d > 0 ? '+' : '';
    const isGood = lowerIsBetter ? d < 0 : d > 0;
    const color = isGood ? 'var(--success)' : 'var(--danger)';
    return ` <span style="color:${color};font-size:11px">${sign}${d.toFixed(1)}</span>`;
  }

  return `
<div class="section">
  <div class="section-title">30-Day Trends</div>
  <div class="card">
    <div class="trend-charts">
      <div>
        <div class="trend-metric-label">Conversion Rate (%) <span>${latest.conversionRate.toFixed(1)}%${delta(latest.conversionRate, prev.conversionRate)}</span></div>
        ${renderBars(trendData, (p) => p.conversionRate, 'var(--primary)', 10)}
      </div>
      <div>
        <div class="trend-metric-label">Daily Active Users <span>${latest.dau}${delta(latest.dau, prev.dau)}</span></div>
        ${renderBars(trendData, (p) => p.dau, '#7C3AED')}
      </div>
      <div>
        <div class="trend-metric-label">At Credit Limit <span>${latest.atCreditLimit}${delta(latest.atCreditLimit, prev.atCreditLimit)}</span></div>
        ${renderBars(trendData, (p) => p.atCreditLimit, 'var(--warning)')}
      </div>
      <div>
        <div class="trend-metric-label">Churn Candidates <span>${latest.churnCandidates}${delta(latest.churnCandidates, prev.churnCandidates, true)}</span></div>
        ${renderBars(trendData, (p) => p.churnCandidates, 'var(--danger)')}
      </div>
    </div>
  </div>
</div>`;
}

function churnSection(run: ChurnAnalysisRun): string {
  const { synthesis: s } = run;

  const exitReasonsHtml = s.topExitReasons.length === 0
    ? '<div class="empty">No exit reasons identified</div>'
    : s.topExitReasons.map((r, i) => `
    <div class="exit-reason">
      <div class="exit-reason-header">
        <span class="finding-num">${i + 1}.</span>
        <span class="exit-reason-title">${esc(r.reason)}</span>
        <span class="exit-reason-freq">${esc(r.frequency)}</span>
      </div>
      <div class="exit-reason-desc">${esc(r.description)}</div>
      <div class="exit-reason-fix">→ ${esc(r.recommendation)}</div>
    </div>`).join('');

  const actionItemsHtml = s.actionItems.length === 0
    ? '<div class="empty">No action items</div>'
    : s.actionItems.map((a) => `
    <div class="action-item">
      <span class="badge ${a.impact === 'high' ? 'badge-critical' : a.impact === 'medium' ? 'badge-medium' : 'badge-low'}" style="flex-shrink:0;margin-top:1px">${a.impact}</span>
      ${esc(a.action)}
    </div>`).join('');

  const failuresHtml = s.failurePatterns.length > 0
    ? s.failurePatterns.map((f) => `<div class="action-item">${esc(f)}</div>`).join('')
    : '<div class="empty">No patterns identified</div>';

  const successColor = s.diagramSuccessRate >= 70 ? 'var(--success)' : s.diagramSuccessRate >= 50 ? 'var(--warning)' : 'var(--danger)';
  const wowColor = s.wowMomentRate >= 50 ? 'var(--danger)' : s.wowMomentRate >= 30 ? 'var(--warning)' : 'var(--success)';

  return `
<div class="section">
  <div class="section-title">First-Session Churn Analysis</div>
  <div class="summary-box">${esc(s.executiveSummary)}</div>

  <div class="churn-stats">
    <div class="stat-highlight">
      <div class="value" style="color:${successColor}">${s.diagramSuccessRate.toFixed(0)}%</div>
      <div class="label">Diagram Success Rate</div>
    </div>
    <div class="stat-highlight">
      <div class="value" style="color:${wowColor}">${s.wowMomentRate.toFixed(0)}%</div>
      <div class="label">Wow-Moment Misses</div>
    </div>
    <div class="stat-highlight">
      <div class="value">${run.totalUsersAnalyzed}</div>
      <div class="label">Churned Users Analyzed</div>
    </div>
  </div>

  <div class="two-col" style="margin-bottom:16px">
    <div class="card">
      <div class="card-title">Why Users Don't Return</div>
      ${exitReasonsHtml}
    </div>
    <div class="card">
      <div class="card-title">Failure Patterns</div>
      ${failuresHtml}
      <div style="margin-top:16px">
        <div class="card-title">Action Items</div>
        ${actionItemsHtml}
      </div>
    </div>
  </div>
</div>`;
}

function noChurnSection(): string {
  return `
<div class="section">
  <div class="section-title">First-Session Churn Analysis</div>
  <div class="card"><div class="empty">No churn analysis available.<br>Run <code>npm run analyze:churn</code> to generate it.</div></div>
</div>`;
}

function noAnalysisSection(): string {
  return `
<div class="section">
  <div class="section-title">Conversion Analysis (AI)</div>
  <div class="card"><div class="empty">No conversation analysis available for this date.<br>Run <code>npm run analyze:conversion -- --date ${new Date().toISOString().split('T')[0]}</code> to generate it.</div></div>
</div>`;
}

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------

export function generateCombinedHtml(
  metrics: DailyMetrics,
  analysisRun: AnalysisRun | null,
  churnRun: ChurnAnalysisRun | null = null,
  trendData: TrendPoint[] = [],
): string {
  const convRate = metrics.conversion.conversionRate;

  const sections = [
    heroSection(metrics, convRate),
    trendData.length >= 2 ? trendSection(trendData) : '',
    userActivitySection(metrics),
    diagramActivitySection(metrics.diagramActivity),
    creditsSection(metrics.creditMetrics),
    analysisRun ? conversionAnalysisSection(analysisRun) : noAnalysisSection(),
    churnRun ? churnSection(churnRun) : noChurnSection(),
  ].filter(Boolean).join('\n');

  const modelInfo = analysisRun
    ? `Model: ${esc(analysisRun.metadata.modelUsed)} · ${analysisRun.metadata.conversationsSampled} conversations sampled`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Daily Analytics — ${esc(metrics.reportDate)}</title>
<style>${CSS}</style>
</head>
<body>
<div class="container">
${sections}
</div>
<footer>
  Generated ${new Date(metrics.generatedAt).toLocaleString('en-US', { timeZone: 'UTC' })} UTC
  ${modelInfo ? ' · ' + modelInfo : ''}
</footer>
</body>
</html>`;
}
