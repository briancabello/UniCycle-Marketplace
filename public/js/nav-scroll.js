// Hide-on-scroll-down, show-on-scroll-up navbar.
// Single scroll listener (wheel/touch handlers previously fought inertia
// scrolling and kept the bar hidden on scroll-up).
document.addEventListener('DOMContentLoaded', () => {
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;

    const JITTER = 8;      // ignore sub-8px movements (trackpad noise)
    const MIN_HIDE_Y = 140; // never hide near the top of the page

    let lastScrollY = window.scrollY || 0;
    let ticking = false;

    const hasOpenMenu = () =>
        Boolean(navbar.querySelector('.navbar-collapse.show, .dropdown-menu.show'));

    const update = () => {
        const y = window.scrollY || 0;
        const delta = y - lastScrollY;

        if (Math.abs(delta) > JITTER) {
            if (y < MIN_HIDE_Y || delta < 0 || hasOpenMenu()) {
                navbar.classList.remove('navbar--hidden');
            } else {
                navbar.classList.add('navbar--hidden');
            }
            lastScrollY = y;
        }

        ticking = false;
    };

    window.addEventListener('scroll', () => {
        if (!ticking) {
            window.requestAnimationFrame(update);
            ticking = true;
        }
    }, { passive: true });

    // Keyboard users tabbing into the nav must always see it.
    navbar.addEventListener('focusin', () => {
        navbar.classList.remove('navbar--hidden');
    });

    navbar.classList.remove('navbar--hidden');
});
