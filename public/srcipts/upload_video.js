const videoForm = document.getElementById('videoForm');
const videoFile = document.getElementById('video-file');
const videoFileName = document.getElementById('video-file-name');
const videoStatus = document.getElementById('video-status');
const videoSubmit = document.getElementById('video-submit');

videoFile?.addEventListener('change', () => {
    const file = videoFile.files[0];
    videoFileName.textContent = file ? file.name : 'MP4 or another supported video format';
});

videoForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    videoSubmit.disabled = true;
    videoStatus.textContent = 'Uploading...';

    const response = await fetch(videoForm.action, {
        method: 'POST',
        body: new FormData(videoForm)
    }).catch(() => null);

    if (!response) {
        videoStatus.textContent = 'The upload could not be completed.';
    } else if (response.ok) {
        videoStatus.textContent = 'Video uploaded successfully.';
        window.location.href = '/';
    } else {
        videoStatus.textContent = await response.text();
    }

    videoSubmit.disabled = false;
});