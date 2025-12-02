class AnalyticsDashboard {
    constructor() {
        this.charts = {};
        this.init();
    }

    init() {
        // Initialize charts when the analytics section is shown
        this.setupIntersectionObserver();
        this.startRealTimeUpdates();
    }

    setupIntersectionObserver() {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting && entry.target.id === 'analyticsSection') {
                    this.loadDashboardData();
                }
            });
        });

        const section = document.getElementById('analyticsSection');
        if (section) observer.observe(section);
    }

    async loadDashboardData() {
        try {
            const [attendanceData, leaveData, activityData] = await Promise.all([
                fetch('/api/analytics/attendance').then(r => r.json()),
                fetch('/api/analytics/leaves').then(r => r.json()),
                fetch('/api/analytics/activity').then(r => r.json())
            ]);

            this.renderAttendanceChart(attendanceData);
            this.renderLeaveChart(leaveData);
            this.renderActivityFeed(activityData);
            this.updateSummaryCards(attendanceData, leaveData);
        } catch (error) {
            console.error('Error loading analytics:', error);
        }
    }

    renderAttendanceChart(data) {
        const ctx = document.getElementById('attendanceChart')?.getContext('2d');
        if (!ctx) return;

        if (this.charts.attendance) this.charts.attendance.destroy();

        this.charts.attendance = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Present', 'Absent', 'On Leave', 'Late'],
                datasets: [{
                    data: [data.present, data.absent, data.onLeave, data.late],
                    backgroundColor: [
                        '#10B981', // Emerald 500
                        '#EF4444', // Red 500
                        '#F59E0B', // Amber 500
                        '#6366F1'  // Indigo 500
                    ],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: getComputedStyle(document.body).getPropertyValue('--text-primary')
                        }
                    }
                }
            }
        });
    }

    renderLeaveChart(data) {
        const ctx = document.getElementById('leaveChart')?.getContext('2d');
        if (!ctx) return;

        if (this.charts.leaves) this.charts.leaves.destroy();

        this.charts.leaves = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: data.months,
                datasets: [{
                    label: 'Leave Requests',
                    data: data.counts,
                    backgroundColor: '#3B82F6',
                    borderRadius: 4
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(255, 255, 255, 0.1)'
                        },
                        ticks: {
                            color: getComputedStyle(document.body).getPropertyValue('--text-secondary')
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        },
                        ticks: {
                            color: getComputedStyle(document.body).getPropertyValue('--text-secondary')
                        }
                    }
                },
                plugins: {
                    legend: {
                        display: false
                    }
                }
            }
        });
    }

    renderActivityFeed(activities) {
        const container = document.getElementById('activityFeed');
        if (!container) return;

        container.innerHTML = activities.map(activity => `
            <div class="activity-item flex gap-3 p-3 border-b border-gray-100 dark:border-gray-700">
                <div class="activity-icon ${this.getActivityColor(activity.type)} p-2 rounded-full h-8 w-8 flex items-center justify-center">
                    ${this.getActivityIcon(activity.type)}
                </div>
                <div class="activity-content flex-1">
                    <p class="text-sm text-gray-800 dark:text-gray-200">
                        <span class="font-semibold">${activity.user}</span> ${activity.action}
                    </p>
                    <span class="text-xs text-gray-500">${new Date(activity.timestamp).toLocaleString()}</span>
                </div>
            </div>
        `).join('');
    }

    getActivityColor(type) {
        const colors = {
            'login': 'bg-green-100 text-green-600',
            'logout': 'bg-gray-100 text-gray-600',
            'leave': 'bg-yellow-100 text-yellow-600',
            'task': 'bg-blue-100 text-blue-600'
        };
        return colors[type] || 'bg-gray-100 text-gray-600';
    }

    getActivityIcon(type) {
        const icons = {
            'login': '🟢',
            'logout': '🔴',
            'leave': '📅',
            'task': '✅'
        };
        return icons[type] || '•';
    }

    updateSummaryCards(attendance, leaves) {
        // Update summary numbers if elements exist
        const elements = {
            'totalEmployees': attendance.total,
            'presentToday': attendance.present,
            'onLeaveToday': attendance.onLeave,
            'pendingLeaves': leaves.pending
        };

        for (const [id, value] of Object.entries(elements)) {
            const el = document.getElementById(id);
            if (el) el.textContent = value;
        }
    }

    startRealTimeUpdates() {
        // Poll every minute for updates
        setInterval(() => {
            if (!document.hidden && document.getElementById('analyticsSection')?.classList.contains('active')) {
                this.loadDashboardData();
            }
        }, 60000);
    }
}

// Initialize
window.analyticsDashboard = new AnalyticsDashboard();
