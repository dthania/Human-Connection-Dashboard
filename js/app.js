/* ═══════════════════════════════════════════════════════════════
   Human Connection Observatory — app.js
   Pure Vanilla JS · Local Storage · No frameworks
   ═══════════════════════════════════════════════════════════════ */

'use strict';

/* ── CONSTANTS & CONFIG ──────────────────────────────────────── */
const LS_KEYS = {
  name:       'hco_observer_name',
  theme:      'hco_theme',
  memories:   'hco_memories',
  lastScore:  'hco_last_score',
  lastStrength: 'hco_last_strength',
};

const DEFAULT_NAME = 'Tania';
const DEFAULT_SUBJECT = 'Andrew Mettesen';

const QUOTES = [
  'Every meaningful connection leaves traces.',
  'Some forces are invisible, yet undeniable.',
  'The strongest influences are often unseen.',
  'Distance affects gravity, but rarely determines significance.',
  'Human relationships remain one of the most fascinating mysteries.',
  'The connection cannot be directly observed, only inferred.',
  'To study another person is to study an entire universe.',
  'Proximity is not presence. Presence is not proximity.',
  'Shared questions bind more deeply than shared answers.',
  'What cannot be measured can still be known.',
  'Evidence accumulates even in silence.',
  'The orbit of affection defies the inverse-square law.',
];

let currentQuoteIndex = Math.floor(Math.random() * QUOTES.length);

/* ── STATE ───────────────────────────────────────────────────── */
const state = {
  memories:     [],
  sortOrder:    'newest',
  editIndex:    -1,
  lastScore:    null,
  lastStrength: null,
};

/* ── LOCAL STORAGE HELPERS ───────────────────────────────────── */
const ls = {
  get(key, fallback = null) {
    try {
      const val = localStorage.getItem(key);
      return val !== null ? JSON.parse(val) : fallback;
    } catch { return fallback; }
  },
  set(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  },
};

/* ── DOM HELPERS ─────────────────────────────────────────────── */
const $ = (id) => document.getElementById(id);
const $$ = (sel, ctx = document) => ctx.querySelectorAll(sel);

function setText(id, text) {
  const el = $(id);
  if (el) el.textContent = text;
}

function setHidden(id, hidden) {
  const el = $(id);
  if (el) el.hidden = hidden;
}

/* ── TOAST NOTIFICATION ──────────────────────────────────────── */
let toastTimer = null;

function showToast(message, type = 'success', duration = 3000) {
  const toast = $('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.className = `toast toast--${type} toast--visible`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('toast--visible');
  }, duration);
}

/* ── THEME ───────────────────────────────────────────────────── */
function initTheme() {
  const saved = ls.get(LS_KEYS.theme, 'dark');
  applyTheme(saved);
}

function applyTheme(mode) {
  document.documentElement.setAttribute('data-theme', mode);
  ls.set(LS_KEYS.theme, mode);
  const icon  = document.querySelector('.theme-icon');
  const label = document.querySelector('.theme-label');
  if (mode === 'light') {
    if (icon)  icon.textContent  = '☀️';
    if (label) label.textContent = 'Laboratory';
  } else {
    if (icon)  icon.textContent  = '🌙';
    if (label) label.textContent = 'Observatory';
  }
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'dark';
  applyTheme(current === 'dark' ? 'light' : 'dark');
}

/* ── NAVIGATION ──────────────────────────────────────────────── */
function initNav() {
  // All nav buttons (desktop + mobile)
  $$('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const section = btn.dataset.section;
      if (section) navigateTo(section);
    });
  });

  // Mobile menu
  const menuBtn = $('mobileMenuBtn');
  const mobileNav = $('mobileNav');
  if (menuBtn && mobileNav) {
    menuBtn.addEventListener('click', () => {
      const isOpen = mobileNav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(isOpen));
      mobileNav.setAttribute('aria-hidden', String(!isOpen));
    });
  }
}

