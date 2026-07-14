(() => {
    const form = document.querySelector('[data-case-wizard]');
    if (!form) return;

    const panels = [...form.querySelectorAll('[data-step-panel]')];
    const indicators = [...document.querySelectorAll('[data-step-indicator]')];
    const errorSummary = document.getElementById('report-error');
    const objectSelect = document.getElementById('reportObject');
    const targetType = document.getElementById('reportTargetType');
    const targetId = document.getElementById('reportTargetId');
    const conversationId = document.getElementById('reportConversationId');
    let step = 1;

    const showError = (message, field) => {
        errorSummary.textContent = message;
        errorSummary.hidden = false;
        errorSummary.focus({ preventScroll: true });
        errorSummary.scrollIntoView({ block: 'center', behavior: 'smooth' });
        if (field) field.setAttribute('aria-invalid', 'true');
    };

    const clearError = () => {
        errorSummary.hidden = true;
        errorSummary.textContent = '';
        form.querySelectorAll('[aria-invalid="true"]').forEach((field) => field.removeAttribute('aria-invalid'));
    };

    const syncTarget = () => {
        const option = objectSelect?.selectedOptions?.[0];
        if (!option?.dataset.type) return;
        targetType.value = option.dataset.type;
        targetId.value = option.dataset.id;
        conversationId.value = option.dataset.conversationId || '';
    };

    const validateStep = () => {
        clearError();
        if (step === 1 && (!targetType.value || !targetId.value)) {
            showError('Choose a marketplace object before continuing.', objectSelect);
            return false;
        }
        if (step === 2) {
            const reason = form.querySelector('input[name="reason"]:checked');
            const body = document.getElementById('reportBody');
            if (!reason) {
                showError('Choose the reason that best matches this concern.', form.querySelector('input[name="reason"]'));
                return false;
            }
            if (!body.value.trim()) {
                showError('Describe what happened before reviewing the report.', body);
                return false;
            }
        }
        return true;
    };

    const updateReview = () => {
        const selectedOption = objectSelect?.selectedOptions?.[0];
        const attachedLabel = document.querySelector('.case-attached-context')?.dataset.contextLabel;
        const reason = form.querySelector('input[name="reason"]:checked');
        document.querySelector('[data-review-context]').textContent = selectedOption?.dataset.label || attachedLabel || 'Not selected';
        document.querySelector('[data-review-reason]').textContent = reason?.closest('label')?.innerText.trim() || 'Not selected';
        document.querySelector('[data-review-urgent]').textContent = form.elements.immediateDanger.checked ? 'Yes — urgent' : 'No';
        document.querySelector('[data-review-body]').textContent = document.getElementById('reportBody').value.trim();
    };

    const setStep = (nextStep) => {
        step = nextStep;
        clearError();
        panels.forEach((panel) => {
            panel.hidden = Number(panel.dataset.stepPanel) !== step;
        });
        indicators.forEach((indicator) => {
            const indicatorStep = Number(indicator.dataset.stepIndicator);
            indicator.classList.toggle('is-active', indicatorStep === step);
            indicator.classList.toggle('is-complete', indicatorStep < step);
            if (indicatorStep === step) indicator.setAttribute('aria-current', 'step');
            else indicator.removeAttribute('aria-current');
        });
        if (step === 3) updateReview();
        const legend = panels.find((panel) => Number(panel.dataset.stepPanel) === step)?.querySelector('legend');
        legend?.setAttribute('tabindex', '-1');
        legend?.focus({ preventScroll: true });
        legend?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    };

    objectSelect?.addEventListener('change', syncTarget);
    form.addEventListener('click', (event) => {
        if (event.target.closest('[data-next-step]')) {
            if (validateStep()) setStep(Math.min(3, step + 1));
        }
        if (event.target.closest('[data-previous-step]')) setStep(Math.max(1, step - 1));
    });
    form.addEventListener('submit', (event) => {
        const confirm = document.getElementById('confirmReport');
        if (!confirm.checked) {
            event.preventDefault();
            showError('Confirm that the report is accurate before submitting.', confirm);
        }
    });
})();
