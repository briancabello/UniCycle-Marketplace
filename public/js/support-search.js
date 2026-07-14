(() => {
    const form = document.querySelector('[data-support-search]');
    const input = form?.querySelector('[data-support-search-input]');
    const suggestions = form?.querySelector('[data-support-search-suggestions]');
    const indexElement = document.getElementById('support-search-index');

    if (!form || !input || !suggestions || !indexElement) return;

    let articles = [];
    try {
        articles = JSON.parse(indexElement.textContent || '[]');
    } catch (error) {
        return;
    }

    const closeSuggestions = () => {
        suggestions.hidden = true;
        suggestions.replaceChildren();
        input.setAttribute('aria-expanded', 'false');
    };

    const buildSuggestion = (article) => {
        const link = document.createElement('a');
        link.href = `/support/articles/${encodeURIComponent(article.slug)}`;

        const meta = document.createElement('small');
        meta.textContent = article.category;

        const title = document.createElement('strong');
        title.textContent = article.title;

        const summary = document.createElement('span');
        summary.textContent = article.summary;

        link.append(meta, title, summary);
        return link;
    };

    const updateSuggestions = () => {
        const query = input.value.trim().toLowerCase();
        if (query.length < 2) {
            closeSuggestions();
            return;
        }

        const matches = articles
            .filter((article) => query
                .split(/\s+/)
                .filter(Boolean)
                .every((term) => article.searchText.includes(term)))
            .slice(0, 4);

        suggestions.replaceChildren();
        if (matches.length === 0) {
            const empty = document.createElement('span');
            empty.className = 'support-search-no-results';
            empty.textContent = 'No quick match. Press Search to view all results.';
            suggestions.append(empty);
        } else {
            matches.forEach((article) => suggestions.append(buildSuggestion(article)));
        }

        suggestions.hidden = false;
        input.setAttribute('aria-expanded', 'true');
    };

    input.addEventListener('input', updateSuggestions);
    input.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            closeSuggestions();
            input.focus();
        }
    });

    document.addEventListener('click', (event) => {
        if (!form.contains(event.target)) closeSuggestions();
    });
})();
