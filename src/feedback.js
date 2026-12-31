window.openFeedback = function () {
  if (document.querySelector('.feedback-modal')) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'feedback-modal';
  dialog.setAttribute('aria-labelledby','feedback-title');
  dialog.innerHTML = `
    <form>
      <header><h2 id="feedback-title">Feedback</h2>
        <button type="button" aria-label="Close feedback"><svg width="20" height="20" viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" aria-hidden="true"><path d="M5 5l10 10M15 5 5 15"/></svg></button>
      </header>
      <label for="feedback-message">What would make Myo better for you?</label>
      <textarea id="feedback-message" maxlength="2000" required placeholder="How can we improve?" data-private></textarea>
      <div><span role="status"></span><span class="feedback-count">0 / 2,000</span></div>
      <button type="submit" disabled>Send feedback</button>
    </form>`;
  const form = dialog.querySelector('form');
  const field = form.querySelector('textarea');
  const status = form.querySelector('[role=status]');
  const send = form.querySelector('[type=submit]');
  const close = form.querySelector('[type=button]');
  close.onclick = () => dialog.close();
  dialog.onclose = () => dialog.remove();
  dialog.onclick = e => { if (e.target === dialog && !field.value) dialog.close(); };
  field.oninput = () => {
    form.querySelector('.feedback-count').textContent = field.value.length.toLocaleString('en-US') + ' / 2,000';
    send.disabled = !field.value.trim();
    status.textContent = '';
  };
  form.onsubmit = async e => {
    e.preventDefault();
    if (send.disabled || !field.value.trim()) return;
    send.disabled = field.readOnly = true;
    send.textContent = 'Sending…';
    try {
      const client = window.MyoApp.sbClient();
      const session = await client?.auth.getSession();
      if (session?.error) throw session.error;
      if (!session?.data.session) {
        status.textContent = 'Sign in to send feedback.';
        send.textContent = 'Sign in';
        send.disabled = field.readOnly = false;
        send.type = 'button';
        send.onclick = () => {
          window.MyoApp.sbSignIn();
          document.getElementById('signin').addEventListener('close', () => {
            send.type = 'submit';
            send.onclick = null;
            send.textContent = 'Send feedback';
            field.oninput();
          }, {once:true});
        };
        return;
      }
      const result = await client.from('product_feedback').insert({message:field.value.trim()});
      if (result.error) throw result.error;
      form.querySelector('label').textContent = 'Thank you for helping improve Myo.';
      field.hidden = true;
      form.querySelector('.feedback-count').hidden = true;
      status.textContent = 'Feedback sent.';
      send.type = 'button';
      send.textContent = 'Done';
      send.disabled = false;
      send.onclick = () => dialog.close();
      send.focus();
    } catch {
      send.disabled = field.readOnly = false;
      status.textContent = 'Couldn’t send feedback. Please try again.';
      send.textContent = 'Try again';
    }
  };
  document.body.append(dialog);
  dialog.showModal();
};
