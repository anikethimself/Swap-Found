const themeToggle = document.getElementById('theme-toggle');
const toggleIcon = themeToggle ? themeToggle.querySelector('.toggle-icon') : null;

function getPreferredTheme() {
    const saved = localStorage.getItem('swapfound-theme');
    if (saved) return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    if (toggleIcon) {
        toggleIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
    }
    localStorage.setItem('swapfound-theme', theme);
}

applyTheme(getPreferredTheme());

if (themeToggle) {
    themeToggle.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme');
        applyTheme(current === 'dark' ? 'light' : 'dark');
    });
}

document.querySelectorAll('[data-dashboard-category]').forEach((button) => {
    button.addEventListener('click', () => {
        localStorage.setItem('preferred-item-category', button.dataset.dashboardCategory);
        window.location.href = 'dashboard.html';
    });
});

function handleNavigation() {
    const user = JSON.parse(localStorage.getItem('user') || 'null');
    const navLogin = document.getElementById('nav-login');
    const navSignup = document.getElementById('nav-signup');
    const navDashboard = document.getElementById('nav-dashboard');

    if (user) {
        if (navLogin) navLogin.classList.add('hidden');
        if (navSignup) navSignup.classList.add('hidden');
        if (navDashboard) navDashboard.classList.remove('hidden');
    } else {
        if (navLogin) navLogin.classList.remove('hidden');
        if (navSignup) navSignup.classList.remove('hidden');
        if (navDashboard) navDashboard.classList.add('hidden');
    }
}

/* Mobile Menu Toggle Logic */
const mobileToggle = document.getElementById('mobile-toggle');
const navLinks = document.querySelector('.nav-links');

if (mobileToggle && navLinks) {
    mobileToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        navLinks.classList.toggle('active');
        const icon = mobileToggle.querySelector('span');
        if (icon) {
            icon.textContent = navLinks.classList.contains('active') ? '✕' : '☰';
        }
        document.body.classList.toggle('mobile-nav-active');
    });

    // Close menu when clicking a link
    navLinks.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
            navLinks.classList.remove('active');
            document.body.classList.remove('mobile-nav-active');
            const icon = mobileToggle.querySelector('span');
            if (icon) icon.textContent = '☰';
        });
    });

    // Close menu when clicking outside
    document.addEventListener('click', (e) => {
        if (navLinks.classList.contains('active') && !navLinks.contains(e.target) && e.target !== mobileToggle) {
            navLinks.classList.remove('active');
            document.body.classList.remove('mobile-nav-active');
            const icon = mobileToggle.querySelector('span');
            if (icon) icon.textContent = '☰';
        }
    });
}

document.addEventListener('DOMContentLoaded', handleNavigation);


