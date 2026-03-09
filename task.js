/* 
   TASKR  ·  task.js
   Task class — represents a single task
 */

   class Task {
    /**
     * @param {string} title       - Task title (required)
     * @param {string} description - Task description (optional)
     * @param {string} priority    - 'low' | 'medium' | 'high'
     * @param {string} category    - 'Personal' | 'Work' | 'Urgent' | 'Learning'
     */
    constructor(title, description = '', priority = 'medium', category = 'Personal') {
      this.id          = Task.generateId();
      this.title       = title.trim();
      this.description = description.trim();
      this.priority    = priority;
      this.category    = category;
      this.completed   = false;
      this.createdAt   = new Date().toISOString();
      this.updatedAt   = new Date().toISOString();
    }
  
    /*  Static ID generator  */
    static generateId() {
      return `task_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    }
  
    /*  Update task fields  */
    update({ title, description, priority, category }) {
      if (title       !== undefined) this.title       = title.trim();
      if (description !== undefined) this.description = description.trim();
      if (priority    !== undefined) this.priority    = priority;
      if (category    !== undefined) this.category    = category;
      this.updatedAt = new Date().toISOString();
    }
  
    /*  Toggle completed state  */
    toggleComplete() {
      this.completed = !this.completed;
      this.updatedAt = new Date().toISOString();
      return this.completed;
    }
  
    /*  Priority weight for sorting  */
    get priorityWeight() {
      const weights = { high: 3, medium: 2, low: 1 };
      return weights[this.priority] ?? 0;
    }
  
    /*  Formatted creation date  */
    get formattedDate() {
      return new Date(this.createdAt).toLocaleDateString('en-US', {
        month: 'short',
        day:   'numeric',
      });
    }
  
    /*  Check if task matches a search query  */
    matchesSearch(query) {
      const q = query.toLowerCase().trim();
      if (!q) return true;
      return (
        this.title.toLowerCase().includes(q) ||
        this.description.toLowerCase().includes(q)
      );
    }
  
    /*  Serialize to plain object (for localStorage)  */
    toJSON() {
      return {
        id:          this.id,
        title:       this.title,
        description: this.description,
        priority:    this.priority,
        category:    this.category,
        completed:   this.completed,
        createdAt:   this.createdAt,
        updatedAt:   this.updatedAt,
      };
    }
  
    /*  Rebuild a Task instance from a plain object  */
    static fromJSON(obj) {
      const task       = new Task(obj.title, obj.description, obj.priority, obj.category);
      task.id          = obj.id;
      task.completed   = obj.completed;
      task.createdAt   = obj.createdAt;
      task.updatedAt   = obj.updatedAt;
      return task;
    }
  
    /*  Validate raw form input before creating/updating  */
    static validate({ title, priority, category }) {
      const errors = {};
  
      if (!title || title.trim().length === 0) {
        errors.title = 'Title is required.';
      } else if (title.trim().length > 100) {
        errors.title = 'Title must be 100 characters or fewer.';
      }
  
      const validPriorities = ['low', 'medium', 'high'];
      if (!priority || !validPriorities.includes(priority)) {
        errors.priority = 'Please select a priority.';
      }
  
      const validCategories = ['Personal', 'Work', 'Urgent', 'Learning'];
      if (!category || !validCategories.includes(category)) {
        errors.category = 'Please select a category.';
      }
  
      return {
        valid:  Object.keys(errors).length === 0,
        errors,
      };
    }
  }