function navigateTo(sectionId) {
  // Hide all sections
  $$('.section').forEach((s) => {
    s.classList.remove('active');
    s.hidden = true;
  });

  // Show target
  const target = $(`section-${sectionId}`);
  if (target) {
    target.hidden = false;
    // Force reflow then add active
    requestAnimationFrame(() => target.classList.add('active'));
  }

  // Update nav buttons
  $$('.nav-btn').forEach((btn) => {
    const isActive = btn.dataset.section === sectionId;
    btn.classList.toggle('active', isActive);
    if (isActive) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  });

  // Close mobile nav
  const mobileNav = $('mobileNav');
  if (mobileNav) {
    mobileNav.classList.remove('open');
    mobileNav.setAttribute('aria-hidden', 'true');
    const menuBtn = $('mobileMenuBtn');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
  }

  // Refresh content for specific sections
  if (sectionId === 'timeline') renderTimeline();
  if (sectionId === 'archive') renderMemories();
  if (sectionId === 'dashboard') updateStats();
}

/* ── CLOCK & GREETING ────────────────────────────────────────── */
function getGreeting(hour) {
  if (hour >= 5  && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  if (hour >= 17 && hour < 21) return 'Good evening';
  return 'Good night';
}

function formatDate(date) {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year:    'numeric',
    month:   'long',
    day:     'numeric',
  }).toUpperCase();
}

function padTwo(n) {
  return String(n).padStart(2, '0');
}

function updateClock() {
  const now  = new Date();
  const h    = now.getHours();
  const m    = now.getMinutes();
  const s    = now.getSeconds();
  const time = `${padTwo(h)}:${padTwo(m)}:${padTwo(s)}`;

  setText('clockTime', time);
  setText('clockDate', formatDate(now));

  const greeting = getGreeting(h);
  setText('clockGreeting', greeting);

  // Update hero greeting
  const observerName = ls.get(LS_KEYS.name, DEFAULT_NAME);
  setText('heroGreeting', `${greeting},`);
  setText('heroName', observerName);
}

function initClock() {
  updateClock();
  setInterval(updateClock, 1000);
}

/* ── OBSERVER NAME ───────────────────────────────────────────── */
function initNameFeature() {
  const saved = ls.get(LS_KEYS.name, DEFAULT_NAME);
  renderName(saved);

  const saveBtn = $('saveNameBtn');
  const input   = $('nameInput');

  if (saveBtn && input) {
    saveBtn.addEventListener('click', saveName);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') saveName();
    });
  }
}

function renderName(name) {
  setText('nameDisplay', name);
  // Also update hero
  const now = new Date();
  const greeting = getGreeting(now.getHours());
  setText('heroGreeting', `${greeting},`);
  setText('heroName', name);
}

function saveName() {
  const input = $('nameInput');
  const val   = input ? input.value.trim() : '';

  if (!val) {
    showToast('Please enter a name before saving.', 'warning');
    return;
  }

  ls.set(LS_KEYS.name, val);
  renderName(val);

  const confirmation = $('nameConfirmation');
  if (confirmation) {
    confirmation.textContent = `Observer identity updated.`;
    setTimeout(() => { confirmation.textContent = ''; }, 3000);
  }

  if (input) input.value = '';
  showToast(`Welcome, ${val}.`, 'success');
}

/* ── QUOTES ──────────────────────────────────────────────────── */
function initQuotes() {
  showQuote(currentQuoteIndex);
  const btn = $('quoteRefresh');
  if (btn) {
    btn.addEventListener('click', nextQuote);
  }
}

function showQuote(index) {
  const el = $('quoteText');
  if (!el) return;
  el.style.opacity = '0';
  el.style.transform = 'translateY(8px)';
  setTimeout(() => {
    el.textContent = QUOTES[index];
    el.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
    el.style.opacity = '1';
    el.style.transform = 'translateY(0)';
  }, 200);
}

function nextQuote() {
  currentQuoteIndex = (currentQuoteIndex + 1) % QUOTES.length;
  showQuote(currentQuoteIndex);
}

/* ── STATS ───────────────────────────────────────────────────── */
function updateStats() {
  setText('statMemories', state.memories.length);
  setText('statScore',    state.lastScore    !== null ? state.lastScore    : '—');
  setText('statStrength', state.lastStrength !== null ? state.lastStrength : '—');
}

/* ── ANALYZER ────────────────────────────────────────────────── */
function initAnalyzer() {
  const form = $('analyzerForm');
  if (!form) return;

  // Live range updates
  const trustRange   = $('trustLevel');
  const supportRange = $('emotionalSupport');

  if (trustRange) {
    trustRange.addEventListener('input', () => {
      setText('trustDisplay', trustRange.value);
      trustRange.setAttribute('aria-valuenow', trustRange.value);
    });
  }

  if (supportRange) {
    supportRange.addEventListener('input', () => {
      setText('supportDisplay', supportRange.value);
      supportRange.setAttribute('aria-valuenow', supportRange.value);
    });
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    runAnalysis();
  });

  const resetBtn = $('resetFormBtn');
  if (resetBtn) {
    resetBtn.addEventListener('click', resetAnalyzer);
  }
}

