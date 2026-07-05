document.addEventListener('DOMContentLoaded', () => {
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;

    let lastScrollY = window.scrollY || 0;
    let lastTouchY = 0;
    let ticking = false;
    let revealLockedUntil = 0;
    const revealLockDuration = 450;

    const hasOpenMenu = () => {
        return Boolean(navbar.querySelector('.navbar-collapse.show, .dropdown-menu.show'));
    };

    const showNavbar = (lockReveal = false) => {
        if (lockReveal) {
            revealLockedUntil = Date.now() + revealLockDuration;
        }
        navbar.classList.remove('navbar--hidden');
    };

    const hideNavbar = () => {
        if (Date.now() < revealLockedUntil) return;
        navbar.classList.add('navbar--hidden');
    };

    const updateNavVisibility = () => {
        const currentScrollY = window.scrollY || 0;
        const distance = currentScrollY - lastScrollY;
        const isNearTop = currentScrollY < 80;

        if (isNearTop || hasOpenMenu()) {
            showNavbar();
        } else if (distance < 0) {
            showNavbar(true);
        } else if (distance > 0 && currentScrollY > 140) {
            hideNavbar();
        }

        lastScrollY = Math.max(currentScrollY, 0);
        ticking = false;
    };

    window.addEventListener('scroll', () => {
        if (!ticking) {
            window.requestAnimationFrame(updateNavVisibility);
            ticking = true;
        }
    }, { passive: true });

    window.addEventListener('wheel', (event) => {
        if (event.deltaY < 0) {
            showNavbar(true);
        } else if (event.deltaY > 0 && window.scrollY > 140 && !hasOpenMenu()) {
            hideNavbar();
        }
    }, { passive: true });

    window.addEventListener('touchstart', (event) => {
        lastTouchY = event.touches[0]?.clientY || 0;
    }, { passive: true });

    window.addEventListener('touchmove', (event) => {
        const currentTouchY = event.touches[0]?.clientY || 0;
        const isMovingDownPage = currentTouchY > lastTouchY;

        if (isMovingDownPage) {
            showNavbar(true);
        } else if (window.scrollY > 140 && !hasOpenMenu()) {
            hideNavbar();
        }

        lastTouchY = currentTouchY;
    }, { passive: true });

    navbar.addEventListener('focusin', () => {
        showNavbar();
    });

    showNavbar();
});
