// Myo waitlist page.
// 1. Myo falls in from above and plays the landing clip (assets/myo/sprites/myo-landing.*, 57 frames).
// 2. He crossfades to his head-turn sheet (assets/mascots/torchbearer-directions.webp, 3 x 3 head directions),
//    says hi, and looks toward the email field to guide you there.
// 3. After that his head follows the pointer (or the focused field on touch screens).
// Emails go to the Supabase table public.waitlist, which accepts inserts only.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const stage = $('stage'), myo = $('myo'), land = $('land'), head = $('headWrap'), dir = $('dir'), face = $('face');
  const bubble = $('bubble'), shadow = document.querySelector('.wl-shadow');
  const form = $('form'), email = $('email'), submit = $('submit'), msg = $('msg');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, ms));

  // face cells in torchbearer-reactions.webp, left to right, top to bottom
  const FACE = {idle: 0, happy: 1, excited: 2, curious: 3, surprised: 4, sleepy: 5, encouraging: 6, celebrating: 7, determined: 8};
  const cellPos = k => `${(k % 3) * 50}% ${Math.floor(k / 3) * 50}%`;
  const landPos = i => `${(i % 10) / 9 * 100}% ${Math.floor(i / 10) / 5 * 100}%`;

  // ---------- speech bubble ----------
  let bubbleTimer = 0;
  function say(title, line, ms) {
    clearTimeout(bubbleTimer);
    bubble.innerHTML = '';
    if (title) { const b = document.createElement('b'); b.textContent = title; bubble.append(b); }
    if (line) bubble.append(document.createTextNode(line));
    bubble.classList.add('on');
    if (ms) bubbleTimer = setTimeout(() => bubble.classList.remove('on'), ms);
  }

  // ---------- head direction ----------
  let tracking = false, reacting = false, cell = 4, target = null, lean = 0, leanGoal = 0;
  function setCell(k) { if (k !== cell) { cell = k; dir.style.backgroundPosition = cellPos(k); } }
  function lookAt(x, y) {
    const r = stage.getBoundingClientRect();
    const hx = r.left + r.width * 0.54, hy = r.top + r.height * 0.3;   // where his head sits in the stage
    const dx = x - hx, dy = y - hy, tx = r.width * 0.2, ty = r.height * 0.22;
    const col = dx < -tx ? 0 : dx > tx ? 2 : 1;
    const row = dy < -ty ? 0 : dy > ty ? 2 : 1;
    setCell(row * 3 + col);
    leanGoal = reduce ? 0 : Math.max(-1, Math.min(1, dx / (r.width * 2.2))) * 2.6;   // a small lean, in degrees
  }
  function lookAtEl(el) { const r = el.getBoundingClientRect(); lookAt(r.left + r.width * 0.3, r.top + r.height / 2); }

  addEventListener('pointermove', e => { target = [e.clientX, e.clientY]; if (tracking && !reacting) lookAt(e.clientX, e.clientY); }, {passive: true});
  document.addEventListener('pointerleave', () => { if (tracking && !reacting) { setCell(4); leanGoal = 0; } });
  email.addEventListener('focus', () => { if (tracking && !reacting && (!target || matchMedia('(hover: none)').matches)) lookAtEl(email); });

  // the lean eases toward its goal so the head turn doesn't feel mechanical
  function tick() {
    lean += (leanGoal - lean) * 0.12;
    head.style.rotate = Math.abs(lean) < 0.01 ? '' : `${lean.toFixed(2)}deg`;
    requestAnimationFrame(tick);
  }

  // ---------- reactions ----------
  const HOP = [
    {transform: 'translate(-1.3%,3.3%) scale(1,1)', easing: 'ease-out'},
    {transform: 'translate(-1.3%,3.3%) scale(1.04,.95)', offset: .15, easing: 'cubic-bezier(.2,.7,.3,1)'},
    {transform: 'translate(-1.3%,-4%) scale(.98,1.03)', offset: .45, easing: 'cubic-bezier(.5,0,.8,.4)'},
    {transform: 'translate(-1.3%,3.3%) scale(1.03,.97)', offset: .75, easing: 'ease-out'},
    {transform: 'translate(-1.3%,3.3%) scale(1,1)'}
  ];
  async function react(name, ms, hop) {
    reacting = true;
    face.style.backgroundPosition = cellPos(FACE[name]);
    head.classList.add('react');
    if (hop && !reduce) head.animate(HOP, {duration: 620});
    await wait(ms);
    head.classList.remove('react');
    reacting = false;
    if (target) lookAt(...target); else setCell(4);
  }
  myo.addEventListener('click', () => {
    if (!tracking || reacting) return;
    react('happy', 1100, true);
    say('Hi again!', 'Pop your email in and I’ll save you a spot.', 3200);
  });

  // ---------- intro ----------
  const load = src => new Promise(res => { const i = new Image(); i.onload = i.onerror = () => res(); i.src = src; });

  async function intro() {
    const sheet = await fetch('assets/myo/sprites/myo-landing.json?v=20261226').then(r => r.json()).catch(() => null);
    await Promise.race([
      Promise.all(['assets/myo/sprites/myo-landing.webp?v=20261226', 'assets/mascots/torchbearer-directions.webp?v=20261226', 'assets/mascots/torchbearer-reactions.webp?v=20261226'].map(load)),
      wait(2500)
    ]);

    if (sheet && !reduce) {
      const frames = sheet.frames;
      // fall: the mid-air frame slides down from above the window, accelerating
      land.style.backgroundPosition = landPos(0);
      land.style.opacity = '1';
      const drop = stage.getBoundingClientRect().bottom + 40;
      await land.animate([{transform: `translateY(${-drop}px)`}, {transform: 'translateY(0)'}],
        {duration: 520, easing: 'cubic-bezier(.55,0,1,.45)'}).finished;
      shadow.classList.add('on');
      // land, kneel, look up, stand, wave
      for (let i = 1; i < frames.length; i++) {
        land.style.backgroundPosition = landPos(i);
        if (frames[i].phase === 'wave' && frames[i - 1].phase !== 'wave') say('Hi, I’m Myo.', 'Let me help you recover.');
        await wait(frames[i].duration || 60);
      }
      // hand over to the head-turn sheet; the blur hides the small difference between the two drawings
      head.classList.add('on');
      land.style.transition = 'opacity .38s cubic-bezier(.23,1,.32,1)';
      land.style.opacity = '0';
    } else {
      shadow.classList.add('on');
      head.classList.add('on');
      say('Hi, I’m Myo.', 'Let me help you recover.');
    }

    // guide: look at the email field and point the way
    await wait(reduce ? 600 : 900);
    lookAtEl(email);
    say('Want in early?', 'Drop your email here and I’ll save you a spot.', 5200);
    email.classList.add('guide');
    setTimeout(() => email.classList.remove('guide'), 1500);
    await wait(1800);
    tracking = true;
    if (target) lookAt(...target);
  }

  // ---------- form ----------
  const valid = v => v.length <= 254 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
  function note(text, kind) { msg.textContent = text; msg.className = 'wl-msg' + (kind ? ' ' + kind : ''); }

  email.addEventListener('input', () => { if (email.getAttribute('aria-invalid')) { email.removeAttribute('aria-invalid'); note(''); } });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const value = email.value.trim();
    if (!valid(value)) {
      email.setAttribute('aria-invalid', 'true');
      note('Enter an email address like name@example.com.', 'err');
      if (tracking) { react('curious', 1600); say('', 'Hmm, that email doesn’t look quite right.', 2600); }
      email.focus();
      return;
    }
    // hidden field people never see; bots that fill every input get a quiet success and nothing is saved
    const trap = form.querySelector('[name="company"]');
    if (trap && trap.value) { form.reset(); note('You’re on the list. We’ll email you when Myo opens.', 'ok'); return; }
    const client = window.supabaseClient;
    if (!client) { note('The sign-up service didn’t load. Check your connection and try again.', 'err'); return; }

    submit.disabled = true;
    note('Saving your spot…');
    const {error} = await client.from('waitlist').insert({email: value, source: 'waitlist-page'});
    submit.disabled = false;

    // 23505 = already on the list. Same answer either way, so the form doesn't reveal who has signed up.
    if (error && error.code === 'P0429') {
      note('Lots of sign-ups from your network just now. Please try again in an hour.', 'err');
      return;
    }
    if (error && error.code !== '23505') {
      note('Something went wrong on our side. Please try again in a moment.', 'err');
      if (tracking) react('sleepy', 1400);
      return;
    }
    form.reset();
    note('You’re on the list. We’ll email you when Myo opens.', 'ok');
    const done = document.getElementById('wlDone');
    if (done && matchMedia('(max-width: 1099px)').matches) { form.hidden = true; done.hidden = false; }
    if (tracking) react('celebrating', 2400, true);
    say('You’re in!', 'I’ll be in touch when it’s time to train.', 4200);
  });

  requestAnimationFrame(tick);
  intro();
})();
