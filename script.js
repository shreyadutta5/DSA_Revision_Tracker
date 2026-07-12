/* ==========================================================
   DSA REVISION TRACKER — app logic
   Storage: localStorage only, no backend required.
========================================================== */

const STORAGE_KEY = 'dsa_tracker_questions';
const THEME_KEY = 'dsa_tracker_theme';

const REVISION_GAP = { 1: 2, 2: 3, 3: 5, 4: 7, 5: 10 };

let questions = loadQuestions();
let expandedId = null; // which row's detail is currently open

/* ---------------- Persistence ---------------- */
function loadQuestions(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  }catch(e){
    console.error('Failed to load questions', e);
    return [];
  }
}
function saveQuestions(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(questions));
}

/* ---------------- Date helpers ---------------- */
function todayISO(){
  const d = new Date();
  d.setHours(0,0,0,0);
  return d.toISOString().slice(0,10);
}
function addDays(dateStr, days){
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0,10);
}
function daysBetween(a, b){
  const d1 = new Date(a + 'T00:00:00');
  const d2 = new Date(b + 'T00:00:00');
  return Math.round((d2 - d1) / 86400000);
}
function formatDate(dateStr){
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function nextRevisionDate(q){
  return addDays(q.lastRevised, REVISION_GAP[q.confidence] || 5);
}
function isDue(q){
  return nextRevisionDate(q) <= todayISO();
}

/* ---------------- Derived data ---------------- */
function getAllTags(){
  const set = new Set();
  questions.forEach(q => (q.tags || []).forEach(t => set.add(t)));
  return [...set].sort();
}

function computeTopWeakTopic(){
  const counts = {};
  questions.filter(q => q.confidence <= 2).forEach(q => {
    (q.tags || []).forEach(t => { counts[t] = (counts[t] || 0) + 1; });
  });
  let top = null, max = 0;
  Object.entries(counts).forEach(([tag, c]) => { if(c > max){ max = c; top = tag; } });
  return top;
}

/* ---------------- Rendering: Dashboard ---------------- */
function renderDashboard(){
  const total = questions.length;
  const weak = questions.filter(q => q.confidence <= 2).length;
  const strong = questions.filter(q => q.confidence >= 4).length;
  const due = questions.filter(isDue).length;
  const topWeak = computeTopWeakTopic();

  document.getElementById('statTotal').textContent = total;
  document.getElementById('statWeak').textContent = weak;
  document.getElementById('statStrong').textContent = strong;
  document.getElementById('statDue').textContent = due;
  document.getElementById('statTopWeak').textContent = topWeak || '—';

  const statusLine = document.getElementById('statusLine');
  statusLine.textContent = due > 0 ? `${due} due for revision` : 'all caught up';
}

/* ---------------- Rendering: Tag filter options ---------------- */
function renderTagOptions(){
  const select = document.getElementById('filterTag');
  const current = select.value;
  const tags = getAllTags();
  select.innerHTML = '<option value="">All tags</option>' +
    tags.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
  if(tags.includes(current)) select.value = current;
}

/* ---------------- Filtering + sorting ---------------- */
function getFilteredQuestions(){
  const search = document.getElementById('searchInput').value.trim().toLowerCase();
  const confFilter = document.getElementById('filterConfidence').value;
  const platformFilter = document.getElementById('filterPlatform').value;
  const tagFilter = document.getElementById('filterTag').value;
  const sortBy = document.getElementById('sortBy').value;

  let list = questions.filter(q => {
    if(search && !q.name.toLowerCase().includes(search)) return false;
    if(confFilter && String(q.confidence) !== confFilter) return false;
    if(platformFilter && q.platform !== platformFilter) return false;
    if(tagFilter && !(q.tags || []).includes(tagFilter)) return false;
    return true;
  });

  list = list.slice().sort((a, b) => {
    switch(sortBy){
      case 'lastRevised': return b.lastRevised.localeCompare(a.lastRevised);
      case 'confidence': return a.confidence - b.confidence;
      case 'name': return a.name.localeCompare(b.name);
      case 'nextRevision':
      default:
        return nextRevisionDate(a).localeCompare(nextRevisionDate(b));
    }
  });

  return list;
}

/* ---------------- Rendering: Table ---------------- */
function renderTable(){
  const tbody = document.getElementById('qTableBody');
  const list = getFilteredQuestions();
  const emptyState = document.getElementById('emptyState');

  tbody.innerHTML = '';

  if(list.length === 0){
    emptyState.classList.add('show');
  } else {
    emptyState.classList.remove('show');
  }

  list.forEach(q => {
    const due = isDue(q);
    const nrDate = nextRevisionDate(q);
    const daysLeft = daysBetween(todayISO(), nrDate);

    const tr = document.createElement('tr');
    tr.className = 'q-row' + (due ? ' due' : '');
    tr.dataset.id = q.id;

    const tagsHtml = (q.tags || []).map(t => `<span class="tag-chip">${escapeHtml(t)}</span>`).join('');

    let dueChip;
    if(due){
      dueChip = `<span class="term-chip due">$ revise now<span class="cursor-blink">_</span></span>`;
    } else {
      dueChip = `<span class="term-chip">$ due in ${daysLeft}d</span>`;
    }

    tr.innerHTML = `
      <td data-label="Question"><span class="q-name">${escapeHtml(q.name)}</span></td>
      <td data-label="Platform"><span class="q-platform">${escapeHtml(q.platform)}</span></td>
      <td data-label="Tags">${tagsHtml || '<span class="q-platform">—</span>'}</td>
      <td data-label="Confidence"><span class="conf-pill conf-${q.confidence}">${q.confidence} / 5</span></td>
      <td data-label="Last Revised"><span class="mono">${formatDate(q.lastRevised)}</span></td>
      <td data-label="Next Revision">${dueChip}</td>
      <td data-label="Actions">
        <div class="row-actions">
          <button class="action-btn revise" title="Mark as revised" data-action="revise">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6L9 17l-5-5"/></svg>
          </button>
          <button class="action-btn edit" title="Edit" data-action="edit">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9M16.5 3.5a2.12 2.12 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
          </button>
          <button class="action-btn delete" title="Delete" data-action="delete">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0l-1 14a2 2 0 01-2 2H7a2 2 0 01-2-2L4 6h16z"/></svg>
          </button>
        </div>
      </td>
    `;

    tbody.appendChild(tr);

    if(expandedId === q.id){
      tbody.appendChild(buildDetailRow(q));
    }
  });
}

function buildDetailRow(q){
  const template = document.getElementById('detailRowTemplate');
  const clone = template.content.cloneNode(true);
  const row = clone.querySelector('.detail-row');

  row.querySelector('[data-field="approach"]').textContent = q.approach || '—';
  row.querySelector('[data-field="time"]').textContent = q.timeComplexity || '—';
  row.querySelector('[data-field="mistakes"]').textContent = q.mistakes || '—';

  const topWeak = computeTopWeakTopic();
  const recurring = row.querySelector('[data-field="recurring"]');
  if(q.confidence <= 2 && topWeak && (q.tags || []).includes(topWeak)){
    recurring.style.display = 'inline-block';
    recurring.textContent = `⚠ Recurring weak topic: ${topWeak}`;
  }

  const wrapper = document.createElement('tbody');
  wrapper.appendChild(row);
  return wrapper.firstElementChild;
}

/* ---------------- Full re-render ---------------- */
function renderAll(){
  renderDashboard();
  renderTagOptions();
  renderTable();
}

/* ---------------- CRUD ---------------- */
function addOrUpdateQuestion(data){
  if(data.id){
    const idx = questions.findIndex(q => q.id === data.id);
    if(idx !== -1) questions[idx] = data;
  } else {
    data.id = 'q_' + Date.now() + '_' + Math.random().toString(36).slice(2,7);
    questions.push(data);
  }
  saveQuestions();
  renderAll();
}

function deleteQuestion(id){
  questions = questions.filter(q => q.id !== id);
  saveQuestions();
  renderAll();
}

function markRevised(id){
  const q = questions.find(q => q.id === id);
  if(!q) return;
  q.lastRevised = todayISO();
  saveQuestions();
  renderAll();
}

/* ---------------- Utilities ---------------- */
function escapeHtml(str){
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
function parseTags(str){
  return str.split(',').map(t => t.trim()).filter(Boolean);
}

/* ---------------- Panel (Add / Edit form) ---------------- */
const overlay = document.getElementById('overlay');
const panel = document.getElementById('panel');
const form = document.getElementById('qForm');
const panelTitle = document.getElementById('panelTitle');

function openPanel(question){
  form.reset();
  if(question){
    panelTitle.textContent = 'Edit Question';
    document.getElementById('qId').value = question.id;
    document.getElementById('qName').value = question.name;
    document.getElementById('qPlatform').value = question.platform;
    document.getElementById('qTags').value = (question.tags || []).join(', ');
    document.getElementById('qApproach').value = question.approach || '';
    document.getElementById('qTime').value = question.timeComplexity || '';
    document.getElementById('qConfidence').value = question.confidence;
    document.getElementById('qLastRevised').value = question.lastRevised;
    document.getElementById('qMistakes').value = question.mistakes || '';
  } else {
    panelTitle.textContent = 'Add Question';
    document.getElementById('qId').value = '';
    document.getElementById('qLastRevised').value = todayISO();
  }
  overlay.classList.add('show');
  panel.classList.add('open');
  panel.setAttribute('aria-hidden', 'false');
}

function closePanel(){
  overlay.classList.remove('show');
  panel.classList.remove('open');
  panel.setAttribute('aria-hidden', 'true');
}

document.getElementById('addBtn').addEventListener('click', () => openPanel(null));
document.getElementById('closePanel').addEventListener('click', closePanel);
document.getElementById('cancelForm').addEventListener('click', closePanel);
overlay.addEventListener('click', closePanel);

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = {
    id: document.getElementById('qId').value || null,
    name: document.getElementById('qName').value.trim(),
    platform: document.getElementById('qPlatform').value,
    tags: parseTags(document.getElementById('qTags').value),
    approach: document.getElementById('qApproach').value.trim(),
    timeComplexity: document.getElementById('qTime').value.trim(),
    confidence: Number(document.getElementById('qConfidence').value),
    lastRevised: document.getElementById('qLastRevised').value,
    mistakes: document.getElementById('qMistakes').value.trim()
  };
  addOrUpdateQuestion(data);
  closePanel();
});

