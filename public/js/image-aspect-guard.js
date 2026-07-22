(() => {
    const guardSelector = '[data-uc-image-guard]';
    const extremePortraitRatio = 2;
    const previewMaxHeight = 500;

    const classify = (image) => {
        const guard = image.closest(guardSelector);

        if (!guard) {
            return;
        }

        const hasDimensions = image.naturalWidth > 0 && image.naturalHeight > 0;
        const ratio = hasDimensions ? image.naturalHeight / image.naturalWidth : 0;
        const isExtremePortrait = ratio >= extremePortraitRatio;

        guard.classList.toggle('is-extreme-portrait', isExtremePortrait);

        if (isExtremePortrait && guard.dataset.ucImageGuard === 'preview') {
            const boundedWidth = Math.min(image.naturalWidth, previewMaxHeight / ratio);
            guard.style.setProperty('--uc-extreme-portrait-preview-width', `${boundedWidth}px`);
        } else {
            guard.style.removeProperty('--uc-extreme-portrait-preview-width');
        }
    };

    document.querySelectorAll(guardSelector).forEach((guard) => {
        const image = guard.querySelector('img');

        if (!image) {
            return;
        }

        image.addEventListener('load', () => classify(image));
        image.addEventListener('error', () => {
            guard.classList.remove('is-extreme-portrait');
            guard.style.removeProperty('--uc-extreme-portrait-preview-width');
        });

        if (image.complete) {
            classify(image);
        }
    });
})();
