import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown, ArrowDownUp, ArrowRight, CalendarDays, Check, CheckCheck,
  ChevronDown, CircleHelp, ClipboardList, Clock3, Columns3, Filter, LayoutGrid, List,
  LoaderCircle, MoreHorizontal, Pencil, Plus, Search, Sparkles, Trash2, X
} from "lucide-react";

const STATUSES = [
  { id: "backlog", title: "Up next", hint: "Ready when you are", className: "lane-next", icon: "○" },
  { id: "in-progress", title: "In motion", hint: "Good work, moving along", className: "lane-motion", icon: "◒" },
  { id: "done", title: "Finished", hint: "A little progress adds up", className: "lane-done", icon: "✓" }
];
const PRIORITIES = ["low", "medium", "high"];
const EMPTY_FORM = { title: "", description: "", status: "backlog", priority: "medium", assignee: "", dueDate: "" };
const PRIORITY_LABEL = { low: "Low", medium: "Medium", high: "High" };

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { ...(options.body ? { "Content-Type": "application/json" } : {}), ...options.headers }
  });
  if (response.status === 204) return null;
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = body?.error?.details?.map((item) => item.message).join(" · ") || body?.error?.message || "Something went wrong. Please try again.";
    throw new Error(message);
  }
  return body;
}

function formatDue(dateValue) {
  if (!dateValue) return { label: "No due date", state: "none" };
  const due = new Date(`${String(dateValue).slice(0, 10)}T00:00:00.000Z`);
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  due.setUTCHours(0, 0, 0, 0);
  const days = Math.round((due - today) / 86400000);
  if (days < 0) return { label: `${Math.abs(days)}d overdue`, state: "overdue" };
  if (days === 0) return { label: "Today", state: "today" };
  if (days === 1) return { label: "Tomorrow", state: "soon" };
  return { label: due.toLocaleDateString("en", { month: "short", day: "numeric", timeZone: "UTC" }), state: days <= 3 ? "soon" : "normal" };
}

function initials(name) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "?";
}

function TaskCard({ task, onEdit, onDelete, onMove, onDragStart }) {
  const due = formatDue(task.dueDate);
  const nextStatus = task.status === "backlog" ? "in-progress" : task.status === "in-progress" ? "done" : "backlog";
  const nextLabel = nextStatus === "in-progress" ? "Move to In motion" : nextStatus === "done" ? "Mark finished" : "Move back to Up next";
  return (
    <article className="task-card" draggable onDragStart={(event) => onDragStart(event, task._id)}>
      <div className="task-card-top">
        <span className={`priority-chip priority-${task.priority}`}><span className="priority-dot" />{PRIORITY_LABEL[task.priority]}</span>
        <div className="task-actions">
          <button className="icon-button" aria-label={`Edit ${task.title}`} onClick={() => onEdit(task)}><Pencil size={15} /></button>
          <button className="icon-button danger-on-hover" aria-label={`Delete ${task.title}`} onClick={() => onDelete(task)}><Trash2 size={15} /></button>
        </div>
      </div>
      <button className="task-title-button" onClick={() => onEdit(task)}>{task.title}</button>
      {task.description && <p className="task-description">{task.description}</p>}
      <div className="task-meta-row">
        <span className={`due-date due-${due.state}`}><CalendarDays size={14} />{due.label}</span>
        {task.assignee && <span className="assignee"><span className={`avatar avatar-${task.assignee.charCodeAt(0) % 5}`}>{initials(task.assignee)}</span>{task.assignee}</span>}
      </div>
      <div className="card-bottom">
        <span className="task-ref">TASK-{task._id.slice(-4).toUpperCase()}</span>
        <button className="move-button" onClick={() => onMove(task, nextStatus)} aria-label={nextLabel} title={nextLabel}>
          {task.status === "done" ? <ArrowDown size={15} /> : <ArrowRight size={15} />}
        </button>
      </div>
    </article>
  );
}