/* ---------------- Table interactions (event delegation) ---------------- */
document.getElementById('qTableBody').addEventListener('click', (e) => {
  const actionBtn = e.target.closest('[data-action]');
  const row = e.target.closest('tr.q-row');
  if(!row) return;
  const id = row.dataset.id;

  if(actionBtn){
    e.stopPropagation();
    const action = actionBtn.dataset.action;
    if(action === 'edit'){
      const q = questions.find(q => q.id === id);
      openPanel(q);
    } else if(action === 'delete'){
      if(confirm('Delete this question? This cannot be undone.')){
        deleteQuestion(id);
      }
    } else if(action === 'revise'){
      markRevised(id);
    }
    return;
  }

  // row click toggles detail view
  expandedId = expandedId === id ? null : id;
  renderTable();
});

/* ---------------- Filters / search / sort ---------------- */
['searchInput'].forEach(id => {
  document.getElementById(id).addEventListener('input', renderTable);
});
['filterConfidence', 'filterPlatform', 'filterTag', 'sortBy'].forEach(id => {
  document.getElementById(id).addEventListener('change', renderTable);
});

/* ---------------- Theme toggle ---------------- */
function applyTheme(theme){
  document.body.classList.toggle('light', theme === 'light');
  document.getElementById('iconMoon').style.display = theme === 'light' ? 'inline' : 'none';
  document.getElementById('iconSun').style.display = theme === 'light' ? 'none' : 'inline';
}
function initTheme(){
  const saved = localStorage.getItem(THEME_KEY) || 'dark';
  applyTheme(saved);
}
document.getElementById('themeToggle').addEventListener('click', () => {
  const isLight = document.body.classList.contains('light');
  const next = isLight ? 'dark' : 'light';
  localStorage.setItem(THEME_KEY, next);
  applyTheme(next);
});

/* ---------------- Init ---------------- */
initTheme();
renderAll();
