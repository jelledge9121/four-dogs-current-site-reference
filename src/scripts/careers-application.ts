const form = document.querySelector<HTMLFormElement>('form[data-application]');
if (form) {
  const button = form.querySelector<HTMLButtonElement>('button[type=submit]')!;
  const status = form.querySelector<HTMLElement>('[role=status]')!;
  const resume = form.querySelector<HTMLInputElement>('input[type=file]')!;

  for (const group of form.querySelectorAll<HTMLElement>('[data-pick-one]')) {
    const checks = [...group.querySelectorAll<HTMLInputElement>('input[type=checkbox]')];
    const validate = () => {
      checks[0].setCustomValidity(checks.some(input => input.checked) ? '' : 'Select at least one option.');
    };
    group.addEventListener('change', (event) => {
      const changed = event.target;
      if (changed instanceof HTMLInputElement && changed.checked && changed.name === 'experience[]') {
        for (const item of checks) {
          if (item !== changed && [changed.value, item.value].includes('No previous experience')) item.checked = false;
        }
      }
      validate();
    });
    window.addEventListener('pageshow', validate);
    validate();
  }

  function validateResume() {
    const file = resume.files?.[0];
    let error = '';
    if (file && !/\.pdf$/i.test(file.name)) error = 'Please choose a PDF résumé.';
    if (file && file.size > 5_000_000) error = 'Please choose a PDF smaller than 5 MB.';
    resume.setCustomValidity(error);
    return !error;
  }
  resume.addEventListener('change', () => {
    if (!validateResume()) resume.reportValidity();
  });

  function ready() {
    button.disabled = false;
    button.textContent = 'Submit application';
    form?.removeAttribute('aria-busy');
  }
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) { ready(); status.textContent = ''; }
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button.disabled || !validateResume() || !form.reportValidity()) return;
    const payload = new FormData(form);
    if (!resume.files?.length) payload.delete('resume');
    button.disabled = true;
    button.textContent = 'Submitting…';
    status.textContent = 'Sending your application. Please keep this page open.';
    form.setAttribute('aria-busy', 'true');
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 45_000);
    try {
      const response = await fetch(form.action, {
        method: 'POST', body: payload, signal: controller.signal, credentials: 'same-origin', referrerPolicy: 'no-referrer',
      });
      if (!response.ok) throw Error();
      // Some hosts serve branded error or fallback HTML with HTTP 200.
      const html = new DOMParser().parseFromString(await response.text(), 'text/html');
      if (!html.querySelector('[data-application-receipt]')) throw Error();
      window.location.replace(form.action);
    } catch {
      ready();
      status.textContent = 'We couldn’t confirm receipt. Your answers are still here. Check your connection and try again, or contact joey@4dogsentertainment.com if you’re unsure it went through.';
    } finally {
      window.clearTimeout(timeout);
    }
  });
}
