const form = document.querySelector('.register form');
const submitButton = document.getElementById('submit');
const username = document.getElementById('username-reg');
const password = document.getElementById('password-reg');
const confirmation = document.getElementById('password-reg2');

function validateForm() {
    const passwordsMatch = password.value.length >= 4 && password.value === confirmation.value;
    submitButton.disabled = !(username.value.trim().length >= 2 && passwordsMatch);
}

username?.addEventListener('input', validateForm);
password?.addEventListener('input', validateForm);
confirmation?.addEventListener('input', validateForm);