function calcConnectionScore(conversations, trust, support, distance) {
  // Symbolic model: (C × T × E) ÷ distance_factor
  // distance_factor = log10(distance + 1) to avoid division by zero and dampen large distances
  const distanceFactor = Math.log10(distance + 1);
  if (distanceFactor === 0) return 0;
  return (conversations * trust * support) / distanceFactor;
}

function getStrength(score) {
  if (score < 50)   return { label: 'Weak',        cls: 'weak',        pct: Math.min(score / 50 * 25, 25) };
  if (score < 200)  return { label: 'Moderate',    cls: 'moderate',    pct: 25 + ((score - 50)  / 150 * 25) };
  if (score < 600)  return { label: 'Strong',      cls: 'strong',      pct: 50 + ((score - 200) / 400 * 25) };
  return               { label: 'Exceptional',  cls: 'exceptional', pct: Math.min(75 + ((score - 600) / 400 * 25), 100) };
}

function runAnalysis() {
  const name         = ($('personName').value || '').trim();
  const conversations = parseFloat($('conversations').value) || 0;
  const trust        = parseFloat($('trustLevel').value) || 5;
  const support      = parseFloat($('emotionalSupport').value) || 5;
  const distance     = parseFloat($('distance').value) || 1;
  const interests    = ($('sharedInterests').value || '').trim();

  if (!name) {
    showToast('Please enter a research subject name.', 'warning');
    $('personName').focus();
    return;
  }

  const score    = calcConnectionScore(conversations, trust, support, distance);
  const scoreStr = score.toFixed(2);
  const strength = getStrength(score);

  // Persist
  state.lastScore    = scoreStr;
  state.lastStrength = strength.label;
  ls.set(LS_KEYS.lastScore,    scoreStr);
  ls.set(LS_KEYS.lastStrength, strength.label);

  // Show results
  setHidden('resultsEmpty',   true);
  setHidden('resultsContent', false);
  setText('resultsBadge',  'ANALYSIS COMPLETE');
  setText('scoreSubject',  name);
  setText('scoreValue',    scoreStr);

  // Gauge
  const fill = $('gaugeFill');
  const glow = $('gaugeGlow');
  if (fill) {
    fill.style.width = `${strength.pct}%`;
    // Color gradient based on strength
    const colors = {
      weak:        'linear-gradient(90deg, #e5504a, #e5a93a)',
      moderate:    'linear-gradient(90deg, #e5a93a, #4a9eff)',
      strong:      'linear-gradient(90deg, #4a9eff, #3ecfa0)',
      exceptional: 'linear-gradient(90deg, #3ecfa0, #7eb8f7)',
    };
    fill.style.background = colors[strength.cls];
    if (glow) glow.style.background = colors[strength.cls];
  }

  // Strength badge
  const badge = $('strengthBadge');
  if (badge) {
    badge.textContent = strength.label;
    badge.className = `strength-badge strength-badge--${strength.cls}`;
  }

  // Interests
  if (interests) {
    setHidden('interestsDisplay', false);
    const tagsContainer = $('interestsTags');
    if (tagsContainer) {
      tagsContainer.innerHTML = interests
        .split(',')
        .map((i) => i.trim())
        .filter(Boolean)
        .map((i) => `<span class="interest-tag">${escapeHtml(i)}</span>`)
        .join('');
    }
  } else {
    setHidden('interestsDisplay', true);
  }

  // Formula breakdown
  const distFactor = Math.log10(distance + 1).toFixed(2);
  setText('fConv',    conversations);
  setText('fTrust',   trust);
  setText('fSupport', support);
  setText('fDist',    distFactor);

  // Generate report
  generateReport({ name, conversations, trust, support, distance, interests, score, strength });

  // Update dashboard stats
  updateStats();

  showToast(`Analysis complete — ${name}: ${strength.label}`, 'success');
}

