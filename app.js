/* 
   TASKR  ·  app.js
   UI Controller — wires everything together
   DOM manipulation, event handling, rendering
 */

   'use strict';

   /* INIT */
   const manager = new TaskManager();
   
   // App state
   const state = {
     activeCategory: 'all',
     activeSort:     'newest',
     searchQuery:    '',
     editingId:      null,         // null = add mode, string = edit mode
     theme:          'dark',
   };
   
   /* DOM REFERENCES */
   const $ = id => document.getElementById(id);
   
   const dom = {
     // Layout
     sidebar:        $('sidebar'),
     sidebarOverlay: $('sidebarOverlay'),
     sidebarClose:   $('sidebarClose'),
     menuBtn:        $('menuBtn'),
   
     // Topbar
     searchInput:    $('searchInput'),
     searchClear:    $('searchClear'),
     openFormBtn:    $('openFormBtn'),
   
     // Page head
     pageEyebrow:    $('pageEyebrow'),
     pageTitle:      $('pageTitle'),
     filterStatus:   $('filterStatus'),
   
     // Task list
     taskList:       $('taskList'),
     emptyState:     $('emptyState'),
     noResults:      $('noResults'),
   
     // Stats
     statTotal:      $('statTotal'),
     statActive:     $('statActive'),
     statDone:       $('statDone'),
   
     // Category counts
     countAll:       $('countAll'),
     countPersonal:  $('countPersonal'),
     countWork:      $('countWork'),
     countUrgent:    $('countUrgent'),
     countLearning:  $('countLearning'),
   
     // Modal
     modalOverlay:   $('modalOverlay'),
     modalTitle:     $('modalTitle'),
     modalClose:     $('modalClose'),
     taskForm:       $('taskForm'),
     taskId:         $('taskId'),
     taskTitle:      $('taskTitle'),
     taskDesc:       $('taskDesc'),
     taskCategory:   $('taskCategory'),
     charCount:      $('charCount'),
     saveBtn:        $('saveBtn'),
     cancelBtn:      $('cancelBtn'),
   
     // Error spans
     titleError:     $('titleError'),
     priorityError:  $('priorityError'),
     categoryError:  $('categoryError'),
   
     // Theme
     themeToggle:    $('themeToggle'),
     themeIcon:      $('themeIcon'),
   
     // Toast
     toastContainer: $('toastContainer'),
   };
   
   /* 
      RENDER
    */
   
   /** Re-render the task list and all sidebar counts/stats */
   function render() {
     const tasks = manager.getTasks({
       category: state.activeCategory,
       search:   state.searchQuery,
       sort:     state.activeSort,
     });
   
     renderTaskList(tasks);
     renderStats();
     renderCounts();
     renderPageHead();
   }
   
   /** Render task cards into the list */
   function renderTaskList(tasks) {
     dom.taskList.innerHTML = '';
   
     const total     = manager.getTasks({ category: state.activeCategory }).length;
     const hasSearch = state.searchQuery.trim().length > 0;
   
     if (total === 0) {
       // No tasks exist at all
       dom.emptyState.style.display  = 'flex';
       dom.noResults.style.display   = 'none';
       dom.taskList.style.display    = 'none';
       return;
     }
   
     // Tasks exist but search/filter returned nothing
     if (tasks.length === 0) {
       dom.emptyState.style.display  = 'none';
       dom.noResults.style.display   = 'flex';
       dom.taskList.style.display    = 'none';
       return;
     }
   
     // Normal — show list
     dom.emptyState.style.display  = 'none';
     dom.noResults.style.display   = 'none';
     dom.taskList.style.display    = 'flex';
   
     tasks.forEach(task => dom.taskList.appendChild(createTaskCard(task)));
   }
   
   /** Build a task card element */
   function createTaskCard(task) {
     const li = document.createElement('li');
     li.className = `task-card${task.completed ? ' completed' : ''}`;
     li.dataset.id       = task.id;
     li.dataset.priority = task.priority;
   
     li.innerHTML = `
       <button class="task-check" data-id="${task.id}" aria-label="${task.completed ? 'Mark incomplete' : 'Mark complete'}" title="${task.completed ? 'Mark incomplete' : 'Mark complete'}">
         ${task.completed ? '✓' : ''}
       </button>
       <div class="task-body">
         <p class="task-title">${escapeHTML(task.title)}</p>
         ${task.description ? `<p class="task-desc">${escapeHTML(task.description)}</p>` : ''}
         <div class="task-meta">
           <span class="priority-badge ${task.priority}">${task.priority}</span>
           <span class="cat-badge ${task.category}">${task.category}</span>
           <span class="task-date">${task.formattedDate}</span>
         </div>
       </div>
       <div class="task-actions">
         <button class="task-btn edit"   data-id="${task.id}" aria-label="Edit task"   title="Edit">✎</button>
         <button class="task-btn delete" data-id="${task.id}" aria-label="Delete task" title="Delete">✕</button>
       </div>
     `;
   
     return li;
   }
   
   /** Update sidebar stats strip */
   function renderStats() {
     const { total, active, done } = manager.getStats();
     dom.statTotal.textContent  = total;
     dom.statActive.textContent = active;
     dom.statDone.textContent   = done;
   }
   
   /** Update all category counts */
   function renderCounts() {
     const counts = manager.getCounts();
     dom.countAll.textContent      = counts.all;
     dom.countPersonal.textContent = counts.Personal;
     dom.countWork.textContent     = counts.Work;
     dom.countUrgent.textContent   = counts.Urgent;
     dom.countLearning.textContent = counts.Learning;
   }
   
   /** Update page heading based on active category */
   function renderPageHead() {
     const catLabels = {
       all:      ['( ALL TASKS )',      'Everything.'],
       Personal: ['( PERSONAL )',       'Personal.'],
       Work:     ['( WORK )',           'Work.'],
       Urgent:   ['( URGENT )',         'Urgent.'],
       Learning: ['( LEARNING )',       'Learning.'],
     };
     const [eyebrow, title] = catLabels[state.activeCategory] ?? catLabels.all;
     dom.pageEyebrow.textContent = eyebrow;
     dom.pageTitle.textContent   = title;
   
     const tasks = manager.getTasks({
       category: state.activeCategory,
       search:   state.searchQuery,
       sort:     state.activeSort,
     });
   
     if (state.searchQuery.trim()) {
       dom.filterStatus.textContent = `${tasks.length} result${tasks.length !== 1 ? 's' : ''} for "${state.searchQuery}"`;
     } else {
       dom.filterStatus.textContent = `${tasks.length} task${tasks.length !== 1 ? 's' : ''}`;
     }
   }
   
   
   /* MODAL*/
   
   function openModal(mode = 'add', taskId = null) {
     clearFormErrors();
     dom.taskForm.reset();
     resetCategoryDropdown();
     dom.charCount.textContent = '0 / 500';
   
     if (mode === 'edit' && taskId) {
       const task = manager.getTask(taskId);
       if (!task) return;
       state.editingId           = taskId;
       dom.modalTitle.textContent = 'Edit Task';
       dom.saveBtn.textContent    = 'Save Changes';
       dom.taskId.value           = taskId;
       dom.taskTitle.value        = task.title;
       dom.taskDesc.value         = task.description;
       setCategoryValue(task.category);
       dom.charCount.textContent  = `${task.description.length} / 500`;
   
       // Set priority radio
       const radio = dom.taskForm.querySelector(`input[name="priority"][value="${task.priority}"]`);
       if (radio) radio.checked = true;
   
     } else {
       state.editingId            = null;
       dom.modalTitle.textContent = 'New Task';
       dom.saveBtn.textContent    = 'Add Task';
       dom.taskId.value           = '';
       resetCategoryDropdown();
       // Default: medium priority
       dom.taskForm.querySelector('input[value="medium"]').checked = true;
     }
   
     dom.modalOverlay.hidden = false;
     dom.taskTitle.focus();
     document.body.style.overflow = 'hidden';
   }
   
   function closeModal() {
     dom.modalOverlay.hidden = true;
     state.editingId = null;
     clearFormErrors();
     document.body.style.overflow = '';
   }
   
   
   /* CUSTOM CATEGORY DROPDOWN */
   
   const categorySelect   = $('categorySelect');
   const categoryDropdown = $('categoryDropdown');
   const categoryVal      = $('categoryVal');
   const categoryInput    = $('taskCategory');  // hidden input
   
   function openCategoryDropdown() {
     categorySelect.classList.add('open');
     categorySelect.setAttribute('aria-expanded', 'true');
   }
   
   function closeCategoryDropdown() {
     categorySelect.classList.remove('open');
     categorySelect.setAttribute('aria-expanded', 'false');
   }
   
   function setCategoryValue(value) {
     categoryInput.value   = value;
     categoryVal.textContent = value;
     categoryVal.classList.add('selected');
     // Mark selected item
     categoryDropdown.querySelectorAll('.cs-item').forEach(item => {
       item.classList.toggle('selected', item.dataset.value === value);
     });
     closeCategoryDropdown();
     // Clear error
     dom.categoryError.textContent = '';
   }
   
   function resetCategoryDropdown() {
     categoryInput.value = '';
     categoryVal.textContent = 'Pick one…';
     categoryVal.classList.remove('selected');
     categoryDropdown.querySelectorAll('.cs-item').forEach(i => i.classList.remove('selected'));
   }
   
   // Toggle open/close
   categorySelect.addEventListener('click', e => {
     if (e.target.closest('.cs-item')) return; // handled below
     categorySelect.classList.contains('open') ? closeCategoryDropdown() : openCategoryDropdown();
   });
   
   // Select item
   categoryDropdown.querySelectorAll('.cs-item').forEach(item => {
     item.addEventListener('click', () => setCategoryValue(item.dataset.value));
   });
   
   // Keyboard support
   categorySelect.addEventListener('keydown', e => {
     if (e.key === 'Enter' || e.key === ' ') {
       e.preventDefault();
       categorySelect.classList.contains('open') ? closeCategoryDropdown() : openCategoryDropdown();
     }
     if (e.key === 'Escape') closeCategoryDropdown();
   });
   
   // Close when clicking outside
   document.addEventListener('click', e => {
     if (!categorySelect.contains(e.target)) closeCategoryDropdown();
   });
   
   
   
   dom.taskForm.addEventListener('submit', e => {
     e.preventDefault();
   
     const title    = dom.taskTitle.value;
     const desc     = dom.taskDesc.value;
     const priority = dom.taskForm.querySelector('input[name="priority"]:checked')?.value ?? '';
     const category = dom.taskCategory.value;
   
     // Validate
     const { valid, errors } = Task.validate({ title, priority, category });
     if (!valid) {
       showFormErrors(errors);
       return;
     }
   
     clearFormErrors();
   
     if (state.editingId) {
       // ── Edit mode ──
       const updated = manager.updateTask(state.editingId, { title, description: desc, priority, category });
       if (updated) {
         closeModal();
         render();
         showToast('Task updated', `"${updated.title}" has been updated.`, 'info');
         if (manager.isHighPriority(updated)) {
           setTimeout(() => showToast('⚠ High Priority', `"${updated.title}" is high priority!`, 'warning'), 400);
         }
       }
     } else {
       // ── Add mode ──
       const task = manager.addTask(title, desc, priority, category);
       closeModal();
       render();
       showToast('Task added', `"${task.title}" has been created.`, 'success');
       if (manager.isHighPriority(task)) {
         setTimeout(() => showToast('⚠ High Priority', `"${task.title}" needs urgent attention!`, 'warning'), 400);
       }
     }
   });
   
   
   /* FORM VALIDATION UI */
   
   function showFormErrors(errors) {
     if (errors.title) {
       dom.titleError.textContent = errors.title;
       dom.taskTitle.classList.add('error');
     }
     if (errors.priority) {
       dom.priorityError.textContent = errors.priority;
     }
     if (errors.category) {
       dom.categoryError.textContent = errors.category;
       dom.taskCategory.classList.add('error');
     }
   }
   
   function clearFormErrors() {
     dom.titleError.textContent    = '';
     dom.priorityError.textContent = '';
     dom.categoryError.textContent = '';
     dom.taskTitle.classList.remove('error');
     dom.taskCategory.classList.remove('error');
   }
   
   // Live clear errors on input
   dom.taskTitle.addEventListener('input', () => {
     if (dom.taskTitle.value.trim()) {
       dom.titleError.textContent = '';
       dom.taskTitle.classList.remove('error');
     }
   });
   
   dom.taskCategory.addEventListener('change', () => {
     dom.categoryError.textContent = '';
     dom.taskCategory.classList.remove('error');
   });
   
   // Char counter for description
   dom.taskDesc.addEventListener('input', () => {
     dom.charCount.textContent = `${dom.taskDesc.value.length} / 500`;
   });
   
   
   /* TASK LIST EVENT DELEGATION */
   
   dom.taskList.addEventListener('click', e => {
     const checkBtn  = e.target.closest('.task-check');
     const editBtn   = e.target.closest('.task-btn.edit');
     const deleteBtn = e.target.closest('.task-btn.delete');
   
     if (checkBtn) {
       const id   = checkBtn.dataset.id;
       const task = manager.toggleComplete(id);
       if (task) {
         render();
         const msg = task.completed ? 'Marked as complete.' : 'Marked as active.';
         showToast(task.completed ? 'Done! ✓' : 'Back to active', msg, task.completed ? 'success' : 'info');
       }
       return;
     }
   
     if (editBtn) {
       openModal('edit', editBtn.dataset.id);
       return;
     }
   
     if (deleteBtn) {
       const id   = deleteBtn.dataset.id;
       const task = manager.getTask(id);
       if (!task) return;
       // Animate out
       const card = deleteBtn.closest('.task-card');
       card.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
       card.style.opacity    = '0';
       card.style.transform  = 'translateX(40px)';
       setTimeout(() => {
         manager.deleteTask(id);
         render();
         showToast('Task deleted', `"${task.title}" was removed.`, 'info');
       }, 240);
     }
   });
   
   
   /* SEARCH */
   
   let searchTimer = null;
   
   dom.searchInput.addEventListener('input', () => {
     const q = dom.searchInput.value;
     state.searchQuery = q;
     dom.searchClear.hidden = !q;
   
     clearTimeout(searchTimer);
     searchTimer = setTimeout(render, 200);   // debounce 200ms
   });
   
   dom.searchClear.addEventListener('click', () => {
     dom.searchInput.value  = '';
     state.searchQuery      = '';
     dom.searchClear.hidden = true;
     dom.searchInput.focus();
     render();
   });
   
   
   /* CATEGORY FILTER */
   
   document.querySelectorAll('.cat-btn').forEach(btn => {
     btn.addEventListener('click', () => {
       document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
       btn.classList.add('active');
       state.activeCategory = btn.dataset.cat;
       render();
       // Close sidebar on mobile after selecting
       if (window.innerWidth <= 768) closeSidebar();
     });
   });
   
   
   /* SORT */
   
   document.querySelectorAll('.sort-btn').forEach(btn => {
     btn.addEventListener('click', () => {
       document.querySelectorAll('.sort-btn').forEach(b => b.classList.remove('active'));
       btn.classList.add('active');
       state.activeSort = btn.dataset.sort;
       render();
     });
   });
   
   
   /* MODAL OPEN / CLOSE EVENTS */
   
   dom.openFormBtn.addEventListener('click', () => openModal('add'));
   dom.modalClose.addEventListener('click',  closeModal);
   dom.cancelBtn.addEventListener('click',   closeModal);
   
   // Close on overlay click
   dom.modalOverlay.addEventListener('click', e => {
     if (e.target === dom.modalOverlay) closeModal();
   });
   
   // Close on Escape key
   document.addEventListener('keydown', e => {
     if (e.key === 'Escape' && !dom.modalOverlay.hidden) closeModal();
   });
   
   
   /* SIDEBAR (mobile) */
   
   function openSidebar() {
     dom.sidebar.classList.add('open');
     dom.sidebarOverlay.classList.add('show');
     document.body.style.overflow = 'hidden';
   }
   
   function closeSidebar() {
     dom.sidebar.classList.remove('open');
     dom.sidebarOverlay.classList.remove('show');
     document.body.style.overflow = '';
   }
   
   dom.menuBtn.addEventListener('click',        openSidebar);
   dom.sidebarClose.addEventListener('click',   closeSidebar);
   dom.sidebarOverlay.addEventListener('click', closeSidebar);
   
   
   /* THEME TOGGLE */
   
   function applyTheme(theme) {
     document.documentElement.dataset.theme = theme;
     state.theme = theme;
     dom.themeIcon.textContent = theme === 'dark' ? '◑' : '●';
     localStorage.setItem('taskr_theme', theme);
   }
   
   dom.themeToggle.addEventListener('click', () => {
     applyTheme(state.theme === 'dark' ? 'light' : 'dark');
   });
   
   // Load saved theme on startup
   (function loadTheme() {
     const saved = localStorage.getItem('taskr_theme') ?? 'dark';
     applyTheme(saved);
   })();
   
   
   /* TOAST NOTIFICATIONS */
   
   /**
    * Show a toast notification.
    * @param {string} title
    * @param {string} message
    * @param {'success'|'warning'|'info'} type
    * @param {number} duration  ms before auto-dismiss (default 4000)
    */
   function showToast(title, message, type = 'info', duration = 4000) {
     const icons = { success: '✓', warning: '⚠', info: 'ℹ' };
   
     const toast = document.createElement('div');
     toast.className = `toast ${type}`;
     toast.setAttribute('role', 'alert');
     toast.innerHTML = `
       <span class="toast-icon">${icons[type] ?? 'ℹ'}</span>
       <div class="toast-body">
         <p class="toast-title">${escapeHTML(title)}</p>
         <p class="toast-msg">${escapeHTML(message)}</p>
       </div>
     `;
   
     dom.toastContainer.appendChild(toast);
   
     // Auto dismiss
     const dismiss = () => {
       toast.classList.add('hide');
       toast.addEventListener('animationend', () => toast.remove(), { once: true });
     };
   
     const timer = setTimeout(dismiss, duration);
   
     // Click to dismiss early
     toast.addEventListener('click', () => {
       clearTimeout(timer);
       dismiss();
     });
   }
   
   
   /* UTILITY */
   
   /** Escape HTML to prevent XSS */
   function escapeHTML(str) {
     if (!str) return '';
     return str
       .replace(/&/g, '&amp;')
       .replace(/</g, '&lt;')
       .replace(/>/g, '&gt;')
       .replace(/"/g, '&quot;')
       .replace(/'/g, '&#039;');
   }
   
   
   /* SEED DATA (first visit only) */
   
   function seedIfEmpty() {
     const existing = manager.getTasks();
     if (existing.length > 0) return;
   
     const seeds = [
       { title: 'Review assignment brief',       desc: 'Go through all requirements carefully before starting.',          priority: 'high',   cat: 'Work'     },
       { title: 'Build Task class',              desc: 'Define properties: title, description, priority, category.',      priority: 'high',   cat: 'Work'     },
       { title: 'Morning run',                   desc: '5km run before 8am.',                                            priority: 'medium', cat: 'Personal' },
       { title: 'Read JS OOP chapter',           desc: 'Covers classes, private fields, and inheritance.',               priority: 'medium', cat: 'Learning' },
       { title: 'Fix responsive nav bug',        desc: 'Hamburger not showing on screens below 768px.',                  priority: 'high',   cat: 'Urgent'   },
       { title: 'Grocery shopping',              desc: 'Milk, eggs, bread, coffee, and spinach.',                        priority: 'low',    cat: 'Personal' },
     ];
   
     seeds.forEach(s => manager.addTask(s.title, s.desc, s.priority, s.cat));
   }
   
   
   /* BOOTSTRAP */
   seedIfEmpty();
   render();