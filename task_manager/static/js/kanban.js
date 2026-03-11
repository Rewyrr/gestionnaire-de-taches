const COLUMNS = ['todo', 'in_progress', 'done'];
const COLUMN_LABELS = { todo: 'À faire', in_progress: 'En cours', done: 'Terminé' };

let tasks = [];
let draggedTask = null;

async function initKanban() {
  await loadTasks();
  renderKanban();
  bindFilters();
}

async function loadTasks() {
  const data = await TaskAPI.list();
  tasks = data.results || data;
}

function renderKanban() {
  const board = document.getElementById('kanban-board');
  board.innerHTML = '';
  COLUMNS.forEach((col) => {
    const colTasks = tasks.filter((t) => t.status === col);
    board.appendChild(createColumn(col, colTasks));
  });
}

function createColumn(status, colTasks) {
  const col = document.createElement('div');
  col.className = 'kanban-column';
  col.dataset.status = status;
  col.innerHTML = `
    <div class="column-header">
      <h3>${COLUMN_LABELS[status]}</h3>
      <span class="badge">${colTasks.length}</span>
    </div>
    <div class="task-list" data-status="${status}"></div>
    <button class="btn-add-task" onclick="openTaskModal(null, '${status}')">+ Ajouter</button>
  `;

  const list = col.querySelector('.task-list');
  colTasks.forEach((task) => list.appendChild(createTaskCard(task)));
  list.addEventListener('dragover', onDragOver);
  list.addEventListener('drop', onDrop);
  return col;
}

function createTaskCard(task) {
  const card = document.createElement('div');
  card.className = `task-card priority-${task.priority} ${task.is_overdue ? 'overdue' : ''}`;
  card.draggable = true;
  card.dataset.id = task.id;
  card.innerHTML = `
    <div class="task-header">
      <span class="task-title">${task.title}</span>
      <div class="task-actions">
        <button onclick="openTaskModal(${task.id})" title="Éditer">✏️</button>
        <button onclick="deleteTask(${task.id})" title="Supprimer">🗑️</button>
      </div>
    </div>
    ${task.description ? `<p class="task-desc">${task.description}</p>` : ''}
    <div class="task-footer">
      ${task.tags.map((t) => `<span class="tag" style="background:${t.color}">${t.name}</span>`).join('')}
      ${task.deadline ? `<span class="deadline ${task.is_overdue ? 'overdue' : ''}">📅 ${formatDate(task.deadline)}</span>` : ''}
    </div>
  `;

  card.addEventListener('dragstart', () => {
    draggedTask = task;
    card.classList.add('dragging');
  });
  card.addEventListener('dragend', () => card.classList.remove('dragging'));
  return card;
}

function onDragOver(e) {
  e.preventDefault();
  e.currentTarget.classList.add('drag-over');
}

async function onDrop(e) {
  e.preventDefault();
  const list = e.currentTarget;
  list.classList.remove('drag-over');
  if (!draggedTask) return;
  const newStatus = list.dataset.status;
  if (draggedTask.status === newStatus) return;

  draggedTask.status = newStatus;
  renderKanban();

  try {
    await TaskAPI.update(draggedTask.id, { status: newStatus });
    await updateStats();
  } catch (err) {
    console.error('Erreur mise à jour statut:', err);
    await loadTasks();
    renderKanban();
  }
  draggedTask = null;
}

function bindFilters() {
  document.getElementById('filter-priority')?.addEventListener('change', applyFilters);
  document.getElementById('filter-search')?.addEventListener('input', applyFilters);
}

async function applyFilters() {
  const priority = document.getElementById('filter-priority')?.value;
  const search = document.getElementById('filter-search')?.value;
  const params = {};
  if (priority) params.priority = priority;
  if (search) params.search = search;
  const data = await TaskAPI.list(params);
  tasks = data.results || data;
  renderKanban();
}

async function deleteTask(id) {
  if (!confirm('Supprimer cette tâche ?')) return;
  await TaskAPI.delete(id);
  tasks = tasks.filter((t) => t.id !== id);
  renderKanban();
  await updateStats();
}