function TaskDialog({ open, task, initialStatus, onClose, onSave }) {
  const dialogRef = useRef(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setForm(task ? {
        title: task.title,
        description: task.description || "",
        status: task.status,
        priority: task.priority,
        assignee: task.assignee || "",
        dueDate: task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : ""
      } : { ...EMPTY_FORM, status: initialStatus });
      setError("");
    }
  }, [open, task, initialStatus]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await onSave({ ...form, dueDate: form.dueDate || null });
      onClose();
    } catch (caught) {
      setError(caught.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog ref={dialogRef} className="task-dialog" onClose={onClose} onClick={(event) => { if (event.target === dialogRef.current) onClose(); }}>
      <form onSubmit={submit} className="dialog-form">
        <div className="dialog-heading">
          <div>
            <span className="eyebrow">A little progress, every day</span>
            <h2>{task ? "Shape this task" : "Make room for the next thing"}</h2>
          </div>
          <button type="button" className="icon-button dialog-close" aria-label="Close" onClick={onClose}><X size={19} /></button>
        </div>
        <label className="field-label" htmlFor="task-title">Task name <span aria-hidden="true">*</span></label>
        <input id="task-title" autoFocus required maxLength="100" value={form.title} onChange={(event) => update("title", event.target.value)} placeholder="What needs moving forward?" />
        <label className="field-label" htmlFor="task-description">A few details <span className="optional">Optional</span></label>
        <textarea id="task-description" maxLength="600" rows="3" value={form.description} onChange={(event) => update("description", event.target.value)} placeholder="Add a note, context, or the next small step…" />
        <div className="form-grid">
          <div>
            <label className="field-label" htmlFor="task-status">Status</label>
            <select id="task-status" value={form.status} onChange={(event) => update("status", event.target.value)}>
              {STATUSES.map((status) => <option key={status.id} value={status.id}>{status.title}</option>)}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="task-priority">Priority</label>
            <select id="task-priority" value={form.priority} onChange={(event) => update("priority", event.target.value)}>
              {PRIORITIES.map((priority) => <option key={priority} value={priority}>{PRIORITY_LABEL[priority]}</option>)}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="task-assignee">Assignee <span className="optional">Optional</span></label>
            <input id="task-assignee" maxLength="60" value={form.assignee} onChange={(event) => update("assignee", event.target.value)} placeholder="A name" />
          </div>
          <div>
            <label className="field-label" htmlFor="task-date">Due date <span className="optional">Optional</span></label>
            <input id="task-date" type="date" value={form.dueDate} onChange={(event) => update("dueDate", event.target.value)} />
          </div>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="dialog-footer">
          <button type="button" className="button button-quiet" onClick={onClose}>Cancel</button>
          <button type="submit" className="button button-primary" disabled={saving}>{saving ? <LoaderCircle size={16} className="spin" /> : <Check size={16} />}{task ? "Save changes" : "Add to board"}</button>
        </div>
      </form>
    </dialog>
  );
}

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [assigneeOptions, setAssigneeOptions] = useState([]);
  const [stats, setStats] = useState({ total: 0, byStatus: { backlog: 0, "in-progress": 0, done: 0 }, byPriority: { high: 0, medium: 0, low: 0 }, completionRate: 0 });
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("");
  const [dueFilter, setDueFilter] = useState("");
  const [sortBy, setSortBy] = useState("dueDate");
  const [order, setOrder] = useState("asc");
  const [view, setView] = useState("board");
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [toast, setToast] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [initialStatus, setInitialStatus] = useState("backlog");
  const [draggedId, setDraggedId] = useState(null);
  const toastTimer = useRef(null);

  const showToast = useCallback((message) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 2800);
  }, []);

  const queryString = useMemo(() => {
    const params = new URLSearchParams({ sortBy, order });
    if (search.trim()) params.set("search", search.trim());
    if (statusFilter) params.set("status", statusFilter);
    if (priorityFilter) params.set("priority", priorityFilter);
    if (assigneeFilter.trim()) params.set("assignee", assigneeFilter.trim());
    if (dueFilter) params.set("due", dueFilter);
    return params.toString();
  }, [search, statusFilter, priorityFilter, assigneeFilter, dueFilter, sortBy, order]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const [taskResult, statResult, assigneeResult] = await Promise.all([api(`/api/tasks?${queryString}`), api("/api/stats"), api("/api/tasks/assignees")]);
        if (active) {
          setTasks(taskResult.data);
          setStats(statResult.data);
          setAssigneeOptions(assigneeResult.data);
          setLoadError("");
        }
      } catch (error) {
        if (active) setLoadError(error.message);
      } finally {
        if (active) setLoading(false);
      }
    }, 130);
    return () => { active = false; window.clearTimeout(timer); };
  }, [queryString, refresh]);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const refreshBoard = () => setRefresh((value) => value + 1);
  const openEditor = (task = null, newStatus = "backlog") => {
    setEditingTask(task);
    setInitialStatus(task?.status || newStatus);
    setDialogOpen(true);
  };

  const saveTask = async (form) => {
    const path = editingTask ? `/api/tasks/${editingTask._id}` : "/api/tasks";
    await api(path, { method: editingTask ? "PATCH" : "POST", body: JSON.stringify(form) });
    refreshBoard();
    showToast(editingTask ? "Changes saved." : "Task added to the board.");
  };

  const moveTask = async (task, status) => {
    try {
      await api(`/api/tasks/${task._id}`, { method: "PATCH", body: JSON.stringify({ status }) });
      refreshBoard();
      showToast(status === "done" ? "One more thing finished. Nice." : "Task moved.");
    } catch (error) { showToast(error.message); }
  };

  const deleteTask = async (task) => {
    if (!window.confirm(`Remove “${task.title}” from the board?`)) return;
    try {
      await api(`/api/tasks/${task._id}`, { method: "DELETE" });
      refreshBoard();
      showToast("Task removed.");
    } catch (error) { showToast(error.message); }
  };

  const handleDrop = (event, status) => {
    event.preventDefault();
    const id = event.dataTransfer.getData("text/plain") || draggedId;
    const task = tasks.find((item) => item._id === id);
    setDraggedId(null);
    if (task && task.status !== status) moveTask(task, status);
  };

  const resetFilters = () => { setSearch(""); setStatusFilter(""); setPriorityFilter(""); setAssigneeFilter(""); setDueFilter(""); };
  const filtersActive = Boolean(search || statusFilter || priorityFilter || assigneeFilter || dueFilter);
  const allAssignees = assigneeOptions;
  const visibleTasks = tasks;
  const currentDate = new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" }).format(new Date());

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#board" aria-label="Flowboard home">
          <span className="brand-mark"><span /><Check size={13} strokeWidth={3} /></span>
          <span className="brand-name">flowboard<span className="brand-period">.</span></span>
        </a>
        <div className="workspace-switcher">
          <span className="workspace-monogram">S</span>
          <span className="workspace-copy"><strong>Studio team</strong><small>Workspace</small></span>
          <ChevronDown size={15} />
        </div>
        <div className="side-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Workspace navigation">
          <a className="nav-item active" href="#board"><LayoutGrid size={17} /><span>Board</span><span className="nav-count">{stats.total}</span></a>
          <button className="nav-item" onClick={() => setView((value) => value === "board" ? "list" : "board")}><List size={17} /><span>{view === "board" ? "List view" : "Board view"}</span></button>
        </nav>
        <div className="side-label side-label-spaced">YOUR BOARD</div>
        <div className="board-link"><span className="board-link-dot" />Team tasks<span className="board-link-count">{stats.total}</span></div>
        <button className="add-board-link" onClick={() => openEditor()}><Plus size={15} />Add a task</button>
        <div className="sidebar-spacer" />
        <div className="sidebar-tip"><div className="tip-icon"><Sparkles size={15} /></div><strong>Small steps count.</strong><p>One task at a time is a good way to move forward.</p></div>
        <div className="sidebar-footer"><span className="avatar avatar-profile">BH</span><span><strong>Bhuvan H R</strong><small>Board owner</small></span><MoreHorizontal size={17} /></div>
      </aside>

      <main className="main-content" id="board">
        <header className="topbar">
          <div className="breadcrumb"><span>Studio team</span><span className="crumb-separator">/</span><strong>Team tasks</strong></div>
          <div className="topbar-right"><span className="today-date">{currentDate}</span><button className="help-button" title="Flowboard keeps your team’s work in one calm, shared view." aria-label="About Flowboard"><CircleHelp size={18} /></button><span className="avatar avatar-profile top-avatar">BH</span></div>
        </header>
        <div className="content-wrap">
          <section className="page-heading">
            <div>
              <div className="eyebrow"><span className="live-dot" />YOUR TEAM BOARD</div>
              <h1>A little clarity,<br className="mobile-break" /> a lot of momentum<span className="heading-period">.</span></h1>
              <p className="heading-subtitle">The work you’re moving forward, all in one place.</p>
            </div>
            <button className="button button-primary create-button" onClick={() => openEditor()}><Plus size={17} strokeWidth={2.5} />New task</button>
          </section>

          <section className="summary-strip" aria-label="Board overview">
            <div className="summary-item"><span className="summary-icon summary-icon-all"><ClipboardList size={16} /></span><div><span className="summary-label">All tasks</span><strong>{stats.total}</strong></div><span className="summary-note">on the board</span></div>
            <span className="summary-divider" />
            <div className="summary-item"><span className="summary-icon summary-icon-progress"><Clock3 size={16} /></span><div><span className="summary-label">In motion</span><strong>{stats.byStatus["in-progress"] || 0}</strong></div><span className="summary-note">being worked on</span></div>
            <span className="summary-divider" />
            <div className="summary-item"><span className="summary-icon summary-icon-done"><CheckCheck size={16} /></span><div><span className="summary-label">Finished</span><strong>{stats.completionRate}<small>%</small></strong></div><span className="summary-note">of all work</span></div>
            <div className="summary-art"><span /><span /><span /></div>
          </section>

          <section className="board-toolbar" aria-label="Board filters">
            <div className="toolbar-left">
              <div className="search-box"><Search size={16} /><input aria-label="Search tasks" placeholder="Find a task…" value={search} onChange={(event) => setSearch(event.target.value)} />{search && <button aria-label="Clear search" onClick={() => setSearch("")}><X size={14} /></button>}</div>
              <span className="toolbar-divider" />
              <label className="filter-control"><select aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="">Status</option>{STATUSES.map((status) => <option key={status.id} value={status.id}>{status.title}</option>)}</select><ChevronDown size={13} /></label>
              <label className="filter-control"><Filter size={15} /><select aria-label="Filter by priority" value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}><option value="">Priority</option>{PRIORITIES.map((priority) => <option key={priority} value={priority}>{PRIORITY_LABEL[priority]}</option>)}</select><ChevronDown size={13} /></label>
              <label className="filter-control assignee-filter"><select aria-label="Filter by assignee" value={assigneeFilter} onChange={(event) => setAssigneeFilter(event.target.value)}><option value="">Assignee</option>{allAssignees.map((name) => <option key={name} value={name}>{name}</option>)}</select><ChevronDown size={13} /></label>
              <label className="filter-control due-filter"><select aria-label="Filter by due date" value={dueFilter} onChange={(event) => setDueFilter(event.target.value)}><option value="">Due date</option><option value="overdue">Overdue</option><option value="upcoming">Upcoming</option></select><ChevronDown size={13} /></label>
              {filtersActive && <button className="clear-filters" onClick={resetFilters}>Clear</button>}
            </div>
            <div className="toolbar-right">
              <label className="sort-control"><span>Sort:</span><select aria-label="Sort tasks" value={sortBy} onChange={(event) => setSortBy(event.target.value)}><option value="dueDate">Due date</option><option value="priority">Priority</option><option value="createdAt">Date added</option></select><button className="sort-direction" title={order === "asc" ? "Ascending — click to reverse" : "Descending — click to reverse"} aria-label="Reverse sort order" onClick={() => setOrder((value) => value === "asc" ? "desc" : "asc")}><ArrowDownUp size={14} /></button></label>
              <span className="toolbar-divider view-divider" />
              <div className="view-switch" role="group" aria-label="Board view">
                <button className={view === "board" ? "selected" : ""} aria-label="Board view" title="Board view" onClick={() => setView("board")}><Columns3 size={16} /></button>
                <button className={view === "list" ? "selected" : ""} aria-label="List view" title="List view" onClick={() => setView("list")}><List size={16} /></button>
              </div>
            </div>
          </section>

          {statusFilter && <div className="active-filter-note">Showing {STATUSES.find((item) => item.id === statusFilter)?.title.toLowerCase()} tasks <button onClick={() => setStatusFilter("")} aria-label="Remove status filter"><X size={13} /></button></div>}
          {loadError && <div className="error-banner" role="alert"><span>{loadError}</span><button className="button button-quiet" onClick={refreshBoard}>Try again</button></div>}

          {loading && tasks.length === 0 && !loadError ? (
            <div className="loading-state"><LoaderCircle className="spin" size={23} /><span>Getting your board ready…</span></div>
          ) : visibleTasks.length === 0 ? (
            <div className="empty-state"><div className="empty-art"><span className="empty-art-paper"><Check size={24} /></span><span className="empty-art-spark">✳</span></div><h2>{filtersActive ? "Nothing in this view just yet." : "A fresh page."}</h2><p>{filtersActive ? "Try a softer filter, or clear them to see the whole board." : "Add a task to give your team a place to start."}</p>{filtersActive ? <button className="button button-quiet" onClick={resetFilters}>Clear filters</button> : <button className="button button-primary" onClick={() => openEditor()}><Plus size={16} />Add your first task</button>}</div>
          ) : view === "list" ? (
            <section className="list-view" aria-label="Tasks in list view">
              <div className="list-header"><span>Task</span><span>Priority</span><span>Status</span><span>Due date</span><span>Assignee</span><span /></div>
              {visibleTasks.map((task) => <div className="list-row" key={task._id}><button className="list-task-title" onClick={() => openEditor(task)}>{task.title}</button><span className={`priority-chip priority-${task.priority}`}><span className="priority-dot" />{PRIORITY_LABEL[task.priority]}</span><span className={`list-status status-${task.status}`}>{STATUSES.find((item) => item.id === task.status)?.title}</span><span className={`due-date due-${formatDue(task.dueDate).state}`}><CalendarDays size={14} />{formatDue(task.dueDate).label}</span><span className="list-assignee">{task.assignee || "—"}</span><div className="list-actions"><button className="icon-button" aria-label={`Edit ${task.title}`} onClick={() => openEditor(task)}><Pencil size={15} /></button><button className="icon-button danger-on-hover" aria-label={`Delete ${task.title}`} onClick={() => deleteTask(task)}><Trash2 size={15} /></button></div></div>)}
            </section>
          ) : (
            <section className={`board-grid ${loading ? "is-refreshing" : ""}`} aria-label="Tasks grouped by status">
              {STATUSES.map((status) => {
                const laneTasks = visibleTasks.filter((task) => task.status === status.id);
                return <div className={`lane ${status.className} ${draggedId ? "lane-ready" : ""}`} key={status.id} onDragOver={(event) => event.preventDefault()} onDrop={(event) => handleDrop(event, status.id)}>
                  <div className="lane-heading"><div className="lane-title-row"><span className="lane-glyph">{status.icon}</span><h2>{status.title}</h2><span className="lane-count">{laneTasks.length}</span></div><p>{status.hint}</p></div>
                  <div className="lane-cards">
                    {laneTasks.map((task) => <TaskCard key={task._id} task={task} onEdit={openEditor} onDelete={deleteTask} onMove={moveTask} onDragStart={(event, id) => { setDraggedId(id); event.dataTransfer.setData("text/plain", id); event.dataTransfer.effectAllowed = "move"; }} />)}
                    <button className="add-lane-task" onClick={() => { setStatusFilter(""); openEditor(null, status.id); }}><Plus size={15} />Add a task</button>
                  </div>
                </div>;
              })}
            </section>
          )}
          <footer className="board-footer"><span><span className="footer-check"><Check size={12} /></span> Keep it moving, one thing at a time.</span><span>{tasks.length} {tasks.length === 1 ? "task" : "tasks"} in this view</span></footer>
        </div>
      </main>
      {toast && <div className="toast-message" role="status"><span className="toast-check"><Check size={13} /></span>{toast}</div>}
      <TaskDialog open={dialogOpen} task={editingTask} initialStatus={initialStatus} onClose={() => setDialogOpen(false)} onSave={saveTask} />
    </div>
  );
}
