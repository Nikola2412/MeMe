const dropzone = document.getElementById('dropzone');
const fileInput = document.getElementById('imgInp');
const preview = document.getElementById('preview');
const uploadButton = document.getElementById('upload-button');
const statusText = document.getElementById('upload-status');
const files = [];

function addFiles(fileList) {
    Array.from(fileList).forEach((file) => {
        if (!['image/jpeg', 'image/png'].includes(file.type)) {
            statusText.textContent = 'Only JPG and PNG images are supported.';
            return;
        }

        const item = { id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + files.length), file };
        files.push(item);

        const card = document.createElement('div');
        card.className = 'preview-item';
        card.dataset.id = item.id;

        const image = document.createElement('img');
        image.src = URL.createObjectURL(file);
        image.alt = file.name;

        const removeButton = document.createElement('button');
        removeButton.type = 'button';
        removeButton.className = 'preview-remove';
        removeButton.setAttribute('aria-label', `Remove ${file.name}`);
        removeButton.textContent = '×';
        removeButton.addEventListener('click', () => {
            const index = files.findIndex((entry) => entry.id === item.id);
            if (index !== -1) files.splice(index, 1);
            card.remove();
            syncUploadButton();
        });

        card.append(image, removeButton);
        preview.appendChild(card);
    });

    syncUploadButton();
}

function syncUploadButton() {
    uploadButton.disabled = files.length === 0;
}

dropzone?.addEventListener('click', () => fileInput.click());
dropzone?.addEventListener('dragover', (event) => {
    event.preventDefault();
    dropzone.classList.add('is-dragging');
});
dropzone?.addEventListener('dragleave', () => dropzone.classList.remove('is-dragging'));
dropzone?.addEventListener('drop', (event) => {
    event.preventDefault();
    dropzone.classList.remove('is-dragging');
    addFiles(event.dataTransfer.files);
});
fileInput?.addEventListener('change', () => addFiles(fileInput.files));

uploadButton?.addEventListener('click', async () => {
    if (!files.length) return;
    uploadButton.disabled = true;
    statusText.textContent = `Uploading 0 of ${files.length}...`;

    let uploaded = 0;
    while (files.length) {
        const item = files[0];
        const byteArray = new Uint8Array(await item.file.arrayBuffer());
        const response = await fetch('/upload_meme', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ meme: Array.from(byteArray) })
        });

        if (!response.ok) {
            statusText.textContent = await response.text();
            uploadButton.disabled = false;
            return;
        }

        uploaded += 1;
        files.shift();
        preview.querySelector(`[data-id="${item.id}"]`)?.remove();
        statusText.textContent = `Uploaded ${uploaded} of ${uploaded + files.length}`;
    }

    statusText.textContent = 'Memes uploaded successfully.';
});