async function updateStats() {
  const stats = await TaskAPI.stats();
  document.getElementById('stat-total').textContent = stats.total;
  document.getElementById('stat-todo').textContent = stats.todo;
  document.getElementById('stat-in-progress').textContent = stats.in_progress;
  document.getElementById('stat-done').textContent = stats.done;
  document.getElementById('stat-overdue').textContent = stats.overdue;
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('fr-FR', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

document.addEventListener('DOMContentLoaded', () => {
  if (AuthAPI.isLoggedIn()) initKanban();
});

// --- Modal Création / Édition ---
function openTaskModal(taskId = null, defaultStatus = 'todo') {
  // Supprime un ancien modal si existant
  document.getElementById('task-modal')?.remove();

  const task = taskId ? tasks.find(t => t.id === taskId) : null;

  const modal = document.createElement('div');
  modal.id = 'task-modal';
  modal.style.cssText = `
    position:fixed; inset:0; background:rgba(0,0,0,0.6);
    display:flex; justify-content:center; align-items:center; z-index:1000;
  `;

  modal.innerHTML = `
    <div style="background:#1e293b; border-radius:12px; padding:2rem; width:480px; display:flex; flex-direction:column; gap:1rem; border:1px solid #334155;">
      <h3 style="font-size:1.1rem;">${task ? '✏️ Modifier la tâche' : '➕ Nouvelle tâche'}</h3>

      <div style="display:flex; flex-direction:column; gap:6px;">
        <label style="font-size:.85rem; color:#94a3b8;">Titre *</label>
        <input id="modal-title" value="${task?.title || ''}" placeholder="Nom de la tâche"
          style="background:#0f172a; border:1px solid #334155; color:#f1f5f9; padding:.6rem 1rem; border-radius:6px;" />
      </div>

      <div style="display:flex; flex-direction:column; gap:6px;">
        <label style="font-size:.85rem; color:#94a3b8;">Description</label>
        <textarea id="modal-desc" placeholder="Description (optionnel)" rows="3"
          style="background:#0f172a; border:1px solid #334155; color:#f1f5f9; padding:.6rem 1rem; border-radius:6px; resize:vertical;">${task?.description || ''}</textarea>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem;">
        <div style="display:flex; flex-direction:column; gap:6px;">
          <label style="font-size:.85rem; color:#94a3b8;">Priorité</label>
          <select id="modal-priority"
            style="background:#0f172a; border:1px solid #334155; color:#f1f5f9; padding:.6rem 1rem; border-radius:6px;">
            <option value="low" ${task?.priority === 'low' ? 'selected' : ''}>⚪ Faible</option>
            <option value="medium" ${(!task || task?.priority === 'medium') ? 'selected' : ''}>🟡 Moyenne</option>
            <option value="high" ${task?.priority === 'high' ? 'selected' : ''}>🔴 Haute</option>
          </select>
        </div>
        <div style="display:flex; flex-direction:column; gap:6px;">
          <label style="font-size:.85rem; color:#94a3b8;">Statut</label>
          <select id="modal-status"
            style="background:#0f172a; border:1px solid #334155; color:#f1f5f9; padding:.6rem 1rem; border-radius:6px;">
            <option value="todo" ${(task?.status || defaultStatus) === 'todo' ? 'selected' : ''}>À faire</option>
            <option value="in_progress" ${(task?.status || defaultStatus) === 'in_progress' ? 'selected' : ''}>En cours</option>
            <option value="done" ${(task?.status || defaultStatus) === 'done' ? 'selected' : ''}>Terminé</option>
          </select>
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:6px;">
        <label style="font-size:.85rem; color:#94a3b8;">Deadline</label>
        <input id="modal-deadline" type="datetime-local" value="${task?.deadline ? task.deadline.slice(0,16) : ''}"
          style="background:#0f172a; border:1px solid #334155; color:#f1f5f9; padding:.6rem 1rem; border-radius:6px;" />
      </div>

      <p id="modal-error" style="color:#ef4444; font-size:.85rem; display:none;"></p>

      <div style="display:flex; gap:.75rem; justify-content:flex-end;">
        <button onclick="document.getElementById('task-modal').remove()"
          style="background:none; border:1px solid #334155; color:#94a3b8; padding:.6rem 1.2rem; border-radius:6px; cursor:pointer;">
          Annuler
        </button>
        <button onclick="submitTaskModal(${taskId}, '${defaultStatus}')"
          style="background:#3b82f6; color:white; border:none; padding:.6rem 1.2rem; border-radius:6px; cursor:pointer; font-weight:600;">
          ${task ? 'Sauvegarder' : 'Créer'}
        </button>
      </div>
    </div>
  `;

  // Fermer en cliquant en dehors
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.remove();
  });

  document.body.appendChild(modal);
  document.getElementById('modal-title').focus();
}

async function submitTaskModal(taskId, defaultStatus) {
  const title = document.getElementById('modal-title').value.trim();
  const errEl = document.getElementById('modal-error');

  if (!title) {
    errEl.textContent = 'Le titre est obligatoire.';
    errEl.style.display = 'block';
    return;
  }

  const data = {
    title,
    description: document.getElementById('modal-desc').value.trim(),
    priority: document.getElementById('modal-priority').value,
    status: document.getElementById('modal-status').value,
    deadline: document.getElementById('modal-deadline').value || null,
  };

  try {
    if (taskId) {
      const updated = await TaskAPI.update(taskId, data);
      const index = tasks.findIndex(t => t.id === taskId);
      if (index !== -1) tasks[index] = updated;
    } else {
      const created = await TaskAPI.create(data);
      tasks.push(created);
    }

    document.getElementById('task-modal').remove();
    renderKanban();
    await updateStats();
  } catch (err) {
    errEl.textContent = err.message;
    errEl.style.display = 'block';
  }
}