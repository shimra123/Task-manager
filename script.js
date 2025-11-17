
const addTaskBtn = document.getElementById('addTaskBtn');
const taskModal = document.getElementById('taskModal');
const closeModal = document.getElementById('closeModal');
const cancelBtn = document.getElementById('cancelBtn');
const taskForm = document.getElementById('taskForm');
const taskList = document.getElementById('taskList');
const emptyState = document.getElementById('emptyState');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const filterOptions = document.querySelectorAll('.filter-option');
const themeToggle = document.getElementById('themeToggle');
const liveClock = document.getElementById('liveClock');
const currentTime = document.getElementById('currentTime');
const currentDate = document.getElementById('currentDate');
const miniCalendar = document.getElementById('miniCalendar');
const lineChart = document.getElementById('lineChart');
const achievementsGrid = document.getElementById('achievementsGrid');
const progressFill = document.getElementById('progressFill');
const completionRate = document.getElementById('completionRate');
const completedCount = document.getElementById('completedCount');
const pendingCount = document.getElementById('pendingCount');
const highPriorityCount = document.getElementById('highPriorityCount');
const dueTodayCount = document.getElementById('dueTodayCount');


const totalTasksEl = document.getElementById('totalTasks');
const completedTasksEl = document.getElementById('completedTasks');
const pendingTasksEl = document.getElementById('pendingTasks');
const overdueTasksEl = document.getElementById('overdueTasks');


let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentFilter = 'all';
let currentSearch = '';
let currentTheme = localStorage.getItem('theme') || 'light';

// Achievements 
const achievements = [
    {
        id: 'first_task',
        title: 'First Step',
        description: 'Create your first task',
        icon: 'fas fa-star',
        condition: (tasks) => tasks.length >= 1
    },
    {
        id: 'task_master',
        title: 'Task Master',
        description: 'Complete 5 tasks',
        icon: 'fas fa-trophy',
        condition: (tasks) => tasks.filter(t => t.status === 'completed').length >= 5
    },
    {
        id: 'early_bird',
        title: 'Early Bird',
        description: 'Complete 3 tasks before due date',
        icon: 'fas fa-clock',
        condition: (tasks) => {
            const completedOnTime = tasks.filter(task => {
                if (task.status !== 'completed' || !task.dueDate) return false;
                const completedAt = new Date(task.updatedAt || task.createdAt);
                const dueDate = new Date(task.dueDate);
                return completedAt <= dueDate;
            });
            return completedOnTime.length >= 3;
        }
    },
    {
        id: 'productive',
        title: 'Productive',
        description: 'Complete 10 tasks in total',
        icon: 'fas fa-bolt',
        condition: (tasks) => tasks.filter(t => t.status === 'completed').length >= 10
    },
    {
        id: 'organized',
        title: 'Organized',
        description: 'Create tasks in all priority levels',
        icon: 'fas fa-layer-group',
        condition: (tasks) => {
            const priorities = new Set(tasks.map(t => t.priority));
            return priorities.has('low') && priorities.has('medium') && priorities.has('high');
        }
    },
    {
        id: 'consistency',
        title: 'Consistency',
        description: 'Complete tasks for 3 consecutive days',
        icon: 'fas fa-calendar-check',
        condition: (tasks) => {
            const completedTasks = tasks.filter(t => t.status === 'completed');
            if (completedTasks.length < 3) return false;
            
            const dates = completedTasks.map(t => {
                const date = new Date(t.updatedAt || t.createdAt);
                return date.toDateString();
            });
            
            const uniqueDates = [...new Set(dates)].sort();
            let consecutive = 1;
            
            for (let i = 1; i < uniqueDates.length; i++) {
                const prev = new Date(uniqueDates[i-1]);
                const curr = new Date(uniqueDates[i]);
                const diff = (curr - prev) / (1000 * 60 * 60 * 24);
                
                if (diff === 1) {
                    consecutive++;
                    if (consecutive >= 3) return true;
                } else {
                    consecutive = 1;
                }
            }
            
            return false;
        }
    }
];


