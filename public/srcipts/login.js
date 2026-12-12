const loginForm = document.getElementById('loginForm');
const submitButton = loginForm?.querySelector('[type="submit"]');

loginForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    submitButton.disabled = true;

    const response = await fetch(loginForm.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(loginForm))
    }).catch(() => null);

    if (response?.redirected) {
        window.location.href = '/';
    } else if (response) {
        window.alert(await response.text());
    } else {
        window.alert('Could not contact the server.');
    }

    submitButton.disabled = false;
});
