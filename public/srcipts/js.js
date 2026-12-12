const sidebar = document.querySelector('.levi');
const searchInput = document.querySelector('.search');
const closeSearchButton = document.querySelector('.close');
const accountOptions = document.querySelector('.desni .options');

function collapseSidebar() {
    if (!sidebar) return;
    sidebar.className = 'levi skracen';
    sidebar.style.marginLeft = '';
}

function toggleSidebar() {
    if (!sidebar) return;

    if (window.innerWidth < 450) {
        sidebar.classList.toggle('produzen');
        sidebar.classList.toggle('skracen');
        sidebar.style.marginLeft = sidebar.classList.contains('produzen') ? '0' : '-220px';
        return;
    }

    const isExpanded = sidebar.classList.contains('produzen');
    sidebar.className = `levi ${isExpanded ? 'skracen' : 'produzen'}`;
}

function closeSearch() {
    if (!searchInput) return;

    searchInput.value = '';
    searchInput.style.display = '';
    closeSearchButton.style.display = 'none';
    document.querySelectorAll('.nav > div').forEach((element) => {
        element.style.display = '';
    });
}

document.querySelector('.lines')?.addEventListener('click', toggleSidebar);

searchInput?.addEventListener('keypress', (event) => {
    if (event.key === 'Enter') {
        event.preventDefault();
        filterCurrentPage(searchInput.value);
    }
});
searchInput?.addEventListener('input', () => filterCurrentPage(searchInput.value));

function filterCurrentPage(query) {
    const normalizedQuery = query.trim().toLowerCase();
    const cards = document.querySelectorAll('.video, .memes a, .templates a');

    cards.forEach((card) => {
        const searchableText = card.textContent.toLowerCase();
        const hasMatchingImageName = card.querySelector('img')?.alt?.toLowerCase().includes(normalizedQuery);
        card.hidden = normalizedQuery.length > 0 && !searchableText.includes(normalizedQuery) && !hasMatchingImageName;
    });
}

document.querySelector('.lupa')?.addEventListener('click', () => {
    if (window.innerWidth > 814) return;

    document.querySelectorAll('.nav > div').forEach((element) => {
        element.style.display = 'none';
    });
    searchInput.style.display = 'block';
    closeSearchButton.style.display = 'grid';
    searchInput.focus();
});

closeSearchButton?.addEventListener('click', closeSearch);

document.querySelector('.account-button')?.addEventListener('click', (event) => {
    event.stopPropagation();
    if (!accountOptions) return;

    const isOpen = accountOptions.style.marginRight === '20px';
    accountOptions.style.marginRight = isOpen ? '-238px' : '20px';
});

document.addEventListener('click', (event) => {
    if (accountOptions && !accountOptions.contains(event.target) && !event.target.closest('.account-button')) {
        accountOptions.style.marginRight = '-238px';
    }
});

window.addEventListener('orientationchange', collapseSidebar);

if (window.innerWidth < 450) {
    collapseSidebar();
}