function init() {
    setTheme(currentTheme);
    
   
    if (tasks.length === 0) {
        addSampleData();
    }
    
    renderTasks();
    updateStats();
    updateProgress();
    updateAchievements();
    updateClock();
    generateCalendar();
    generateLineChart();
    updateQuickStats();
    
    // Update clock 
    setInterval(updateClock, 1000);
    
    // Update calendar 
    setInterval(() => {
        generateCalendar();
        generateLineChart();
        updateQuickStats();
    }, 30000);
    
    
    addTaskBtn.addEventListener('click', openAddTaskModal);
    closeModal.addEventListener('click', closeTaskModal);
    cancelBtn.addEventListener('click', closeTaskModal);
    taskForm.addEventListener('submit', handleTaskSubmit);
    searchBtn.addEventListener('click', handleSearch);
    themeToggle.addEventListener('click', toggleTheme);
    
    searchInput.addEventListener('keyup', (e) => {
        if (e.key === 'Enter') handleSearch();
    });
    
    filterOptions.forEach(option => {
        option.addEventListener('click', () => {
           
            filterOptions.forEach(opt => opt.classList.remove('active'));
            
            option.classList.add('active');
            currentFilter = option.dataset.filter;
            renderTasks();
        });
    });
    
  
    window.addEventListener('click', (e) => {
        if (e.target === taskModal) {
            closeTaskModal();
        }
    });
}


function addSampleData() {
    const today = new Date();
    const sampleTasks = [
        {
            id: '1',
            title: 'Complete Project Proposal',
            description: 'Finish the client project proposal document',
            dueDate: today.toISOString().split('T')[0],
            dueTime: '17:00',
            priority: 'high',
            status: 'todo',
            createdAt: new Date().toISOString()
        },
        {
            id: '2', 
            title: 'Team Meeting',
            description: 'Weekly team sync meeting',
            dueDate: new Date(today.getTime() + 86400000).toISOString().split('T')[0],
            dueTime: '10:00',
            priority: 'high',
            status: 'todo',
            createdAt: new Date().toISOString()
        },
        {
            id: '3',
            title: 'Code Review',
            description: 'Review pull requests from team',
            dueDate: new Date(today.getTime() + 2 * 86400000).toISOString().split('T')[0],
            priority: 'medium',
            status: 'inprogress',
            createdAt: new Date().toISOString()
        },
        {
            id: '4',
            title: 'Design Mockups',
            description: 'Create UI mockups for new feature',
            dueDate: new Date(today.getTime() - 86400000).toISOString().split('T')[0],
            priority: 'high',
            status: 'completed',
            createdAt: new Date().toISOString()
        },
        {
            id: '5',
            title: 'Documentation',
            description: 'Update project documentation',
            dueDate: new Date(today.getTime() + 3 * 86400000).toISOString().split('T')[0],
            priority: 'low',
            status: 'todo',
            createdAt: new Date().toISOString()
        }
    ];
    
    tasks = sampleTasks;
    localStorage.setItem('tasks', JSON.stringify(tasks));
}


function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
    
    const icon = themeToggle.querySelector('i');
    const text = themeToggle.querySelector('span');
    
    if (theme === 'dark') {
        icon.className = 'fas fa-sun';
        text.textContent = 'Light Mode';
    } else {
        icon.className = 'fas fa-moon';
        text.textContent = 'Dark Mode';
    }
}

function toggleTheme() {
    currentTheme = currentTheme === 'light' ? 'dark' : 'light';
    setTheme(currentTheme);
}


function updateProgress() {
    const total = tasks.length;
    const completed = tasks.filter(task => task.status === 'completed').length;
    const pending = total - completed;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    completionRate.textContent = `${rate}%`;
    progressFill.style.width = `${rate}%`;
    completedCount.textContent = completed;
    pendingCount.textContent = pending;
}


function updateAchievements() {
    const unlockedAchievements = JSON.parse(localStorage.getItem('achievements')) || [];
    
    achievementsGrid.innerHTML = achievements.map(achievement => {
        const isUnlocked = unlockedAchievements.includes(achievement.id) || achievement.condition(tasks);
        
        if (isUnlocked && !unlockedAchievements.includes(achievement.id)) {
            unlockedAchievements.push(achievement.id);
            localStorage.setItem('achievements', JSON.stringify(unlockedAchievements));
        }
        
        return `
            <div class="achievement ${isUnlocked ? 'unlocked' : 'locked'}" 
                 title="${achievement.description}">
                <div class="achievement-icon">
                    <i class="${achievement.icon}"></i>
                </div>
                <div class="achievement-title">${achievement.title}</div>
                <div class="achievement-desc">${achievement.description}</div>
            </div>
        `;
    }).join('');
}


function updateClock() {
    const now = new Date();
    const time = now.toLocaleTimeString();
    const date = now.toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    });
    
    currentTime.textContent = time;
    currentDate.textContent = date;
}


