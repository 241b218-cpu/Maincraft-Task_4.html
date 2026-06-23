/**
 * TASK MANAGER DASHBOARD — script.js
 * Full CRUD + LocalStorage + Search + Filter + Sort + Priority
 * Maincrafts Technology Internship — Task 4
 */

// ── State ────────────────────────────────────────────────────────────────────
let tasks       = JSON.parse(localStorage.getItem('tm_tasks')) || [];
let activeFilter = 'all';   // 'all' | 'pending' | 'completed'
let pendingDeleteId = null; // for confirm modal

// ── Persist ──────────────────────────────────────────────────────────────────
function save() {
  localStorage.setItem('tm_tasks', JSON.stringify(tasks));
}

// ── CRUD: Add ────────────────────────────────────────────────────────────────
function addTask() {
  const input    = document.getElementById('taskInput');
  const priority = document.getElementById('prioritySelect').value;
  const name     = input.value.trim();

  if (!name) {
    showToast('⚠️  Task name cannot be empty.');
    input.focus();
    return;
  }

  const task = {
    id:        Date.now(),
    name,
    priority,
    completed: false,
    createdAt: new Date().toLocaleDateString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric'
    })
  };

  tasks.unshift(task);
  save();
  input.value = '';
  document.getElementById('prioritySelect').value = 'normal';
  renderTasks();
  showToast('✅  Task added!');
}

// ── CRUD: Delete (with confirm modal) ────────────────────────────────────────
function deleteTask(id) {
  pendingDeleteId = id;
  const t = tasks.find(t => t.id === id);
  document.getElementById('modalMsg').textContent =
    `Delete "${t ? t.name : 'this task'}"? This cannot be undone.`;
  document.getElementById('modalConfirm').onclick = confirmDelete;
  document.getElementById('modalOverlay').style.display = 'flex';
}

function confirmDelete() {
  tasks = tasks.filter(t => t.id !== pendingDeleteId);
  pendingDeleteId = null;
  save();
  closeModal();
  renderTasks();
  showToast('🗑️  Task deleted.');
}

function closeModal() {
  document.getElementById('modalOverlay').style.display = 'none';
}

// Close modal on overlay click
document.getElementById('modalOverlay').addEventListener('click', function(e) {
  if (e.target === this) closeModal();
});

// ── CRUD: Toggle Complete ─────────────────────────────────────────────────────
function toggleTask(id) {
  const t = tasks.find(t => t.id === id);
  if (!t) return;
  t.completed = !t.completed;
  save();
  renderTasks();
  showToast(t.completed ? '🎉  Marked as done!' : '↩️  Marked as pending.');
}

// ── CRUD: Edit (inline) ───────────────────────────────────────────────────────
function startEdit(id) {
  const li      = document.getElementById('task-' + id);
  const t       = tasks.find(t => t.id === id);
  if (!li || !t) return;

  const nameEl  = li.querySelector('.task-name');
  const editEl  = li.querySelector('.task-edit-input');
  const btnEdit = li.querySelector('.btn-icon.edit');
  const btnSave = li.querySelector('.btn-icon.save');

  nameEl.style.display  = 'none';
  editEl.style.display  = 'block';
  editEl.value          = t.name;
  editEl.focus();
  editEl.select();

  btnEdit.style.display = 'none';
  btnSave.style.display = 'flex';
}

function saveEdit(id) {
  const li     = document.getElementById('task-' + id);
  const editEl = li && li.querySelector('.task-edit-input');
  if (!editEl) return;

  const newName = editEl.value.trim();
  if (!newName) {
    showToast('⚠️  Task name cannot be empty.');
    editEl.focus();
    return;
  }

  const t = tasks.find(t => t.id === id);
  if (t) { t.name = newName; }
  save();
  renderTasks();
  showToast('✏️  Task updated!');
}

function cancelEdit(id) {
  const li = document.getElementById('task-' + id);
  if (!li) return;
  const nameEl  = li.querySelector('.task-name');
  const editEl  = li.querySelector('.task-edit-input');
  const btnEdit = li.querySelector('.btn-icon.edit');
  const btnSave = li.querySelector('.btn-icon.save');

  nameEl.style.display  = '';
  editEl.style.display  = 'none';
  btnEdit.style.display = '';
  btnSave.style.display = 'none';
}

// ── Clear all completed tasks ─────────────────────────────────────────────────
function clearCompleted() {
  const count = tasks.filter(t => t.completed).length;
  if (!count) { showToast('No completed tasks to clear.'); return; }
  tasks = tasks.filter(t => !t.completed);
  save();
  renderTasks();
  showToast(`🗑️  Cleared ${count} completed task${count > 1 ? 's' : ''}.`);
}

// ── Filter ────────────────────────────────────────────────────────────────────
function setFilter(filter, btn) {
  activeFilter = filter;

  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  if (btn) btn.classList.add('active');

  const labels = { all: 'All Tasks', pending: 'Pending', completed: 'Completed' };
  document.getElementById('section-label').textContent = labels[filter];

  renderTasks();
}

