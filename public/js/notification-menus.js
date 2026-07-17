(() => {
    'use strict';

    const menuSelector = '.notification-row-menu, .portal-notify-menu';
    const menus = Array.from(document.querySelectorAll(menuSelector));

    if (menus.length === 0) {
        return;
    }

    const notificationBell = document.getElementById('notifyBell');
    const notificationBody = document.querySelector('.portal-notify-body');

    const positionPortalMenu = (menu) => {
        if (!menu.classList.contains('portal-notify-menu')) {
            return;
        }

        const panel = menu.querySelector('.portal-notify-menu-panel');
        const trigger = menu.querySelector('summary');
        const scrollBody = menu.closest('.portal-notify-body');

        if (!panel || !trigger || !scrollBody) {
            return;
        }

        const panelRect = panel.getBoundingClientRect();
        const triggerRect = trigger.getBoundingClientRect();
        const bodyRect = scrollBody.getBoundingClientRect();
        const spaceBelow = bodyRect.bottom - triggerRect.top;
        const spaceAbove = triggerRect.bottom - bodyRect.top;
        const shouldOpenUpward = spaceBelow < panelRect.height && spaceAbove > spaceBelow;

        menu.classList.toggle('is-dropup', shouldOpenUpward);
    };

    const closeMenu = (menu) => {
        menu.removeAttribute('open');
        menu.classList.remove('is-dropup');
    };

    const closeMenus = (except = null) => {
        menus.forEach((menu) => {
            if (menu !== except && menu.open) {
                closeMenu(menu);
            }
        });
    };

    menus.forEach((menu) => {
        menu.addEventListener('toggle', () => {
            if (!menu.open) {
                menu.classList.remove('is-dropup');
                return;
            }

            closeMenus(menu);
            positionPortalMenu(menu);

            if (
                !menu.classList.contains('portal-notify-menu')
                && notificationBell?.getAttribute('aria-expanded') === 'true'
            ) {
                window.bootstrap?.Dropdown?.getOrCreateInstance(notificationBell)?.hide();
            }
        });
    });

    document.addEventListener('click', (event) => {
        if (event.target instanceof Element && event.target.closest(menuSelector)) {
            return;
        }

        closeMenus();
    });

    window.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape') {
            return;
        }

        const openMenus = menus.filter((menu) => menu.open);

        if (openMenus.length === 0) {
            return;
        }

        const activeMenu = openMenus.find((menu) => menu.contains(document.activeElement))
            || openMenus[openMenus.length - 1];

        event.preventDefault();
        event.stopPropagation();
        closeMenus();
        activeMenu.querySelector('summary')?.focus();
    }, true);

    notificationBell?.addEventListener('show.bs.dropdown', () => {
        closeMenus();
    });

    notificationBell?.addEventListener('hidden.bs.dropdown', () => {
        menus
            .filter((menu) => menu.classList.contains('portal-notify-menu'))
            .forEach(closeMenu);
    });

    notificationBody?.addEventListener('scroll', () => {
        const openPortalMenu = menus.find((menu) => (
            menu.open && menu.classList.contains('portal-notify-menu')
        ));

        if (openPortalMenu) {
            positionPortalMenu(openPortalMenu);
        }
    }, { passive: true });

    window.addEventListener('resize', () => {
        const openPortalMenu = menus.find((menu) => (
            menu.open && menu.classList.contains('portal-notify-menu')
        ));

        if (openPortalMenu) {
            positionPortalMenu(openPortalMenu);
        }
    });
})();
