// Mobile menu
const toggle = document.querySelector('.nav-toggle');
const nav = document.getElementById('nav');

function setMenu(open) {
  nav.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
}
toggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));

// Footer year
document.getElementById('year').textContent = new Date().getFullYear();

// Contact form: validates, then opens the visitor's email app with the message filled in.
// To receive messages without an email app, swap this for a Formspree or Netlify Forms setup.
const form = document.getElementById('contact-form');
const status = form.querySelector('.form-status');
const MY_EMAIL = 'umeshak506@gmail.com';

form.addEventListener('submit', event => {
  event.preventDefault();
  const fields = ['name', 'email', 'message'].map(n => form.elements[n]);
  let valid = true;

  fields.forEach(field => {
    const ok = field.value.trim() !== '' && field.checkValidity();
    field.classList.toggle('invalid', !ok);
    if (!ok) valid = false;
  });

  status.classList.toggle('error', !valid);
  if (!valid) {
    status.textContent = 'Please fill in every field with a valid email address.';
    return;
  }

  const [name, email, message] = fields.map(f => f.value.trim());
  const subject = encodeURIComponent(`Portfolio message from ${name}`);
  const body = encodeURIComponent(`${message}\n\nFrom: ${name} (${email})`);
  window.location.href = `mailto:${MY_EMAIL}?subject=${subject}&body=${body}`;

  status.textContent = 'Opening your email app to send the message.';
  form.reset();
});