function generateCalendar() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const today = now.getDate();
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDay = firstDay.getDay();
    
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                       'July', 'August', 'September', 'October', 'November', 'December'];
    
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    
    let calendarHTML = `
        <div class="calendar-header">
            <span>${monthNames[month]} ${year}</span>
        </div>
        <div class="calendar-grid">
    `;
    
    
    dayNames.forEach(day => {
        calendarHTML += `<div class="calendar-day">${day}</div>`;
    });
    
   
    for (let i = 0; i < startingDay; i++) {
        calendarHTML += `<div class="calendar-date"></div>`;
    }
    

    for (let day = 1; day <= daysInMonth; day++) {
        const hasTasks = tasks.some(task => {
            if (!task.dueDate) return false;
            const dueDate = new Date(task.dueDate);
            return dueDate.getDate() === day && 
                   dueDate.getMonth() === month && 
                   dueDate.getFullYear() === year;
        });
        
        const isToday = day === today;
        const dateClass = `calendar-date ${isToday ? 'today' : ''} ${hasTasks ? 'has-tasks' : ''}`;
        
        calendarHTML += `<div class="${dateClass}">${day}</div>`;
    }
    
    calendarHTML += '</div>';
    miniCalendar.innerHTML = calendarHTML;
}


function generateLineChart() {
    const now = new Date();
    const days = [];
    
    // Get last 7 days including today
    for (let i = 6; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(now.getDate() - i);
        days.push(date);
    }
    
    const dayNames = days.map(date => 
        date.toLocaleDateString('en-US', { weekday: 'short' })
    );
    
    // Count high priority tasks for each day
    const taskCounts = days.map(date => {
        return tasks.filter(task => {
            if (!task.dueDate || task.priority !== 'high') return false;
            const dueDate = new Date(task.dueDate);
            return dueDate.toDateString() === date.toDateString();
        }).length;
    });
    
    const maxCount = Math.max(...taskCounts, 1); 
  
    lineChart.innerHTML = '';
    
    
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", "100%");
    svg.setAttribute("viewBox", "0 0 400 200");
    
   
    let points = '';
    taskCounts.forEach((count, index) => {
        const x = 50 + (index * 50);
        const y = 160 - (count / maxCount * 120);
        points += `${x},${y} `;
    });
    
    const polyline = document.createElementNS(svgNS, "polyline");
    polyline.setAttribute("points", points);
    polyline.setAttribute("fill", "none");
    polyline.setAttribute("stroke", "var(--accent)");
    polyline.setAttribute("stroke-width", "3");
    polyline.setAttribute("stroke-linecap", "round");
    polyline.setAttribute("stroke-linejoin", "round");
    svg.appendChild(polyline);
    
   
    taskCounts.forEach((count, index) => {
        const x = 50 + (index * 50);
        const y = 160 - (count / maxCount * 120);
        
      
        const circle = document.createElementNS(svgNS, "circle");
        circle.setAttribute("cx", x);
        circle.setAttribute("cy", y);
        circle.setAttribute("r", "6");
        circle.setAttribute("fill", "var(--accent)");
        circle.setAttribute("stroke", "white");
        circle.setAttribute("stroke-width", "2");
        circle.setAttribute("class", "chart-point");
        circle.setAttribute("data-count", count);
        circle.setAttribute("data-day", dayNames[index]);
        svg.appendChild(circle);
        
      
        const valueText = document.createElementNS(svgNS, "text");
        valueText.setAttribute("x", x);
        valueText.setAttribute("y", y - 15);
        valueText.setAttribute("text-anchor", "middle");
        valueText.setAttribute("fill", "white");
        valueText.setAttribute("font-size", "12");
        valueText.setAttribute("font-weight", "bold");
        valueText.textContent = count;
        svg.appendChild(valueText);
        
      
        const dayText = document.createElementNS(svgNS, "text");
        dayText.setAttribute("x", x);
        dayText.setAttribute("y", 185);
        dayText.setAttribute("text-anchor", "middle");
        dayText.setAttribute("fill", "var(--gray)");
        dayText.setAttribute("font-size", "11");
        dayText.textContent = dayNames[index];
        svg.appendChild(dayText);
    });
    
    
    const pointsElements = svg.querySelectorAll('.chart-point');
    pointsElements.forEach(point => {
        point.addEventListener('mouseenter', function() {
            const count = this.getAttribute('data-count');
            const day = this.getAttribute('data-day');
            
           
            const tooltip = document.createElementNS(svgNS, "text");
            tooltip.setAttribute("x", this.getAttribute('cx'));
            tooltip.setAttribute("y", this.getAttribute('cy') - 25);
            tooltip.setAttribute("text-anchor", "middle");
            tooltip.setAttribute("fill", "white");
            tooltip.setAttribute("font-size", "10");
            tooltip.setAttribute("class", "chart-tooltip");
            tooltip.textContent = `${count} tasks on ${day}`;
            svg.appendChild(tooltip);
        });
        
        point.addEventListener('mouseleave', function() {
            const tooltip = svg.querySelector('.chart-tooltip');
            if (tooltip) {
                svg.removeChild(tooltip);
            }
        });
    });
    
    lineChart.appendChild(svg);
}


