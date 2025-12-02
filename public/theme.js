// Enhanced Theme Management System with Inline Style Support
class ThemeManager {
    constructor() {
        this.currentTheme = this.getStoredTheme() || this.getSystemPreference();
        this.init();
    }

    getStoredTheme() {
        return localStorage.getItem('theme');
    }

    getSystemPreference() {
        if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
            return 'dark';
        }
        return 'light';
    }

    init() {
        this.applyTheme(this.currentTheme);
        this.createToggleButton();
        this.watchSystemPreference();
    }

    applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
        this.currentTheme = theme;
        this.updateToggleButton();
        this.applyDashboardTheme(theme);
    }

    applyDashboardTheme(theme) {
        const isDark = theme === 'dark';

        // Update body background
        document.body.style.backgroundColor = isDark ? '#1a1a1a' : '#ffffff';
        document.body.style.color = isDark ? '#e5e5e5' : '#212529';

        // Update sidebar
        const sidebar = document.getElementById('sidebar');
        if (sidebar) {
            sidebar.style.backgroundColor = isDark ? 'rgba(45, 45, 45, 0.95)' : 'rgba(255, 255, 255, 0.7)';
            sidebar.style.color = isDark ? '#e5e5e5' : '#212529';
            sidebar.style.borderRight = isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid rgba(0, 0, 0, 0.1)';
        }

        // Update main content
        const mainContent = document.getElementById('mainContent');
        if (mainContent) {
            mainContent.style.backgroundColor = isDark ? '#1a1a1a' : '#f4f4f4';
        }

        // Update all cards
        const cards = document.querySelectorAll('.emp-card, .form-card, .card, .chat-container');
        cards.forEach(card => {
            card.style.backgroundColor = isDark ? '#2d2d2d' : '#ffffff';
            card.style.color = isDark ? '#e5e5e5' : '#212529';
            card.style.borderColor = isDark ? '#3f3f3f' : '#e9ecef';
        });

        // Update inputs
        const inputs = document.querySelectorAll('input, textarea, select');
        inputs.forEach(input => {
            input.style.backgroundColor = isDark ? '#2d2d2d' : '#ffffff';
            input.style.color = isDark ? '#e5e5e5' : '#212529';
            input.style.borderColor = isDark ? '#3f3f3f' : '#ddd';
        });

        // Update tables
        const tables = document.querySelectorAll('table');
        tables.forEach(table => {
            table.style.color = isDark ? '#e5e5e5' : '#212529';
            const ths = table.querySelectorAll('th');
            ths.forEach(th => {
                th.style.backgroundColor = isDark ? '#3f3f3f' : '#f8f9fa';
                th.style.color = isDark ? '#e5e5e5' : '#212529';
            });
        });

        // Update buttons (preserve their specific colors but adjust for dark mode)
        const buttons = document.querySelectorAll('button');
        buttons.forEach(button => {
            // Skip buttons with specific background colors (like logout, submit buttons)
            const bgColor = window.getComputedStyle(button).backgroundColor;
            if (bgColor === 'rgba(0, 0, 0, 0)' || bgColor === 'transparent') {
                button.style.backgroundColor = isDark ? '#4f46e5' : '#007bff';
                button.style.color = '#ffffff';
            }
        });

        // Update chat sidebar
        const chatSidebar = document.querySelector('.chat-sidebar');
        if (chatSidebar) {
            chatSidebar.style.backgroundColor = isDark ? '#2d2d2d' : '#ffffff';
            chatSidebar.style.borderColor = isDark ? '#3f3f3f' : '#ddd';
        }

        // Update chat users
        const chatUsers = document.querySelectorAll('.chat-user');
        chatUsers.forEach(user => {
            user.style.color = isDark ? '#e5e5e5' : '#212529';
        });

        // Update messages
        const messages = document.querySelectorAll('.message.received');
        messages.forEach(msg => {
            msg.style.backgroundColor = isDark ? '#3f3f3f' : '#e9ecef';
            msg.style.color = isDark ? '#e5e5e5' : '#212529';
        });

        // Update login overlay
        const loginOverlay = document.getElementById('loginOverlay');
        if (loginOverlay && !loginOverlay.classList.contains('hidden')) {
            const loginBox = loginOverlay.querySelector('.login-box');
            if (loginBox) {
                loginBox.style.backgroundColor = isDark ? '#2d2d2d' : '#ffffff';
                loginBox.style.color = isDark ? '#e5e5e5' : '#212529';
            }
        }

        // Update notification items
        const notificationItems = document.querySelectorAll('.notification-item');
        notificationItems.forEach(item => {
            item.style.borderColor = isDark ? '#3f3f3f' : '#555';
        });
    }

    toggleTheme() {
        const newTheme = this.currentTheme === 'dark' ? 'light' : 'dark';
        this.applyTheme(newTheme);
    }

    createToggleButton() {
        const sidebar = document.getElementById('sidebar');
        if (!sidebar) return;

        const toggleBtn = document.createElement('button');
        toggleBtn.id = 'themeToggle';
        toggleBtn.className = 'theme-toggle';
        toggleBtn.innerHTML = '🌙';
        toggleBtn.onclick = () => this.toggleTheme();
        toggleBtn.title = 'Toggle theme';
        toggleBtn.style.cssText = `
            position: absolute;
            top: 15px;
            right: 15px;
            width: 45px;
            height: 45px;
            border-radius: 50%;
            border: none;
            background: ${this.currentTheme === 'dark' ? 'rgba(79, 70, 229, 0.2)' : 'rgba(0, 123, 255, 0.1)'};
            backdrop-filter: blur(10px);
            cursor: pointer;
            font-size: 1.3rem;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: all 0.3s ease;
            z-index: 100;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        `;

        toggleBtn.onmouseenter = () => {
            toggleBtn.style.transform = 'scale(1.1) rotate(15deg)';
        };
        toggleBtn.onmouseleave = () => {
            toggleBtn.style.transform = 'scale(1) rotate(0deg)';
        };

        // Insert after the dashboard title
        const dashboardTitle = sidebar.querySelector('h2');
        if (dashboardTitle) {
            dashboardTitle.parentNode.insertBefore(toggleBtn, dashboardTitle.nextSibling);
        }
    }

    updateToggleButton() {
        const toggleBtn = document.getElementById('themeToggle');
        if (toggleBtn) {
            toggleBtn.innerHTML = this.currentTheme === 'dark' ? '☀️' : '🌙';
            toggleBtn.setAttribute('aria-label', `Switch to ${this.currentTheme === 'dark' ? 'light' : 'dark'} mode`);
            toggleBtn.style.background = this.currentTheme === 'dark' ? 'rgba(79, 70, 229, 0.2)' : 'rgba(0, 123, 255, 0.1)';
        }
    }

    watchSystemPreference() {
        if (window.matchMedia) {
            window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
                if (!localStorage.getItem('theme')) {
                    this.applyTheme(e.matches ? 'dark' : 'light');
                }
            });
        }
    }
}

// Initialize theme manager when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.themeManager = new ThemeManager();
    });
} else {
    window.themeManager = new ThemeManager();
}