function resetAnalyzer() {
  $('personName').value       = 'Andrew Mettesen';
  $('conversations').value    = '35';
  $('trustLevel').value       = '9';
  $('emotionalSupport').value = '8';
  $('distance').value         = '12000';
  $('sharedInterests').value  = 'Books, Christianity, Philosophy, Physics';
  setText('trustDisplay',   '9');
  setText('supportDisplay', '8');

  setHidden('resultsEmpty',   false);
  setHidden('resultsContent', true);
  setHidden('reportPanel',    true);
  setText('resultsBadge', 'AWAITING DATA');

  showToast('Parameters reset to defaults.', 'success');
}

/* ── REPORT GENERATION ───────────────────────────────────────── */
const REPORT_TEMPLATES = {
  weak: {
    intro: (name) => `Initial field observations regarding ${name} suggest limited measurable resonance at this stage. The data, while sparse, is not without significance.`,
    observations: [
      'Distance may be compressing observable signal.',
      'Interaction frequency remains below threshold for strong inference.',
      'Early indicators should not be dismissed — weak gravitational fields still curve spacetime.',
    ],
    conclusion: `Even at minimal strength, the connection registers as real. A weak gravitational field still bends light. Begin gathering more data before drawing conclusions. Further observation is recommended.`,
  },
  moderate: {
    intro: (name) => `Field data on ${name} reveals a connection of moderate but notable character. The force is measurable. The evidence is accumulating.`,
    observations: [
      'Interaction patterns suggest consistent engagement over time.',
      'Shared intellectual territory has been charted.',
      'Emotional resonance is present and detectable.',
      'Distance is a variable, not a verdict.',
    ],
    conclusion: `A moderate connection is not a minor one. Many of the most enduring forces in nature begin this way — consistent, quiet, and persistent. The data recommends continued observation and deeper inquiry.`,
  },
  strong: {
    intro: (name) => `The field analysis of ${name} has returned compelling results. A strong connection force has been detected and confirmed across multiple data streams.`,
    observations: [
      'Meaningful interaction persists despite geographical separation.',
      'Shared intellectual interests continue to generate sustained engagement.',
      'Emotional resonance remains measurable and robust.',
      'Trust has been established as a structural element, not merely a variable.',
      'The connection exhibits properties consistent with a stable gravitational relationship.',
    ],
    conclusion: `The connection cannot be directly observed. However, consistent evidence suggests the presence of an invisible force — one that bends the trajectory of both parties toward each other. Further observation not merely recommended, but warranted.`,
  },
  exceptional: {
    intro: (name) => `Remarkable findings. The relational analysis of ${name} has exceeded projected parameters across every measured dimension. This is rare data.`,
    observations: [
      'The force persists — and appears to strengthen — across great distance.',
      'Shared philosophical and intellectual territory creates a uniquely resilient bond.',
      'Emotional support operates as a constant, not a variable.',
      'Trust levels indicate a foundational rather than transactional relationship.',
      'Multiple independent indicators converge on the same conclusion.',
      'This connection exhibits the gravitational signature of something irreversible.',
    ],
    conclusion: `Some connections rewrite the observer's understanding of what is possible. This is one of them. The data is clear. The force is real. What cannot be seen can still be known — and what is known here is extraordinary. This field station recommends the highest level of continued attention.`,
  },
};

function generateReport({ name, conversations, trust, support, distance, interests, score, strength }) {
  const template = REPORT_TEMPLATES[strength.cls];
  if (!template) return;

  const now       = new Date();
  const dateStr   = now.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }).toUpperCase();
  const interestList = interests
    ? interests.split(',').map((i) => i.trim()).filter(Boolean)
    : [];

  let html = `
    <h3>Human Connection Field Report</h3>
    <div class="report-section">
      <div class="report-section-title">Subject</div>
      <div class="report-observation">
        <span class="report-observation-dot">◎</span>
        <span><strong>${escapeHtml(name)}</strong> &mdash; ${escapeHtml(template.intro(name))}</span>
      </div>
    </div>
    <div class="report-section">
      <div class="report-section-title">Observations</div>
  `;

  template.observations.forEach((obs) => {
    html += `
      <div class="report-observation">
        <span class="report-observation-dot">◎</span>
        <span>${obs}</span>
      </div>
    `;
  });

  if (interestList.length > 0) {
    html += `
      <div class="report-observation">
        <span class="report-observation-dot">◎</span>
        <span>Shared resonances identified: <em>${escapeHtml(interestList.join(', '))}</em>. Each represents a thread in the fabric of mutual understanding.</span>
      </div>
    `;
  }

  html += `
    </div>
    <div class="report-section">
      <div class="report-section-title">Conclusion</div>
      <div class="report-conclusion">${template.conclusion}</div>
    </div>
    <div class="report-section">
      <div class="report-section-title">Metrics</div>
      <div class="report-observation">
        <span class="report-observation-dot">◎</span>
        <span>Connection Score: <strong>${parseFloat(score).toFixed(2)}</strong> units &nbsp;·&nbsp; Classification: <strong>${strength.label}</strong> &nbsp;·&nbsp; Interactions: <strong>${conversations}</strong> &nbsp;·&nbsp; Separation: <strong>${distance.toLocaleString()} km</strong></span>
      </div>
    </div>
  `;

  const reportContent = $('reportContent');
  if (reportContent) reportContent.innerHTML = html;

  setText('reportDate', dateStr);
  setHidden('reportPanel', false);
}