function updateQuickStats() {
    const today = new Date().toDateString();
    
    const highPriorityTasks = tasks.filter(task => 
        task.priority === 'high' && task.status !== 'completed'
    ).length;
    
    const dueTodayTasks = tasks.filter(task => {
        if (!task.dueDate || task.status === 'completed') return false;
        return new Date(task.dueDate).toDateString() === today;
    }).length;
    
    highPriorityCount.textContent = highPriorityTasks;
    dueTodayCount.textContent = dueTodayTasks;
}

// Countdown timer
function getCountdownTimer(dueDate, dueTime) {
    if (!dueDate) return null;
    
    const now = new Date();
    let deadline = new Date(dueDate);
    
    if (dueTime) {
        const [hours, minutes] = dueTime.split(':');
        deadline.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    } else {
        deadline.setHours(23, 59, 59, 999);
    }
    
    const diff = deadline - now;
    
    if (diff <= 0) {
        return { text: 'Overdue!', class: 'urgent' };
    }
    
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    
    if (days > 0) {
        return { text: `${days}d ${hours}h`, class: days <= 1 ? 'warning' : 'normal' };
    } else if (hours > 0) {
        return { text: `${hours}h left`, class: 'urgent' };
    } else {
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        return { text: `${minutes}m left`, class: 'urgent' };
    }
}


