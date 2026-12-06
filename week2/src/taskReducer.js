const makeId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// All task changes go through this reducer: one predictable place for CRUD logic.
export function taskReducer(tasks, action) {
  switch (action.type) {
    case 'add':
      return [{ id: makeId(), done: false, createdAt: Date.now(), ...action.task }, ...tasks];
    case 'update':
      return tasks.map(t => (t.id === action.id ? { ...t, ...action.changes } : t));
    case 'toggle':
      return tasks.map(t => (t.id === action.id ? { ...t, done: !t.done } : t));
    case 'delete':
      return tasks.filter(t => t.id !== action.id);
    case 'clearDone':
      return tasks.filter(t => !t.done);
    default:
      return tasks;
  }
}