// ── Sort ──────────────────────────────────────────────────────────────────────
function getSorted(arr) {
  const sort = document.getElementById('sortSelect').value;
  const copy = [...arr];
  const pOrder = { high: 0, normal: 1, low: 2 };

  switch (sort) {
    case 'oldest':   return copy.sort((a, b) => a.id - b.id);
    case 'az':       return copy.sort((a, b) => a.name.localeCompare(b.name));
    case 'priority': return copy.sort((a, b) => pOrder[a.priority] - pOrder[b.priority]);
    default:         return copy.sort((a, b) => b.id - a.id); // newest
  }
}

// ── Search ────────────────────────────────────────────────────────────────────
function clearSearch() {
  document.getElementById('searchBox').value = '';
  document.getElementById('clearSearch').classList.remove('visible');
  renderTasks();
}

// ── Render ────────────────────────────────────────────────────────────────────
function renderTasks() {
  const query    = document.getElementById('searchBox').value.toLowerCase().trim();
  const list     = document.getElementById('taskList');
  const empty    = document.getElementById('emptyState');
  const clearBtn = document.getElementById('clearSearch');

  // Toggle clear-search button
  clearBtn.classList.toggle('visible', query.length > 0);

  // Filter
  let filtered = tasks.filter(t => {
    const matchFilter =
      activeFilter === 'all'       ? true :
      activeFilter === 'completed' ? t.completed :
                                     !t.completed;
    const matchSearch = t.name.toLowerCase().includes(query);
    return matchFilter && matchSearch;
  });

  // Sort
  filtered = getSorted(filtered);

  // Render list
  list.innerHTML = '';

  if (filtered.length === 0) {
    empty.style.display = 'block';
    document.getElementById('emptySub').textContent = query
      ? `No tasks match "${query}". Try a different search.`
      : activeFilter === 'completed'
        ? 'No completed tasks yet. Finish something!'
        : activeFilter === 'pending'
          ? 'Nothing pending — you\'re all caught up!'
          : 'Add your first task above to get started.';
  } else {
    empty.style.display = 'none';
    filtered.forEach(t => list.appendChild(createTaskEl(t)));
  }

  updateStats();
}

// ── Build a task <li> element ─────────────────────────────────────────────────
function createTaskEl(t) {
  const li = document.createElement('li');
  li.className = 'task-item' + (t.completed ? ' completed' : '');
  li.id = 'task-' + t.id;
  li.setAttribute('data-priority', t.priority || 'normal');

  li.innerHTML = `
    <button class="check-btn"
            onclick="toggleTask(${t.id})"
            title="${t.completed ? 'Mark as pending' : 'Mark as done'}">
      ${t.completed ? '✓' : ''}
    </button>

    <span class="priority-badge ${t.priority || 'normal'}">${t.priority || 'normal'}</span>

    <span class="task-name">${escapeHtml(t.name)}</span>

    <input class="task-edit-input"
           type="text"
           style="display:none"
           onkeydown="handleEditKey(event, ${t.id})"
           placeholder="Edit task…"/>

    <span class="task-date">${t.createdAt || ''}</span>

    <div class="task-actions">
      <button class="btn-icon edit"
              onclick="startEdit(${t.id})"
              title="Edit task">✏️</button>
      <button class="btn-icon save"
              style="display:none"
              onclick="saveEdit(${t.id})"
              title="Save changes">💾</button>
      <button class="btn-icon del"
              onclick="deleteTask(${t.id})"
              title="Delete task">🗑</button>
    </div>
  `;

  return li;
}

// Handle Enter / Escape in inline edit
function handleEditKey(e, id) {
  if (e.key === 'Enter')  saveEdit(id);
  if (e.key === 'Escape') cancelEdit(id);
}

// ── Stats ─────────────────────────────────────────────────────────────────────
function updateStats() {
  const total     = tasks.length;
  const done      = tasks.filter(t => t.completed).length;
  const pending   = total - done;
  const pct       = total ? Math.round(done / total * 100) : 0;

  document.getElementById('hdr-total').textContent   = total;
  document.getElementById('hdr-done').textContent    = done;

  document.getElementById('badge-all').textContent       = total;
  document.getElementById('badge-pending').textContent   = pending;
  document.getElementById('badge-completed').textContent = done;

  document.getElementById('sidebar-bar').style.width = pct + '%';
  document.getElementById('stats-pct').textContent   = pct + '% done';
  document.getElementById('progress-fill').style.width = pct + '%';
}

// ── Toast ─────────────────────────────────────────────────────────────────────
let toastTimer;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

// ── Sidebar toggle (mobile) ───────────────────────────────────────────────────
function toggleSidebar() {
  document.querySelector('.sidebar').classList.toggle('open');
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Set today's date in the header
function setDateLine() {
  const el = document.getElementById('date-line');
  if (!el) return;
  el.textContent = new Date().toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });
}

// ── Init ──────────────────────────────────────────────────────────────────────
setDateLine();
renderTasks();