function renderTasks() {
    let filteredTasks = tasks;
    
    
    if (currentFilter !== 'all') {
        if (['todo', 'inprogress', 'completed'].includes(currentFilter)) {
            filteredTasks = filteredTasks.filter(task => task.status === currentFilter);
        } else if (['high', 'medium', 'low'].includes(currentFilter)) {
            filteredTasks = filteredTasks.filter(task => task.priority === currentFilter);
        }
    }
    
    
    if (currentSearch) {
        const searchTerm = currentSearch.toLowerCase();
        filteredTasks = filteredTasks.filter(task => 
            task.title.toLowerCase().includes(searchTerm) || 
            task.description.toLowerCase().includes(searchTerm)
        );
    }
    
    
    taskList.innerHTML = '';
    
    if (filteredTasks.length === 0) {
        taskList.appendChild(emptyState);
        emptyState.style.display = 'block';
        return;
    }
    
    emptyState.style.display = 'none';
    
    
    filteredTasks.forEach(task => {
        const taskItem = document.createElement('div');
        taskItem.className = 'task-item';
        taskItem.dataset.id = task.id;
        
        
        let countdownHTML = '';
        const countdown = getCountdownTimer(task.dueDate, task.dueTime);
        if (countdown) {
            countdownHTML = `<div class="countdown-timer ${countdown.class}">${countdown.text}</div>`;
        }
        
        
        let statusBadge = '';
        if (task.status === 'todo') {
            statusBadge = '<span class="status-badge status-todo">To Do</span>';
        } else if (task.status === 'inprogress') {
            statusBadge = '<span class="status-badge status-inprogress">In Progress</span>';
        } else if (task.status === 'completed') {
            statusBadge = '<span class="status-badge status-completed">Completed</span>';
        }
        
        
        let priorityDot = '';
        if (task.priority === 'high') {
            priorityDot = '<span class="priority-dot priority-high"></span>';
        } else if (task.priority === 'medium') {
            priorityDot = '<span class="priority-dot priority-medium"></span>';
        } else if (task.priority === 'low') {
            priorityDot = '<span class="priority-dot priority-low"></span>';
        }
        
        taskItem.innerHTML = `
            <div class="task-info">
                <div class="task-title">
                    ${priorityDot}
                    ${task.title}
                    ${statusBadge}
                    ${countdownHTML}
                </div>
                <div class="task-description">${task.description}</div>
                <div class="task-meta">
                    <div class="task-due-date">
                        <i class="far fa-calendar"></i> ${task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No due date'}
                        ${task.dueTime ? ` at ${task.dueTime}` : ''}
                    </div>
                    <div class="task-priority">
                        <i class="fas fa-flag"></i> ${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)} Priority
                    </div>
                </div>
            </div>
            <div class="task-actions">
                <button class="task-action-btn complete" title="Mark as Complete">
                    <i class="fas fa-check"></i>
                </button>
                <button class="task-action-btn edit" title="Edit Task">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="task-action-btn delete" title="Delete Task">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        
        taskList.appendChild(taskItem);
        
        
        const completeBtn = taskItem.querySelector('.complete');
        const editBtn = taskItem.querySelector('.edit');
        const deleteBtn = taskItem.querySelector('.delete');
        
        completeBtn.addEventListener('click', () => toggleTaskStatus(task.id));
        editBtn.addEventListener('click', () => openEditTaskModal(task.id));
        deleteBtn.addEventListener('click', () => deleteTask(task.id));
    });
}


function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(task => task.status === 'completed').length;
    const pending = total - completed;
    
    const now = new Date();
    const overdue = tasks.filter(task => {
        if (!task.dueDate || task.status === 'completed') return false;
        const dueDate = new Date(task.dueDate);
        return dueDate < now;
    }).length;
    
    totalTasksEl.textContent = total;
    completedTasksEl.textContent = completed;
    pendingTasksEl.textContent = pending;
    overdueTasksEl.textContent = overdue;
}


function openAddTaskModal() {
    document.getElementById('modalTitle').textContent = 'Add New Task';
    taskForm.reset();
    document.getElementById('taskId').value = '';
    

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    document.getElementById('taskDueDate').value = tomorrow.toISOString().split('T')[0];
    
    taskModal.style.display = 'flex';
}


function openEditTaskModal(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    
    document.getElementById('modalTitle').textContent = 'Edit Task';
    document.getElementById('taskId').value = task.id;
    document.getElementById('taskTitle').value = task.title;
    document.getElementById('taskDescription').value = task.description;
    document.getElementById('taskDueDate').value = task.dueDate;
    document.getElementById('taskDueTime').value = task.dueTime || '';
    document.getElementById('taskPriority').value = task.priority;
    document.getElementById('taskStatus').value = task.status;
    
    taskModal.style.display = 'flex';
}


function closeTaskModal() {
    taskModal.style.display = 'none';
}


function handleTaskSubmit(e) {
    e.preventDefault();
    
    const taskId = document.getElementById('taskId').value;
    const title = document.getElementById('taskTitle').value.trim();
    const description = document.getElementById('taskDescription').value.trim();
    const dueDate = document.getElementById('taskDueDate').value;
    const dueTime = document.getElementById('taskDueTime').value;
    const priority = document.getElementById('taskPriority').value;
    const status = document.getElementById('taskStatus').value;
    
    if (!title) {
        alert('Please enter a task title');
        return;
    }
    
    if (taskId) {
        
        const taskIndex = tasks.findIndex(t => t.id === taskId);
        if (taskIndex !== -1) {
            tasks[taskIndex] = {
                ...tasks[taskIndex],
                title,
                description,
                dueDate,
                dueTime,
                priority,
                status,
                updatedAt: new Date().toISOString()
            };
        }
    } else {
       
        const newTask = {
            id: Date.now().toString(),
            title,
            description,
            dueDate,
            dueTime,
            priority,
            status,
            createdAt: new Date().toISOString()
        };
        
        tasks.unshift(newTask);
    }
    
    
    localStorage.setItem('tasks', JSON.stringify(tasks));
    
  
    renderTasks();
    updateStats();
    updateProgress();
    updateAchievements();
    generateCalendar();
    generateLineChart();
    updateQuickStats();
    closeTaskModal();
}

// task status (complete/incomplete)
function toggleTaskStatus(taskId) {
    const taskIndex = tasks.findIndex(t => t.id === taskId);
    if (taskIndex === -1) return;
    
    if (tasks[taskIndex].status === 'completed') {
        tasks[taskIndex].status = 'todo';
    } else {
        tasks[taskIndex].status = 'completed';
        tasks[taskIndex].updatedAt = new Date().toISOString();
    }
    
    // Save to localStorage
    localStorage.setItem('tasks', JSON.stringify(tasks));
    
    
    renderTasks();
    updateStats();
    updateProgress();
    updateAchievements();
    generateLineChart();
    updateQuickStats();
}

// Delete a task
function deleteTask(taskId) {
    if (!confirm('Are you sure you want to delete this task?')) return;
    
    tasks = tasks.filter(t => t.id !== taskId);
    
   
    localStorage.setItem('tasks', JSON.stringify(tasks));
    
  
    renderTasks();
    updateStats();
    updateProgress();
    updateAchievements();
    generateCalendar();
    generateLineChart();
    updateQuickStats();
}

// search
function handleSearch() {
    currentSearch = searchInput.value.trim();
    renderTasks();
}


document.addEventListener('DOMContentLoaded', init);