/* ── MEMORY ARCHIVE ──────────────────────────────────────────── */
function initMemoryArchive() {
  // Set today's date as default
  const dateInput = $('memDate');
  if (dateInput) {
    dateInput.value = new Date().toISOString().split('T')[0];
  }

  const form = $('memoryForm');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      saveMemory();
    });
  }

  const cancelBtn = $('cancelEditBtn');
  if (cancelBtn) {
    cancelBtn.addEventListener('click', cancelEdit);
  }

  renderMemories();
}

function loadMemories() {
  state.memories = ls.get(LS_KEYS.memories, []);
}

function saveMemory() {
  const title = ($('memTitle').value || '').trim();
  const desc  = ($('memDescription').value || '').trim();
  const date  = ($('memDate').value || '').trim();
  const idx   = parseInt($('editIndex').value, 10);
  const validation = $('memValidation');

  // Validation
  if (!title) {
    if (validation) validation.textContent = 'Please provide an observation title.';
    $('memTitle').focus();
    return;
  }
  if (!desc) {
    if (validation) validation.textContent = 'Please provide field notes for this observation.';
    $('memDescription').focus();
    return;
  }
  if (!date) {
    if (validation) validation.textContent = 'Please select a date.';
    $('memDate').focus();
    return;
  }

  // Duplicate title check (skip if editing same entry)
  const duplicate = state.memories.findIndex(
    (m, i) => m.title.toLowerCase() === title.toLowerCase() && i !== idx
  );
  if (duplicate !== -1) {
    if (validation) {
      validation.textContent = `An observation titled "${title}" already exists. Each memory must have a unique title.`;
    }
    $('memTitle').focus();
    return;
  }

  if (validation) validation.textContent = '';

  const memory = { title, description: desc, date };

  if (idx === -1) {
    // New memory
    state.memories.push(memory);
    showToast(`Memory archived: "${title}"`, 'success');
  } else {
    // Edit existing
    state.memories[idx] = memory;
    showToast(`Memory updated: "${title}"`, 'success');
    cancelEdit();
  }

  ls.set(LS_KEYS.memories, state.memories);
  resetMemoryForm();
  renderMemories();
  updateStats();
}

function resetMemoryForm() {
  $('memTitle').value       = '';
  $('memDescription').value = '';
  $('memDate').value        = new Date().toISOString().split('T')[0];
  $('editIndex').value      = '-1';
}

