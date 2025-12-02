class TeamCalendar {
    constructor() {
        this.calendar = null;
        this.init();
    }

    init() {
        // Initialize when calendar section is shown
        this.setupIntersectionObserver();
    }

    setupIntersectionObserver() {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting && entry.target.id === 'calendarSection' && !this.calendar) {
                    this.renderCalendar();
                }
            });
        });

        const section = document.getElementById('calendarSection');
        if (section) observer.observe(section);
    }

    renderCalendar() {
        const calendarEl = document.getElementById('calendar');
        if (!calendarEl) return;

        this.calendar = new FullCalendar.Calendar(calendarEl, {
            initialView: 'dayGridMonth',
            headerToolbar: {
                left: 'prev,next today',
                center: 'title',
                right: 'dayGridMonth,timeGridWeek,timeGridDay'
            },
            events: [
                {
                    title: 'Team Meeting',
                    start: new Date().toISOString().split('T')[0] + 'T10:00:00',
                    color: '#4F46E5'
                },
                {
                    title: 'Project Deadline',
                    start: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
                    color: '#EF4444'
                },
                {
                    title: 'Alice - Leave',
                    start: new Date(Date.now() + 86400000 * 5).toISOString().split('T')[0],
                    color: '#F59E0B'
                }
            ],
            height: 'auto',
            themeSystem: 'standard'
        });

        this.calendar.render();
    }
}

// Initialize
window.teamCalendar = new TeamCalendar();
