// Mobile Menu Toggle
class MobileMenu {
    constructor() {
        this.init();
    }

    init() {
        this.createHamburgerButton();
        this.handleResize();
        window.addEventListener('resize', () => this.handleResize());
    }

    createHamburgerButton() {
        const sidebar = document.getElementById('sidebar');
        if (!sidebar) return;

        const hamburger = document.createElement('button');
        hamburger.id = 'hamburgerMenu';
        hamburger.className = 'hamburger-menu mobile-only';
        hamburger.innerHTML = `
            <span></span>
            <span></span>
            <span></span>
        `;
        hamburger.onclick = () => this.toggleSidebar();

        // Add CSS for hamburger
        const style = document.createElement('style');
        style.textContent = `
            .hamburger-menu {
                position: fixed;
                top: 15px;
                left: 15px;
                z-index: 2000;
                display: none;
                flex-direction: column;
                gap: 5px;
                background: var(--glass-bg, rgba(255,255,255,0.9));
                backdrop-filter: blur(10px);
                border: 1px solid var(--glass-border, rgba(255,255,255,0.18));
                border-radius: 8px;
                padding: 10px;
                cursor: pointer;
                box-shadow: var(--shadow-md, 0 4px 6px rgba(0,0,0,0.1));
            }

            .hamburger-menu span {
                width: 25px;
                height: 3px;
                background: var(--brand-primary, #4f46e5);
                border-radius: 2px;
                transition: all 0.3s ease;
            }

            .hamburger-menu.active span:nth-child(1) {
                transform: translateY(8px) rotate(45deg);
            }

            .hamburger-menu.active span:nth-child(2) {
                opacity: 0;
            }

            .hamburger-menu.active span:nth-child(3) {
                transform: translateY(-8px) rotate(-45deg);
            }

            @media (max-width: 768px) {
                .hamburger-menu {
                    display: flex !important;
                }

                .sidebar {
                    position: fixed;
                    left: 0;
                    top: 0;
                    height: 100vh;
                    transform: translateX(-100%);
                    transition: transform 0.3s ease;
                    z-index: 1500;
                }

                .sidebar.mobile-open {
                    transform: translateX(0);
                }

                .mobile-overlay {
                    position: fixed;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    background: rgba(0,0,0,0.5);
                    z-index: 1400;
                    display: none;
                }

                .mobile-overlay.show {
                    display: block;
                }

                .main-content {
                    width: 100% !important;
                }
            }
        `;
        document.head.appendChild(style);

        // Add to body
        document.body.appendChild(hamburger);

        // Add overlay
        const overlay = document.createElement('div');
        overlay.className = 'mobile-overlay';
        overlay.onclick = () => this.toggleSidebar();
        document.body.appendChild(overlay);
    }

    toggleSidebar() {
        const sidebar = document.getElementById('sidebar');
        const hamburger = document.getElementById('hamburgerMenu');
        const overlay = document.querySelector('.mobile-overlay');

        sidebar.classList.toggle('mobile-open');
        hamburger.classList.toggle('active');
        overlay.classList.toggle('show');
    }

    handleResize() {
        const sidebar = document.getElementById('sidebar');
        const overlay = document.querySelector('.mobile-overlay');

        if (window.innerWidth > 768) {
            sidebar?.classList.remove('mobile-open');
            overlay?.classList.remove('show');
            document.getElementById('hamburgerMenu')?.classList.remove('active');
        }
    }
}

// Skeleton Loader Utility
class SkeletonLoader {
    static showOnLoad(containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;

        const skeleton = document.createElement('div');
        skeleton.className = 'skeleton-container';
        skeleton.innerHTML = `
            <div class="skeleton skeleton-card"></div>
            <div class="skeleton skeleton-card"></div>
            <div class="skeleton skeleton-card"></div>
        `;

        container.insertAdjacentHTML('afterbegin', skeleton.outerHTML);

        return {
            remove: () => {
                container.querySelector('.skeleton-container')?.remove();
            }
        };
    }

    static createCardSkeleton() {
        return `
            <div class="emp-card skeleton-wrapper animate-pulse">
                <div class="skeleton skeleton-avatar" style="margin: 0 auto 10px;"></div>
                <div class="skeleton skeleton-text" style="width: 60%; margin: 0 auto 5px;"></div>
                <div class="skeleton skeleton-text" style="width: 80%; margin: 0 auto;"></div>
            </div>
        `;
    }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.mobileMenu = new MobileMenu();
    });
} else {
    window.mobileMenu = new MobileMenu();
}

// Export for use in other scripts
window.SkeletonLoader = SkeletonLoader;