function editMemory(index) {
  const memory = state.memories[index];
  if (!memory) return;

  $('memTitle').value       = memory.title;
  $('memDescription').value = memory.description;
  $('memDate').value        = memory.date;
  $('editIndex').value      = String(index);

  setText('memoryFormLabel',  'Edit Observation');
  setText('memSubmitLabel',   'Update Memory');
  setHidden('cancelEditBtn', false);

  const formPanel = document.querySelector('.memory-form-panel');
  if (formPanel) formPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function cancelEdit() {
  resetMemoryForm();
  setText('memoryFormLabel', 'Record New Observation');
  setText('memSubmitLabel',  'Archive Memory');
  setHidden('cancelEditBtn', true);
  const validation = $('memValidation');
  if (validation) validation.textContent = '';
}

function deleteMemory(index) {
  const memory = state.memories[index];
  if (!memory) return;
  if (!confirm(`Remove observation "${memory.title}"?\n\nThis action cannot be undone.`)) return;

  state.memories.splice(index, 1);
  ls.set(LS_KEYS.memories, state.memories);
  renderMemories();
  updateStats();
  showToast('Observation removed from archive.', 'success');
}

function renderMemories() {
  const list    = $('memoriesList');
  const empty   = $('memoriesEmpty');
  const counter = $('memoriesCount');

  if (!list) return;

  const count = state.memories.length;
  if (counter) counter.textContent = `${count} ${count === 1 ? 'entry' : 'entries'}`;

  if (count === 0) {
    setHidden('memoriesEmpty', false);
    list.innerHTML = '';
    return;
  }

  setHidden('memoriesEmpty', true);

  list.innerHTML = state.memories
    .map((m, i) => `
      <li class="memory-item" data-index="${i}">
        <div class="memory-item-header">
          <div class="memory-item-title">${escapeHtml(m.title)}</div>
          <div class="memory-item-actions">
            <button class="memory-btn memory-btn--edit" onclick="editMemory(${i})" aria-label="Edit memory: ${escapeHtml(m.title)}">Edit</button>
            <button class="memory-btn memory-btn--delete" onclick="deleteMemory(${i})" aria-label="Delete memory: ${escapeHtml(m.title)}">Delete</button>
          </div>
        </div>
        <div class="memory-item-date">${formatDisplayDate(m.date)}</div>
        <div class="memory-item-desc">${escapeHtml(m.description)}</div>
      </li>
    `)
    .join('');
}

/* ── TIMELINE ────────────────────────────────────────────────── */
function initTimeline() {
  const newestBtn = $('sortNewest');
  const oldestBtn = $('sortOldest');

  if (newestBtn) {
    newestBtn.addEventListener('click', () => {
      state.sortOrder = 'newest';
      newestBtn.classList.add('active');
      newestBtn.setAttribute('aria-pressed', 'true');
      oldestBtn.classList.remove('active');
      oldestBtn.setAttribute('aria-pressed', 'false');
      renderTimeline();
    });
  }

  if (oldestBtn) {
    oldestBtn.addEventListener('click', () => {
      state.sortOrder = 'oldest';
      oldestBtn.classList.add('active');
      oldestBtn.setAttribute('aria-pressed', 'true');
      newestBtn.classList.remove('active');
      newestBtn.setAttribute('aria-pressed', 'false');
      renderTimeline();
    });
  }
}

function renderTimeline() {
  const container = $('timelineContainer');
  const empty     = $('timelineEmpty');
  if (!container) return;

  if (state.memories.length === 0) {
    setHidden('timelineEmpty', false);
    container.innerHTML = '';
    return;
  }

  setHidden('timelineEmpty', true);

  // Sort memories
  const sorted = [...state.memories].sort((a, b) => {
    const da = new Date(a.date);
    const db = new Date(b.date);
    return state.sortOrder === 'newest' ? db - da : da - db;
  });

  // Group by month-year
  const groups = {};
  sorted.forEach((m) => {
    const d     = new Date(m.date + 'T00:00:00'); // Avoid timezone shift
    const key   = d.toLocaleDateString('en-US', { year: 'numeric', month: 'long' });
    if (!groups[key]) groups[key] = [];
    groups[key].push(m);
  });

  container.innerHTML = Object.entries(groups)
    .map(([monthLabel, memories]) => `
      <div class="timeline-group" role="listitem">
        <div class="timeline-month-label">${monthLabel}</div>
        ${memories.map((m) => `
          <div class="timeline-item">
            <div class="timeline-item-title">${escapeHtml(m.title)}</div>
            <div class="timeline-item-date">${formatDisplayDate(m.date)}</div>
            <div class="timeline-item-desc">${escapeHtml(m.description)}</div>
          </div>
        `).join('')}
      </div>
    `)
    .join('');
}

/* ── DATE FORMATTING ─────────────────────────────────────────── */
function formatDisplayDate(dateStr) {
  if (!dateStr) return '—';
  // Parse as local date to avoid timezone shifts
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
  return d.toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  }).toUpperCase();
}

