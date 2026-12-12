const memeGrid = document.querySelector('.desni .memes');
let lastMeme = memeGrid?.lastElementChild;
let isLoading = false;
let hasMoreMemes = true;

function isInViewport(element) {
    const rect = element.getBoundingClientRect();
    return rect.top >= 0 &&
        rect.left >= 0 &&
        rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
        rect.right <= (window.innerWidth || document.documentElement.clientWidth);
}

document.querySelector('.desni')?.addEventListener('scroll', () => {
    if (lastMeme && isInViewport(lastMeme) && !isLoading && hasMoreMemes) {
        loadMoreMemes();
    }
}, { passive: true });

async function loadMoreMemes() {
    isLoading = true;

    try {
        const response = await fetch(`/more_memes?n=${memeGrid.childElementCount}`);
        if (!response.ok) {
            throw new Error(`Could not load more memes (${response.status})`);
        }

        const memes = await response.json();
        if (memes.length === 0) {
            hasMoreMemes = false;
            return;
        }

        memes.forEach((meme) => {
            const link = document.createElement('a');
            link.className = 'link';
            link.href = `./meme=${encodeURIComponent(meme.id)}`;

            const image = document.createElement('img');
            image.className = 'meme';
            image.src = `./id_memea=${encodeURIComponent(meme.id)}`;
            image.alt = 'Meme';

            link.appendChild(image);
            memeGrid.appendChild(link);
        });

        lastMeme = memeGrid.lastElementChild;
    } catch (error) {
        console.error(error);
    } finally {
        isLoading = false;
    }
}
