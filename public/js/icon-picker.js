document.addEventListener('DOMContentLoaded', () => {

    const gridContainer = document.getElementById('iconGrid');

    // 1. SAFETY CHECK:
    // If we are on a page without the picker, stop here.
    // (This 'return' is now valid because it is inside a function)
    if (!gridContainer || !window.UNICYCLE_ICONS) return;

    // 2. DOM ELEMENTS
    const searchInput = document.getElementById('iconSearch');
    const hiddenInput = document.getElementById('iconInput');
    const triggerDisplay = document.getElementById('triggerIconDisplay');
    const triggerName = document.getElementById('triggerIconName');
    const noIconsMsg = document.getElementById('noIconsFound');
    const pickerModalEl = document.getElementById('iconPickerModal');

    // 3. RENDER FUNCTION
    function renderIcons(filter = "") {
        gridContainer.innerHTML = "";
        const lowerFilter = filter.toLowerCase().trim();
        let count = 0;

        window.UNICYCLE_ICONS.forEach(icon => {
            // Filter by Name OR Tags
            if (icon.name.toLowerCase().includes(lowerFilter) || icon.tags.includes(lowerFilter)) {
                count++;

                // Create Column
                const col = document.createElement('div');
                col.className = 'col';

                // Create Button
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'icon-option-btn w-100 h-100 p-3 d-flex flex-column align-items-center justify-content-center gap-2';

                // Visual Content
                btn.innerHTML = `
                    <i class="${icon.class} fs-3 text-uc-primary"></i>
                    <span class="small text-muted text-truncate w-100 text-center fw-medium">${icon.name}</span>
                `;

                // Click Event
                btn.addEventListener('click', () => {
                    selectIcon(icon.class);
                });

                col.appendChild(btn);
                gridContainer.appendChild(col);
            }
        });

        // Toggle Empty State
        if (count === 0) noIconsMsg.classList.remove('d-none');
        else noIconsMsg.classList.add('d-none');
    }

    // 4. SELECTION LOGIC
    function selectIcon(iconClass) {
        hiddenInput.value = iconClass;

        if (triggerDisplay) {
            triggerDisplay.innerHTML = `<i class="${iconClass}"></i>`;
        }

        const modalInstance = bootstrap.Modal.getOrCreateInstance(pickerModalEl);
        modalInstance.hide();
    }

    // 5. INITIALIZATION
    renderIcons();

    // Search Listener
    searchInput.addEventListener('input', (e) => renderIcons(e.target.value));

    // UX: Focus search when modal opens
    pickerModalEl.addEventListener('shown.bs.modal', () => {
        searchInput.focus();
    });

});