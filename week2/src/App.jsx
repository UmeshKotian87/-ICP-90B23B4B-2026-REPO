import { useEffect, useMemo, useReducer, useState } from 'react';
import { taskReducer } from './taskReducer.js';
import { useLocalStorage } from './hooks/useLocalStorage.js';

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };
const today = () => new Date().toISOString().slice(0, 10);

const SAMPLE_TASKS = [
  { id: 's1', title: 'Finish portfolio README', priority: 'high', due: today(), done: false, createdAt: 3 },
  { id: 's2', title: 'Push Project 1 to GitHub Pages', priority: 'medium', due: '', done: false, createdAt: 2 },
  { id: 's3', title: 'Write Week 1 problem statements', priority: 'low', due: '', done: true, createdAt: 1 },
];

function TaskForm({ editing, onSubmit, onCancel }) {
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('medium');
  const [due, setDue] = useState('');
  const [error, setError] = useState('');

  // Fill the form when a task is picked for editing, clear it otherwise
  useEffect(() => {
    setTitle(editing?.title ?? '');
    setPriority(editing?.priority ?? 'medium');
    setDue(editing?.due ?? '');
    setError('');
  }, [editing]);

  function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim()) {
      setError('Enter a task title.');
      return;
    }
    onSubmit({ title: title.trim(), priority, due });
    setTitle('');
    setDue('');
    setPriority('medium');
  }

  return (
    <form className="task-form" onSubmit={handleSubmit}>
      <input
        value={title}
        onChange={e => setTitle(e.target.value)}
        placeholder="What needs to be done?"
        aria-label="Task title"
        aria-invalid={Boolean(error)}
      />
      <select value={priority} onChange={e => setPriority(e.target.value)} aria-label="Priority">
        <option value="high">High</option>
        <option value="medium">Medium</option>
        <option value="low">Low</option>
      </select>
      <input type="date" value={due} onChange={e => setDue(e.target.value)} aria-label="Due date" />
      <button className="btn primary" type="submit">{editing ? 'Save changes' : 'Add task'}</button>
      {editing && <button className="btn" type="button" onClick={onCancel}>Cancel</button>}
      {error && <p className="form-error" role="alert">{error}</p>}
    </form>
  );
}

function TaskItem({ task, onToggle, onEdit, onDelete }) {
  const overdue = !task.done && task.due && task.due < today();
  return (
    <li className={`task ${task.done ? 'done' : ''}`}>
      <input
        type="checkbox"
        checked={task.done}
        onChange={() => onToggle(task.id)}
        aria-label={`Mark "${task.title}" as ${task.done ? 'not done' : 'done'}`}
      />
      <div className="task-main">
        <span className="task-title">{task.title}</span>
        <span className="task-meta">
          <span className={`tag ${task.priority}`}>{task.priority}</span>
          {task.due && <span className={overdue ? 'overdue' : ''}>{overdue ? 'Overdue: ' : 'Due '}{task.due}</span>}
        </span>
      </div>
      <div className="task-actions">
        <button className="link" onClick={() => onEdit(task)}>Edit</button>
        <button className="link danger" onClick={() => onDelete(task.id)}>Delete</button>
      </div>
    </li>
  );
}

export default function App() {
  const [stored, setStored] = useLocalStorage('taskflow.tasks', SAMPLE_TASKS);
  const [tasks, dispatch] = useReducer(taskReducer, stored);
  const [editing, setEditing] = useState(null);
  const [status, setStatus] = useState('all');
  const [priority, setPriority] = useState('all');
  const [sort, setSort] = useState('newest');
  const [query, setQuery] = useState('');

  // Keep localStorage in sync with the reducer state
  useEffect(() => setStored(tasks), [tasks, setStored]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks
      .filter(t => status === 'all' || (status === 'done' ? t.done : !t.done))
      .filter(t => priority === 'all' || t.priority === priority)
      .filter(t => !q || t.title.toLowerCase().includes(q))
      .sort((a, b) => {
        if (sort === 'due') return (a.due || '9999') .localeCompare(b.due || '9999');
        if (sort === 'priority') return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
        return b.createdAt - a.createdAt;
      });
  }, [tasks, status, priority, sort, query]);

  const doneCount = tasks.filter(t => t.done).length;
  const percent = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;

  function handleSubmit(data) {
    if (editing) {
      dispatch({ type: 'update', id: editing.id, changes: data });
      setEditing(null);
    } else {
      dispatch({ type: 'add', task: data });
    }
  }

  function handleDelete(id) {
    if (editing?.id === id) setEditing(null);
    dispatch({ type: 'delete', id });
  }

  return (
    <main className="app">
      <header>
        <h1>TaskFlow</h1>
        <p>{doneCount} of {tasks.length} tasks done</p>
        <div className="progress" role="progressbar" aria-valuenow={percent} aria-valuemin="0" aria-valuemax="100">
          <span style={{ width: `${percent}%` }} />
        </div>
      </header>

      <TaskForm editing={editing} onSubmit={handleSubmit} onCancel={() => setEditing(null)} />

      <section className="toolbar" aria-label="Filters">
        <div className="tabs" role="group" aria-label="Status">
          {['all', 'active', 'done'].map(s => (
            <button key={s} className={status === s ? 'active' : ''} onClick={() => setStatus(s)}>{s}</button>
          ))}
        </div>
        <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search tasks" aria-label="Search tasks" />
        <select value={priority} onChange={e => setPriority(e.target.value)} aria-label="Filter by priority">
          <option value="all">All priorities</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <select value={sort} onChange={e => setSort(e.target.value)} aria-label="Sort tasks">
          <option value="newest">Newest first</option>
          <option value="due">Due date</option>
          <option value="priority">Priority</option>
        </select>
      </section>

      {visible.length === 0 ? (
        <p className="empty">{tasks.length === 0 ? 'No tasks yet. Add your first one above.' : 'No tasks match these filters.'}</p>
      ) : (
        <ul className="task-list">
          {visible.map(t => (
            <TaskItem key={t.id} task={t} onToggle={id => dispatch({ type: 'toggle', id })} onEdit={setEditing} onDelete={handleDelete} />
          ))}
        </ul>
      )}

      {doneCount > 0 && (
        <button className="btn clear" onClick={() => dispatch({ type: 'clearDone' })}>Clear completed ({doneCount})</button>
      )}
    </main>
  );
}
