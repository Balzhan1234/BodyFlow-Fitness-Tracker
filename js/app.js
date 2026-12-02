/* ===== BodyFlow — логика приложения ===== */
const $  = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

/* ---------- Хранилище (localStorage) ---------- */
const store = {
  get(k, d){ try{ const v = localStorage.getItem('bf_'+k); return v ? JSON.parse(v) : d; }catch{ return d; } },
  set(k, v){ try{ localStorage.setItem('bf_'+k, JSON.stringify(v)); }catch{} }
};
let user  = store.get('user', null);
let hist  = store.get('hist', []);
let theme = store.get('theme', 'dark');
let mu = 'Все', lv = 'Все', cur = 0, rating = 4, sec = 0, tid = null, tempName = '';

/* ---------- Телефон: масштаб и часы ---------- */
function fit(){
  const s = Math.min(1, (innerHeight - 48) / 844, (innerWidth - 48) / 390);
  document.documentElement.style.setProperty('--s', Math.max(.4, s));
}
addEventListener('resize', fit); fit();
function tick(){ const d = new Date(); $('#clock').textContent = d.getHours() + ':' + String(d.getMinutes()).padStart(2,'0'); }
tick(); setInterval(tick, 20000);

/* ---------- Навигация ---------- */
const MAIN = ['home','search','hist','set'];
function go(id){
  if (id !== 'detail') stopTimer();
  $$('.scr').forEach(e => e.classList.toggle('on', e.id === id));
  $('#tabs').style.display = MAIN.includes(id) ? 'flex' : 'none';
  $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === id));
  $('#frameName').textContent = $('#'+id).dataset.title || id;
  if (id === 'hist') renderHist();
  if (id === 'home') renderHome();
  $('#'+id).scrollTop = 0;
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-go]'); if (t) go(t.dataset.go);
});
$$('#tabs button').forEach(b => b.onclick = () => go(b.dataset.t));

function toast(msg){
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.id); toast.id = setTimeout(() => t.classList.remove('show'), 1800);
}

/* ---------- Показать/скрыть пароль ---------- */
const EYE_ON  = '<svg viewBox="0 0 24 24"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF = '<svg viewBox="0 0 24 24"><path d="M17.9 17.9A10.9 10.9 0 0 1 12 19C5 19 1 12 1 12a18 18 0 0 1 5.1-5.9M9.9 4.2A10 10 0 0 1 12 4c7 0 11 8 11 8a18 18 0 0 1-2.2 3.2M1 1l22 22"/></svg>';
$$('.eye').forEach(b => {
  b.innerHTML = EYE_OFF;
  b.onclick = () => {
    const i = b.parentElement.querySelector('input'), show = i.type === 'password';
    i.type = show ? 'text' : 'password'; b.innerHTML = show ? EYE_ON : EYE_OFF;
  };
});

/* ---------- Онбординг ---------- */
function chips(el, arr, isOn, fn){
  const box = $(el); box.innerHTML = '';
  arr.forEach(t => {
    const b = document.createElement('button');
    b.className = 'chip' + (isOn(t) ? ' on' : ''); b.textContent = t;
    b.onclick = () => fn(t, b); box.append(b);
  });
}
chips('#goals', GOALS, t => t === 'Набор массы', (t, b) => b.classList.toggle('on'));

/* ---------- Вход ---------- */
const okMail = v => /^\S+@\S+\.\S+$/.test(v);
function loginAs(name){ user = name; store.set('user', user); toast('Вход через ' + name); setTimeout(() => go('home'), 350); }
$('#liBtn').onclick = () => {
  const e = $('#liEmail').value.trim(), p = $('#liPass').value, err = $('#liErr');
  if (!okMail(e))  return err.textContent = 'Введи корректный email';
  if (p.length < 4) return err.textContent = 'Пароль — минимум 4 символа';
  err.textContent = '';
  user = store.get('name', '') || e.split('@')[0]; store.set('user', user); go('home');
};
$('#guestBtn').onclick = () => { user = 'Гость'; store.set('user', user); go('home'); };

/* ---------- Регистрация ---------- */
$('#suBtn').onclick = () => {
  const n = $('#suName').value.trim(), e = $('#suEmail').value.trim(), p = $('#suPass').value, p2 = $('#suPass2').value, err = $('#suErr');
  if (!n) return err.textContent = 'Введи имя';
  if (!okMail(e)) return err.textContent = 'Введи корректный email';
  if (p.length < 6) return err.textContent = 'Пароль — минимум 6 символов';
  if (p !== p2) return err.textContent = 'Пароли не совпадают';
  if (!$('#suTerms').checked) return err.textContent = 'Нужно принять условия';
  err.textContent = ''; tempName = n; $('#codeMail').textContent = e;
  $$('#otp input').forEach(i => i.value = ''); go('code'); $('#otp input').focus();
};

/* ---------- Код подтверждения ---------- */
const otp = $$('#otp input');
otp.forEach((inp, i) => {
  inp.addEventListener('input', () => {
    inp.value = inp.value.replace(/\D/g, '');
    if (inp.value && otp[i+1]) otp[i+1].focus();
  });
  inp.addEventListener('keydown', e => { if (e.key === 'Backspace' && !inp.value && otp[i-1]) otp[i-1].focus(); });
  inp.addEventListener('paste', e => {
    const d = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 4);
    if (!d) return; e.preventDefault();
    [...d].forEach((c, k) => otp[k].value = c); otp[Math.min(d.length, 3)].focus();
  });
});
$('#resend').onclick = () => toast('Код отправлен снова');
$('#codeBtn').onclick = () => {
  if (otp.some(i => !i.value)) return $('#codeErr').textContent = 'Введи все 4 цифры';
  $('#codeErr').textContent = '';
  user = tempName; store.set('user', user); store.set('name', tempName); toast('Аккаунт создан 🎉'); setTimeout(() => go('home'), 400);
};

