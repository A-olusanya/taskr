/* 
   TASKR  ·  taskmanager.js
   TaskManager class it handles all task
   operations, filtering, sorting & storage
 */

   class TaskManager {
    #tasks       = [];           // private — source of truth
    #storageKey  = 'taskr_tasks';
  
    constructor() {
      this.#load();
    }
  
    /* CRUD OPERATIONS */
  
    /**
     * Add a new task.
     * @param {string} title
     * @param {string} description
     * @param {string} priority
     * @param {string} category
     * @returns {Task} the newly created task
     */
    addTask(title, description, priority, category) {
      const task = new Task(title, description, priority, category);
      this.#tasks.unshift(task);   // newest first
      this.#save();
      return task;
    }
  
    /**
     * Update an existing task by ID.
     * @param {string} id
     * @param {object} fields - { title, description, priority, category }
     * @returns {Task|null}
     */
    updateTask(id, fields) {
      const task = this.#findById(id);
      if (!task) return null;
      task.update(fields);
      this.#save();
      return task;
    }
  
    /**
     * Delete a task by ID.
     * @param {string} id
     * @returns {boolean} true if deleted
     */
    deleteTask(id) {
      const idx = this.#tasks.findIndex(t => t.id === id);
      if (idx === -1) return false;
      this.#tasks.splice(idx, 1);
      this.#save();
      return true;
    }
  
    /**
     * Toggle a task's completed state.
     * @param {string} id
     * @returns {Task|null}
     */
    toggleComplete(id) {
      const task = this.#findById(id);
      if (!task) return null;
      task.toggleComplete();
      this.#save();
      return task;
    }
  
    /**
     * Get a single task by ID.
     * @param {string} id
     * @returns {Task|null}
     */
    getTask(id) {
      return this.#findById(id) ?? null;
    }
  
    /* 
       FILTER + SORT + SEARCH
     */
  
    /**
     * Fetch tasks with optional filters, search, and sort.
     * @param {object} options
     * @param {string}  options.category  - 'all' or a category name
     * @param {string}  options.search    - search query string
     * @param {string}  options.sort      - 'newest' | 'priority' | 'alpha'
     * @returns {Task[]}
     */
    getTasks({ category = 'all', search = '', sort = 'newest' } = {}) {
      let result = [...this.#tasks];
  
      // Filter by category
      if (category !== 'all') {
        result = result.filter(t => t.category === category);
      }
  
      // Filter by search query
      if (search.trim()) {
        result = result.filter(t => t.matchesSearch(search));
      }
  
      // Sort
      result = this.#sort(result, sort);
  
      return result;
    }
  
    /**
     * Count tasks per category (for sidebar badges).
     * @returns {object} { all, Personal, Work, Urgent, Learning }
     */
    getCounts() {
      const counts = {
        all:      this.#tasks.length,
        Personal: 0,
        Work:     0,
        Urgent:   0,
        Learning: 0,
      };
      for (const task of this.#tasks) {
        if (counts[task.category] !== undefined) {
          counts[task.category]++;
        }
      }
      return counts;
    }
  
    /**
     * Get summary stats for the sidebar stats strip.
     * @returns {{ total, active, done }}
     */
    getStats() {
      const total  = this.#tasks.length;
      const done   = this.#tasks.filter(t => t.completed).length;
      const active = total - done;
      return { total, active, done };
    }
  
    /**
     * Check if any high-priority task was just added/updated
     * (caller decides whether to show the notification).
     * @param {Task} task
     * @returns {boolean}
     */
    isHighPriority(task) {
      return task.priority === 'high';
    }
  
    /* 
       PRIVATE HELPERS
     */
  
    #findById(id) {
      return this.#tasks.find(t => t.id === id);
    }
  
    #sort(tasks, method) {
      switch (method) {
        case 'priority':
          return tasks.sort((a, b) => b.priorityWeight - a.priorityWeight);
        case 'alpha':
          return tasks.sort((a, b) => a.title.localeCompare(b.title));
        case 'newest':
        default:
          return tasks.sort(
            (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
          );
      }
    }
  
    /* LOCALSTORAGE PERSISTENCE */
  
    #save() {
      try {
        const data = this.#tasks.map(t => t.toJSON());
        localStorage.setItem(this.#storageKey, JSON.stringify(data));
      } catch (e) {
        console.warn('TASKR: Could not save to localStorage.', e);
      }
    }
  
    #load() {
      try {
        const raw = localStorage.getItem(this.#storageKey);
        if (!raw) return;
        const data = JSON.parse(raw);
        this.#tasks = data.map(obj => Task.fromJSON(obj));
      } catch (e) {
        console.warn('TASKR: Could not load from localStorage.', e);
        this.#tasks = [];
      }
    }
  }