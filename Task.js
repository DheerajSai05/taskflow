class TaskManager {
    constructor() {
        // Load saved tasks or start fresh
        this.tasks = JSON.parse(localStorage.getItem('tasks')) || [];
        this.currentFilter = 'all'; // Default filter to show all tasks
        this.init();
    }

    // Initialize: cache DOM elements, bind events, render UI
    init() {
        this.cacheElements();
        this.bindAllEvents();
        this.loadInitialSample();
        this.renderTasks();
        this.updateStats();
    }

    // Cache all relevant DOM elements for performance
    cacheElements() {
        this.form = document.getElementById('taskForm');
        this.input = document.getElementById('taskInput');
        this.prioritySelect = document.getElementById('prioritySelect');
        this.tasksContainer = document.getElementById('tasksContainer');
        this.emptyMsg = document.getElementById('emptyState');
        this.filterButtons = document.querySelectorAll('.filter-btn');
        this.totalTasksEl = document.getElementById('totalTasks');
        this.completedTasksEl = document.getElementById('completedTasks');
        this.pendingTasksEl = document.getElementById('pendingTasks');
        this.completionRateEl = document.getElementById('completionRate');
    }

    // Attach event listeners
    bindAllEvents() {
        if (this.form) {
            // Submit form to add task
            this.form.addEventListener('submit', e => {
                e.preventDefault();
                this.handleAddTask();
            });

            // Press Enter inside input to add task
            this.input?.addEventListener('keydown', e => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.handleAddTask();
                }
            });
        }

        // Filter buttons to change task view
        this.filterButtons.forEach(button => {
            button.addEventListener('click', () => {
                this.setFilter(button.dataset.filter);
            });
        });

        // Ctrl + Enter shortcut to focus input
        document.addEventListener('keydown', e => {
            if (e.ctrlKey && e.key === 'Enter') {
                this.input?.focus();
            }
        });

        // Event delegation for toggling and deleting tasks
        this.tasksContainer?.addEventListener('click', e => {
            const taskItem = e.target.closest('.task-item');
            if (!taskItem) return;
            const id = Number(taskItem.dataset.id);

            if (e.target.classList.contains('task-checkbox')) {
                this.toggleTask(id);
            } else if (e.target.classList.contains('btn-danger')) {
                this.deleteTask(id);
            }
        });
    }

    // Add a new task after validating input
    handleAddTask() {
        if (!this.input || !this.prioritySelect) return;

        const text = this.input.value.trim();
        if (!text) {
            this.notify('Please type something first.', 'error');
            this.input.focus();
            return;
        }

        const newTask = {
            id: Date.now() + Math.random(),  // Unique ID
            text,
            priority: this.prioritySelect.value,
            completed: false,
            createdAt: new Date().toISOString()
        };

        this.tasks.unshift(newTask);
        this.persist();
        this.renderTasks();
        this.updateStats();

        this.input.value = '';
        this.input.focus();

        this.notify('Added a new task!', 'success');
    }

    // Remove task by ID with a slide-out animation
    deleteTask(id) {
        const taskEl = this.tasksContainer.querySelector(`[data-id="${id}"]`);
        if (taskEl) {
            taskEl.classList.add('slide-out');
            setTimeout(() => {
                this.tasks = this.tasks.filter(task => task.id !== id);
                this.persist();
                this.renderTasks();
                this.updateStats();
                this.notify('Task removed', 'info');
            }, 300);
        } else {
            // If element not found, just remove data and update
            this.tasks = this.tasks.filter(task => task.id !== id);
            this.persist();
            this.renderTasks();
            this.updateStats();
            this.notify('Task removed', 'info');
        }
    }

    // Toggle completed status of task
    toggleTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            this.persist();
            this.renderTasks();
            this.updateStats();

            this.notify(
                task.completed ? 'Nicely done! ✔️' : 'Back to work 😅',
                task.completed ? 'success' : 'info'
            );
        }
    }

    // Set current filter and refresh UI
    setFilter(filter) {
        this.currentFilter = filter;

        // Update active button styling
        this.filterButtons.forEach(btn => btn.classList.remove('active'));
        const activeBtn = Array.from(this.filterButtons).find(btn => btn.dataset.filter === filter);
        if (activeBtn) activeBtn.classList.add('active');

        this.renderTasks();
    }

    // Get tasks filtered by current filter
    getVisibleTasks() {
        switch (this.currentFilter) {
            case 'completed':
                return this.tasks.filter(t => t.completed);
            case 'pending':
                return this.tasks.filter(t => !t.completed);
            case 'high':
            case 'medium':
            case 'low':
                return this.tasks.filter(t => t.priority === this.currentFilter);
            default:
                return this.tasks;
        }
    }

    // Render tasks in the UI
    renderTasks() {
        if (!this.tasksContainer) return;

        const visibleTasks = this.getVisibleTasks();

        // Show empty message if no tasks to show
        if (visibleTasks.length === 0) {
            this.tasksContainer.innerHTML = '';
            if (this.emptyMsg && !this.tasksContainer.contains(this.emptyMsg)) {
                this.tasksContainer.appendChild(this.emptyMsg);
            }
            return;
        }

        // Remove empty message if present
        if (this.emptyMsg && this.tasksContainer.contains(this.emptyMsg)) {
            this.emptyMsg.remove();
        }

        // Create task items HTML
        this.tasksContainer.innerHTML = visibleTasks.map(task => `
            <div class="task-item fade-in ${task.completed ? 'completed' : ''}" data-id="${task.id}">
                <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''} />
                <div class="task-content">
                    <div class="task-text">${this.escapeHTML(task.text)}</div>
                    <div class="task-meta">
                        <span class="priority-badge priority-${task.priority}">${task.priority} priority</span>
                        <span>Created: ${this.formatDate(task.createdAt)}</span>
                    </div>
                </div>
                <div class="task-actions">
                    <button class="btn btn-danger btn-small">Delete</button>
                </div>
            </div>
        `).join('');
    }

    // Update the statistics counters
    updateStats() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(t => t.completed).length;
        const pending = total - completed;
        const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

        if (this.totalTasksEl) this.totalTasksEl.textContent = total;
        if (this.completedTasksEl) this.completedTasksEl.textContent = completed;
        if (this.pendingTasksEl) this.pendingTasksEl.textContent = pending;
        if (this.completionRateEl) this.completionRateEl.textContent = `${completionRate}%`;
    }

    // Save tasks array to localStorage
    persist() {
        try {
            localStorage.setItem('tasks', JSON.stringify(this.tasks));
        } catch (error) {
            console.error('Failed to save tasks:', error);
            this.notify('Error saving tasks 😬', 'error');
        }
    }

    // Format ISO date string to human-friendly date/time
    formatDate(isoString) {
        try {
            const date = new Date(isoString);
            return date.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        } catch {
            return 'Unknown date';
        }
    }

    // Escape text to prevent HTML injection
    escapeHTML(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Show temporary notification messages on the screen
    notify(message, type = 'info') {
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 12px 20px;
            border-radius: 8px;
            background: ${type === 'success' ? '#48bb78' : type === 'error' ? '#f56565' : '#667eea'};
            color: white;
            z-index: 9999;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            animation: slideIn 0.3s ease;
        `;
        notification.textContent = message;
        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease forwards';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    // Load some starter tasks if none exist yet
    loadInitialSample() {
        if (this.tasks.length > 0) return;

        this.tasks = [
            {
                id: 1,
                text: 'Complete project documentation',
                priority: 'high',
                completed: false,
                createdAt: new Date().toISOString()
            },
            {
                id: 2,
                text: 'Review pull requests',
                priority: 'medium',
                completed: true,
                createdAt: new Date(Date.now() - 86400000).toISOString()
            },
            {
                id: 3,
                text: 'Update portfolio website',
                priority: 'low',
                completed: false,
                createdAt: new Date(Date.now() - 172800000).toISOString()
            }
        ];

        this.persist();
    }
}

// Initialize TaskManager once DOM is ready
let taskManager;

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        taskManager = new TaskManager();
        window.taskManager = taskManager;
    });
} else {
    taskManager = new TaskManager();
    window.taskManager = taskManager;
}