/* ---------- Главная ---------- */
function renderHome(){
  $('#hi').textContent = user || 'Атлет';
  $('#sw').textContent = 12 + hist.length;
  $('#sk').textContent = 540 + hist.length * 120;
  $('#sm').textContent = (6.2 + hist.length * 0.75).toFixed(1);
  $('#week').innerHTML = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map((d, i) =>
    `<div class="stat"><p>${d}</p><b style="font-size:18px">${i < 3 ? '●' : '○'}</b></div>`).join('');
}

/* ---------- Упражнения ---------- */
function renderList(){
  chips('#muscles', ['Все', ...new Set(EXERCISES.map(e => e.m))], t => t === mu, t => { mu = t; renderList(); });
  chips('#levels',  ['Все','Новичок','Средний'], t => t === lv, t => { lv = t; renderList(); });
  const q = $('#q').value.toLowerCase();
  const r = EXERCISES.map((e, i) => ({ ...e, i })).filter(e =>
    (mu === 'Все' || e.m === mu) && (lv === 'Все' || e.l === lv) && e.n.toLowerCase().includes(q));
  $('#list').innerHTML = r.length
    ? r.map(e => `<div class="card ex row" onclick="openEx(${e.i})"><div><h2>${e.n}</h2><p>${e.s}</p></div><span class="badge">${e.l}</span></div>`).join('')
    : '<div class="empty"><span style="font-size:40px">🔎</span><h2>Ничего не найдено</h2><p>Попробуй другой запрос или группу мышц.</p></div>';
}
$('#q').oninput = renderList;

function openEx(i){
  cur = i; const e = EXERCISES[i];
  $('#dn').textContent = e.n;
  $('#dt').innerHTML = `<span class="badge">${e.m}</span><span class="badge">${e.l}</span>`;
  $('#dr').textContent = e.s; $('#dh').textContent = e.h;
  $('#sets').innerHTML = [1,2,3,4].map(n => `<button class="set" onclick="this.classList.toggle('done')">${n}</button>`).join('');
  stopTimer(); $('#tm').textContent = '00'; go('detail');
}

/* ---------- Таймер отдыха ---------- */
function stopTimer(){ clearInterval(tid); tid = null; const b = $('#timerBtn'); if (b) b.textContent = 'Старт'; }
$('#timerBtn').onclick = () => {
  if (tid) { stopTimer(); return; }
  sec = 60; $('#tm').textContent = sec; $('#timerBtn').textContent = 'Стоп';
  tid = setInterval(() => {
    sec--; $('#tm').textContent = sec <= 0 ? 'Go!' : sec;
    if (sec <= 0) stopTimer();
  }, 1000);
};

/* ---------- Отзыв ---------- */
function renderStars(){
  $('#stars').innerHTML = [1,2,3,4,5].map(n => `<span onclick="rating=${n};renderStars()">${n <= rating ? '★' : '☆'}</span>`).join('');
}
renderStars();
chips('#fb', FEEDBACK_TAGS, () => false, (t, b) => b.classList.toggle('on'));
$('#fbBtn').onclick = () => {
  hist.unshift({ n: EXERCISES[cur].n, r: rating, d: new Date().toLocaleDateString('ru') });
  store.set('hist', hist); toast('Спасибо за отзыв!'); go('home');
};

/* ---------- История ---------- */
function renderHist(){
  $('#hl').innerHTML = hist.length
    ? hist.map(h => `<div class="card row"><div><h2>${h.n}</h2><p>${h.d}</p></div><span style="color:var(--ac)">${'★'.repeat(h.r)}</span></div>`).join('')
    : `<div class="empty"><span style="font-size:40px">📭</span><h2>Пока пусто</h2><p>Здесь появятся завершённые тренировки.</p><button class="btn" style="width:auto;padding:12px 22px" data-go="search">Начать тренировку</button></div>`;
  $('#clearHist').style.display = hist.length ? '' : 'none';
}
$('#clearHist').onclick = () => { hist = []; store.set('hist', hist); renderHist(); toast('История очищена'); };

/* ---------- Профиль ---------- */
function applyTheme(){
  document.documentElement.dataset.theme = theme;
  $('#th').classList.toggle('on', theme === 'light'); $('#th').textContent = theme === 'light' ? 'Вкл' : 'Выкл';
}
$('#th').onclick = () => { theme = theme === 'light' ? 'dark' : 'light'; store.set('theme', theme); applyTheme(); };
$('#nt').onclick = e => { const b = e.currentTarget; b.classList.toggle('on'); b.textContent = b.classList.contains('on') ? 'Вкл' : 'Выкл'; };
$('#logout').onclick = () => { user = null; store.set('user', null); go('login'); };
function renderProfile(){ $('#pn').textContent = user || 'Атлет'; }
$$('#tabs button').forEach(b => b.addEventListener('click', renderProfile));

/* ---------- Старт ---------- */
applyTheme(); renderList(); renderProfile();
go(user ? 'home' : 'onb');
