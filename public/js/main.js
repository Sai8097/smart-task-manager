document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('token');
    const username = localStorage.getItem('username');

    // Protect Dashboard route
    if (!token && window.location.pathname.includes('dashboard.html')) {
        window.location.href = '/';
        return;
    }

    if (username) {
        const nameDisplay = document.getElementById('userNameDisplay');
        if (nameDisplay) nameDisplay.textContent = username;
    }

    // Logout
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('token');
            localStorage.removeItem('username');
            window.location.href = '/';
        });
    }

    // Modal Logic
    const taskModal = document.getElementById('taskModal');
    const openModalBtn = document.getElementById('openTaskModalBtn');
    const closeModalBtn = document.getElementById('closeModalBtn');
    const taskForm = document.getElementById('taskForm');
    
    if (openModalBtn) {
        openModalBtn.addEventListener('click', () => {
            document.getElementById('modalTitle').textContent = 'Create Task';
            taskForm.reset();
            document.getElementById('taskId').value = '';
            taskModal.classList.add('active');
        });
    }

    if (closeModalBtn) {
        closeModalBtn.addEventListener('click', () => {
            taskModal.classList.remove('active');
        });
    }

    // Fetch and Display Tasks
    const tasksList = document.getElementById('tasksList');
    const filterRadios = document.querySelectorAll('input[name="filter"]');
    let allTasks = [];

    const fetchTasks = async () => {
        try {
            const res = await fetch('http://localhost:5000/api/tasks', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                allTasks = await res.json();
                renderTasks();
            } else if (res.status === 401) {
                // Token expired/invalid
                localStorage.removeItem('token');
                window.location.href = '/';
            }
        } catch (err) {
            console.error('Error fetching tasks', err);
        }
    };

    const renderTasks = () => {
        if (!tasksList) return;
        
        const activeFilter = document.querySelector('input[name="filter"]:checked').value;
        const filteredTasks = allTasks.filter(task => {
            if (activeFilter === 'All') return true;
            return task.status === activeFilter;
        });

        tasksList.innerHTML = '';
        
        if (filteredTasks.length === 0) {
            tasksList.innerHTML = `<div style="grid-column: 1/-1; text-align: center; color: var(--text-secondary); padding: 3rem;">No tasks found. Create one!</div>`;
            return;
        }

        filteredTasks.forEach(task => {
            const isCompleted = task.status === 'Completed';
            const dateStr = task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No due date';
            
            const card = document.createElement('div');
            card.className = `task-card ${isCompleted ? 'completed' : ''}`;
            
            card.innerHTML = `
                <div class="task-header">
                    <span class="badge badge-${task.priority}">${task.priority}</span>
                    <button class="icon-btn complete" title="Toggle Status" onclick="toggleTaskStatus('${task._id}', '${task.status}')">
                        <svg class="icon" viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                    </button>
                </div>
                <div class="task-title">${task.title}</div>
                <div class="task-desc">${task.description || ''}</div>
                <div class="task-footer">
                    <div class="due-date">
                        <svg class="icon" style="width:14px;height:14px;vertical-align:middle;margin-right:4px;" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                        ${dateStr}
                    </div>
                    <div class="task-controls">
                        <button class="icon-btn edit" onclick="editTask('${task._id}')" title="Edit">
                            <svg class="icon" viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                        </button>
                        <button class="icon-btn delete" onclick="deleteTask('${task._id}')" title="Delete">
                            <svg class="icon" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
                        </button>
                    </div>
                </div>
            `;
            tasksList.appendChild(card);
        });
    };

    filterRadios.forEach(radio => {
        radio.addEventListener('change', renderTasks);
    });

    // Handle Form Submit (Create/Update)
    if (taskForm) {
        taskForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const id = document.getElementById('taskId').value;
            const title = document.getElementById('taskTitle').value;
            const description = document.getElementById('taskDesc').value;
            const priority = document.getElementById('taskPriority').value;
            const dueDate = document.getElementById('taskDueDate').value;

            const payload = { title, description, priority, dueDate };
            
            try {
                let res;
                if (id) {
                    // Update
                    res = await fetch(`http://localhost:5000/api/tasks/${id}`, {
                        method: 'PUT',
                        headers: { 
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${token}`
                        },
                        body: JSON.stringify(payload)
                    });
                } else {
                    // Create
                    res = await fetch('http://localhost:5000/api/tasks', {
                        method: 'POST',
                        headers: { 
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${token}`
                        },
                        body: JSON.stringify(payload)
                    });
                }

                if (res.ok) {
                    taskModal.classList.remove('active');
                    fetchTasks();
                }
            } catch (err) {
                console.error('Error saving task', err);
            }
        });
    }

    // Global Functions for inline onclick handlers
    window.toggleTaskStatus = async (id, currentStatus) => {
        const newStatus = currentStatus === 'Pending' ? 'Completed' : 'Pending';
        try {
            await fetch(`http://localhost:5000/api/tasks/${id}`, {
                method: 'PUT',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ status: newStatus })
            });
            fetchTasks();
        } catch (err) {
            console.error('Error toggling status', err);
        }
    };

    window.deleteTask = async (id) => {
        if (!confirm('Are you sure you want to delete this task?')) return;
        try {
            await fetch(`http://localhost:5000/api/tasks/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            fetchTasks();
        } catch (err) {
            console.error('Error deleting task', err);
        }
    };

    window.editTask = (id) => {
        const task = allTasks.find(t => t._id === id);
        if (task) {
            document.getElementById('modalTitle').textContent = 'Edit Task';
            document.getElementById('taskId').value = task._id;
            document.getElementById('taskTitle').value = task.title;
            document.getElementById('taskDesc').value = task.description || '';
            document.getElementById('taskPriority').value = task.priority;
            if (task.dueDate) {
                document.getElementById('taskDueDate').value = task.dueDate.split('T')[0];
            }
            taskModal.classList.add('active');
        }
    };

    // Initial fetch
    if (window.location.pathname.includes('dashboard.html')) {
        fetchTasks();
    }
});
