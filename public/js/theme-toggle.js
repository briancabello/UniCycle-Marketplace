const themeToggle = document.getElementById('theme-toggle');
const themeIcon = document.getElementById('theme-icon');
const htmlElement = document.documentElement;

// 1. Function to get current preference
const getPreferredTheme = () => {
    try {
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme === 'dark' || savedTheme === 'light') return savedTheme;
    } catch (error) {
        // Fall back to the server-rendered light theme when storage is blocked.
    }
    return 'light';
};

// 2. Initial setup (Executes immediately after parsing due to defer)
const initialTheme = getPreferredTheme();
htmlElement.setAttribute('data-bs-theme', initialTheme);

// Function to update icon state
function updateIcon(theme) {
    if (!themeToggle || !themeIcon) return;
    if (theme === 'dark') {
        themeIcon.classList.remove('bi-sun-fill');
        themeIcon.classList.add('bi-moon-stars-fill');
        themeToggle.setAttribute('aria-label', 'Switch to light mode');
        themeToggle.setAttribute('aria-pressed', 'true');
    } else {
        themeIcon.classList.remove('bi-moon-stars-fill');
        themeIcon.classList.add('bi-sun-fill');
        themeToggle.setAttribute('aria-label', 'Switch to dark mode');
        themeToggle.setAttribute('aria-pressed', 'false');
    }
}

if (themeIcon) {
    updateIcon(initialTheme);
}

// 3. Click Event Listener
if (themeToggle) {
    themeToggle.addEventListener('click', () => {
        const currentTheme = htmlElement.getAttribute('data-bs-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

        htmlElement.setAttribute('data-bs-theme', newTheme);
        try {
            localStorage.setItem('theme', newTheme);
        } catch (error) {
            // Keep the in-page theme usable even when storage is unavailable.
        }
        if (themeIcon) {
            updateIcon(newTheme);
        }
    });
}
