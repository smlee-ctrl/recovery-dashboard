// ---------- Notes (Today) ----------
// Short notes saved to the Supabase "notes" table, one owner per row (row-level security).
// Free plan: at most 3 notes. The page checks before adding, and the database refuses a 4th insert anyway
// (trigger notes_free_limit), so calling the API directly can't get around it.
const NOTE_LIMIT = 3;
const NOTES = {me: null, rows: [], count: null, live: null};

async function notesUser(){
  const c = sbClient(); if (!c) return null;
  const {data, error} = await c.auth.getUser();
  return error || !data ? null : data.user;
}
// The real total, counted in the database.
async function notesCount(c, uid){
  const {count, error} = await c.from('notes').select('id', {count: 'exact', head: true}).eq('user_id', uid);
  if (error) throw error;
  return count || 0;
}
async function notesLoad(){
  const c = sbClient();
  NOTES.me = c ? await notesUser().catch(() => null) : null;
  if (!NOTES.me) { NOTES.rows = []; NOTES.count = null; renderNotes(); return; }
  try {
    const [count, list] = await Promise.all([
      notesCount(c, NOTES.me.id),
      c.from('notes').select('id,body,created_at').eq('user_id', NOTES.me.id).order('created_at', {ascending: false}).limit(50)
    ]);
    if (list.error) throw list.error;
    NOTES.count = count; NOTES.rows = list.data || []; $('notesMsg').textContent = '';
  } catch (e) { $('notesMsg').textContent = 'Couldn’t load your notes. Try again in a moment.'; }
  renderNotes(); notesLive(c);
}
// Another tab or device adding or deleting a note refreshes the card too.
function notesLive(c){
  if (NOTES.live || !NOTES.me) return;
  NOTES.live = c.channel('notes-' + NOTES.me.id)
    .on('postgres_changes', {event: '*', schema: 'public', table: 'notes', filter: 'user_id=eq.' + NOTES.me.id}, () => notesLoad())
    .subscribe();
}
function renderNotes(){
  const card = $('tdNotes'); if (!card) return;
  card.hidden = !SB_CFG;   // notes need an account, which only the web build has
  const signedIn = !!NOTES.me;
  $('notesCount').textContent = signedIn && NOTES.count != null ? String(NOTES.count) : '—';
  $('notesForm').hidden = !signedIn; $('notesOut').hidden = signedIn;
  $('notesPlan').textContent = signedIn && NOTES.count != null ? 'Free plan · ' + Math.min(NOTES.count, NOTE_LIMIT) + ' of ' + NOTE_LIMIT + ' used' : 'Free plan · ' + NOTE_LIMIT + ' notes';
  const list = $('notesList'); list.replaceChildren();
  NOTES.rows.forEach(n => {
    const li = el('li'), body = el('p'), when = el('time', null, new Date(n.created_at).toLocaleDateString('en-US', {month: 'short', day: 'numeric'}));
    when.dateTime = n.created_at; body.append(document.createTextNode(n.body), when);
    const del = el('button', 'nt-del'); del.type = 'button'; del.setAttribute('aria-label', 'Delete note: ' + n.body.slice(0, 40));
    del.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    del.onclick = () => notesDelete(n.id, del);
    li.append(body, del); list.appendChild(li);
  });
}
function notesLimit(){ const d = $('noteLimit'); if (!d.open) d.showModal(); }
async function notesAdd(e){
  e.preventDefault();
  const c = sbClient(), inp = $('noteText'), btn = $('noteAdd'), msg = $('notesMsg'), body = inp.value.trim();
  if (!body) { msg.textContent = 'Write something first.'; inp.focus(); return; }
  const me = await notesUser().catch(() => null);
  if (!c || !me) { sbSignIn(); return; }
  btn.disabled = true; msg.textContent = '';
  try {
    if (await notesCount(c, me.id) >= NOTE_LIMIT) { notesLimit(); return; }
    const {error} = await c.from('notes').insert({body});
    if (error) { if (error.hint === 'free_plan_limit' || /limit reached/i.test(error.message)) notesLimit(); else msg.textContent = 'Couldn’t save the note: ' + error.message; return; }
    inp.value = '';
    await notesLoad();
  } catch (err) { msg.textContent = 'Couldn’t save the note: ' + (err.message || 'try again') + '.'; }
  finally { btn.disabled = false; }
}
async function notesDelete(id, btn){
  const c = sbClient(), me = NOTES.me; if (!c || !me) return;
  btn.disabled = true;
  const {error} = await c.from('notes').delete().eq('id', id).eq('user_id', me.id);
  if (error) { btn.disabled = false; $('notesMsg').textContent = 'Couldn’t delete the note: ' + error.message; return; }
  await notesLoad();
}
$('notesForm').addEventListener('submit', notesAdd);
$('notesSign').addEventListener('click', () => sbSignIn());
renderNotes();
if (SB_CFG) notesLoad();