/* ── SECURITY: HTML ESCAPING ─────────────────────────────────── */
function escapeHtml(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/* ── SEED DEMO MEMORIES (first visit) ───────────────────────── */
function seedDemoMemories() {
  if (state.memories.length > 0) return; // Don't seed if data exists

  const demos = [
    {
      title: 'Shared Psalms',
      description: 'Received encouraging Bible verses during a difficult week. The kindness of sharing scripture across thousands of miles left a measurable trace.',
      date: '2026-06-01',
    },
    {
      title: 'Gravity Conversation',
      description: 'Discussed the relationship between invisible forces and human connection. The parallel between gravitational pull and relational pull became a recurring research theme.',
      date: '2026-06-15',
    },
  ];

  state.memories = demos;
  ls.set(LS_KEYS.memories, state.memories);
}

/* ── MUSIC PLAYER ────────────────────────────────────────────── */
function initMusicPlayer() {
  const audio       = $('audioPlayer');
  const miniPlayer  = $('miniPlayer');
  const prompt      = $('autoplayPrompt');
  const promptClose = $('autoplayPromptClose');
  const playPauseBtn = $('miniPlayPause');
  const seekSlider  = $('miniSeek');
  const volSlider   = $('miniVol');
  const muteBtn     = $('miniMute');
  const localPlayer = $('localPlayer');

  if (!audio || !miniPlayer) return;

  // Show the player and prompt immediately — don't wait for probe
  miniPlayer.hidden  = false;
  if (prompt)      prompt.hidden      = false;
  if (localPlayer) localPlayer.hidden = false;

  audio.volume = 0.7;
  audio.loop   = true;

  // ── Autoplay on first interaction ────────────────────────────
  let played = false;

  function tryPlay() {
    if (played) return;
    played = true;
    audio.play().then(() => {
      if (prompt) prompt.hidden = true;
    }).catch(() => {
      played = false; // reset so next interaction tries again
    });
  }

  document.addEventListener('click',      tryPlay);
  document.addEventListener('keydown',    tryPlay);
  document.addEventListener('touchstart', tryPlay, { passive: true });

  // ── Dismiss prompt manually ──────────────────────────────────
  if (promptClose) {
    promptClose.addEventListener('click', (e) => {
      e.stopPropagation();
      if (prompt) prompt.hidden = true;
    });
  }

  // ── Play / Pause ─────────────────────────────────────────────
  if (playPauseBtn) {
    playPauseBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (audio.paused) {
        audio.play();
      } else {
        audio.pause();
      }
    });
  }

  audio.addEventListener('play', () => {
    if (playPauseBtn) playPauseBtn.textContent = '⏸';
    miniPlayer.classList.remove('mini-player--paused');
  });

  audio.addEventListener('pause', () => {
    if (playPauseBtn) playPauseBtn.textContent = '▶';
    miniPlayer.classList.add('mini-player--paused');
  });

  // ── Seek ──────────────────────────────────────────────────────
  audio.addEventListener('timeupdate', () => {
    if (!audio.duration || !seekSlider) return;
    seekSlider.value = (audio.currentTime / audio.duration) * 100;
  });

  if (seekSlider) {
    seekSlider.addEventListener('input', (e) => {
      e.stopPropagation();
      if (audio.duration) {
        audio.currentTime = (seekSlider.value / 100) * audio.duration;
      }
    });
  }

  // ── Volume ────────────────────────────────────────────────────
  if (volSlider) {
    volSlider.addEventListener('input', (e) => {
      e.stopPropagation();
      audio.volume = volSlider.value / 100;
      audio.muted  = false;
      if (muteBtn) muteBtn.textContent = '🔊';
    });
  }

  // ── Mute toggle ───────────────────────────────────────────────
  if (muteBtn) {
    muteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      audio.muted = !audio.muted;
      muteBtn.textContent = audio.muted ? '🔇' : '🔊';
    });
  }

  // ── Handle missing file gracefully ────────────────────────────
  audio.addEventListener('error', () => {
    miniPlayer.hidden = true;
    if (prompt) prompt.hidden = true;
  });
}


function init() {
  // Load persisted data
  loadMemories();
  seedDemoMemories(); // Seed only on first visit

  // Restore last analysis stats
  state.lastScore    = ls.get(LS_KEYS.lastScore,    null);
  state.lastStrength = ls.get(LS_KEYS.lastStrength, null);

  // Initialize all features
  initTheme();
  initNav();
  initClock();
  initNameFeature();
  initQuotes();
  initAnalyzer();
  initMemoryArchive();
  initTimeline();
  initMusicPlayer();
  updateStats();

  // Theme toggle
  const themeBtn = $('themeToggle');
  if (themeBtn) themeBtn.addEventListener('click', toggleTheme);

  // Ensure initial section is visible (set hidden on others)
  $$('.section').forEach((s) => {
    if (!s.classList.contains('active')) s.hidden = true;
  });

  // Randomize first quote
  showQuote(currentQuoteIndex);
}

// Kick off when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
