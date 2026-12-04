import {seed} from './data.js?v=4ab80b6da009';
import {home, loginPage, matchesPage, newOffer, offersPage, page, profilePage, registerPage, requestsPage} from './views.js?v=3ba8eda502b1';
import {createClient} from 'https://esm.sh/@supabase/supabase-js@2';

// ВСТАВЬ СЮДА СВОИ ДАННЫЕ ИЗ SUPABASE (Project Settings -> Data API)
const SUPABASE_URL = 'https://snfbkwanjtlnjsvnallm.supabase.co';
const SUPABASE_KEY = 'sb_publishable_wWIgEI66Ftv4BlMUxH9zWQ_FNUM4aQ6';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const activeUserKey = 'secret-santa-active-user-id';
const profileLimits = {name: 60, colors: 120, hobbies: 250, activity: 250, character: 250, about: 1000, contact: 150};
const exampleIds = new Set(seed.users.map(user => user.id));
const holdsPlace = row => row.status === 'accepted' || row.status === 'pending';

let state = structuredClone(seed);
state.activeId = Number(localStorage.getItem(activeUserKey)) || null;

const find = (rows, id) => rows.find(row => row.id === id);
const nextId = rows => Math.max(0, ...rows.map(row => row.id)) + 1;
const activeUser = () => state.users.find(user => user.id === state.activeId && user.credential);
const legacyUser = user => user && !exampleIds.has(user.id) && !user.credential;
const route = () => location.hash.slice(1) || '/';

function setLocalSession(userId) {
  state.activeId = userId;
  if (userId) localStorage.setItem(activeUserKey, String(userId));
  else localStorage.removeItem(activeUserKey);
}

async function loadCloudState() {
  try {
    const {data, error} = await supabase.from('santa_state').select('payload').eq('id', 1).maybeSingle();
    if (error) {
      console.error('Ошибка чтения Supabase:', error.message);
      return;
    }
    if (data?.payload && ['users', 'offers', 'requests'].every(k => Array.isArray(data.payload[k]))) {
      const currentActive = state.activeId;
      state = data.payload;
      state.activeId = currentActive;
    } else if (!data) {
      const toSave = {...state, activeId: null};
      const {error: insertErr} = await supabase.from('santa_state').upsert({id: 1, payload: toSave});
      if (insertErr) console.error('Ошибка создания записи Supabase:', insertErr.message);
    }
  } catch (e) {
    console.error('Сбой сети Supabase:', e);
  }
}

async function save(next = state) {
  state = next;
  setLocalSession(state.activeId);
  try {
    const toSave = {...state, activeId: null};
    const {error} = await supabase.from('santa_state').upsert({id: 1, payload: toSave});
    if (error) {
      console.error('Ошибка записи Supabase:', error.message);
      return error.message;
    }
    return true;
  } catch (e) {
    return e.message || 'Ошибка сети';
  }
}

async function passwordHash(password, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({
    name: 'PBKDF2',
    salt: Uint8Array.from(atob(salt), char => char.charCodeAt(0)),
    iterations: 600_000,
    hash: 'SHA-256',
  }, key, 256);
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}

function go(path, notice) {
  if (route() !== path) history.pushState(null, '', '#' + path);
  render(notice);
  window.scrollTo(0, 0);
}

function board(user) {
  const rows = state.offers.filter(offer => !offer.deleted && (!offer.closed || offer.owner_id === user?.id)).reverse();
  return offersPage({user}, rows.map(offer => ({
    ...find(state.users, offer.owner_id), ...offer,
    occupied: state.requests.filter(row => row.offer_id === offer.id && holdsPlace(row)).length,
    my_status: state.requests.find(row => row.offer_id === offer.id && row.applicant_id === user?.id)?.status,
  })));
}

function entries(user, incoming) {
  return state.requests.flatMap(request => {
    const offer = find(state.offers, request.offer_id);
    if (!offer || (incoming ? offer.owner_id : request.applicant_id) !== user.id) return [];
    const person = find(state.users, incoming ? request.applicant_id : offer.owner_id);
    return person ? [{...person, ...request, title: offer.title, budget: offer.budget}] : [];
  }).reverse();
}

function render(notice = '') {
  let path = route();
  if (path === '/demo') {
    path = '/offers';
    history.replaceState(null, '', '#/offers');
  }

  const user = activeUser();
  if (!user && !['/', '/offers', '/login', '/register'].includes(path)) {
    path = '/login';
    history.replaceState(null, '', '#/login');
  }
  if (user && ['/login', '/register'].includes(path)) {
    path = '/offers';
    history.replaceState(null, '', '#/offers');
  }

  let body;
  let title;
  switch (path) {
    case '/': [title, body] = ['Главная', home]; break;
    case '/login': [title, body] = ['Вход', loginPage()]; break;
    case '/register': {
      const previous = find(state.users, state.activeId);
      [title, body] = ['Регистрация', registerPage(undefined, legacyUser(previous) ? previous : {})];
      break;
    }
    case '/profile': [title, body] = ['Мой профиль', profilePage({user})]; break;
    case '/offers': [title, body] = ['Объявления', board(user)]; break;
    case '/offers/new': [title, body] = ['Новое объявление', newOffer()]; break;
    case '/requests': [title, body] = ['Мои отклики', requestsPage('', entries(user, true), entries(user, false))]; break;
    case '/matches': [title, body] = ['Совпадения', matchesPage([...entries(user, true), ...entries(user, false)].filter(row => row.status === 'accepted'))]; break;
    default: [title, body] = ['Главная', home]; path = '/'; break;
  }

  const shell = new DOMParser().parseFromString(page({user}, title, body, {notice}), 'text/html');
  const {body: content} = shell;
  for (const link of content.querySelectorAll('a[href^="/"]')) link.setAttribute('href', '#' + link.getAttribute('href'));
  document.title = shell.title;
  document.body.dataset.auth = user ? '1' : '0';
  document.body.replaceChildren(...content.childNodes);
}

function showMatch(name) {
  const dialog = document.querySelector('#magic');
  dialog.querySelector('#magic-text').textContent = `Совпадение с участником «${name}».`;
  dialog.querySelector('#magic-close').addEventListener('click', () => dialog.close());
  dialog.querySelector('#magic-link').addEventListener('click', () => dialog.close());
  dialog.showModal();
}

document.addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.target;
  const path = form.getAttribute('action');
  const fields = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, key === 'password' ? String(value) : String(value).trim()]));
  const fail = message => {
    let alert = document.querySelector('main .alert.error');
    if (!alert) {
      alert = document.createElement('p');
      alert.className = 'alert error';
      alert.setAttribute('role', 'alert');
      form.prepend(alert);
    }
    alert.textContent = message;
  };

  if (path === '/logout') {
    setLocalSession(null);
    return go('/');
  }

  await loadCloudState();
  const user = activeUser();

  if (path === '/register' || path === '/login') {
    const registering = path === '/register';
    const username = fields.username.toLowerCase();
    const password = fields.password;
    if (registering && (!/^[a-z0-9_.-]{5,20}$/.test(username) || password.length < 8 || password.length > 128)) {
      return fail('Укажи логин из 5–20 символов и пароль от 8 символов.');
    }
    if (registering && !Object.entries(profileLimits).every(([key, max]) => fields[key] && fields[key].length <= max)) {
      return fail('Проверь поля профиля.');
    }

    const button = form.querySelector('button');
    if (button.disabled) return;
    button.disabled = true;
    try {
      const account = state.users.find(row => row.username.toLowerCase() === username);
      if (registering && account && !legacyUser(account)) return fail('Этот логин уже занят.');
      if (!registering && (!account?.credential || !password || password.length > 128)) return fail('Неверный логин или пароль.');
      const salt = registering ? btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))) : account.credential.salt;
      const hash = await passwordHash(password, salt);
      await loadCloudState();
      const latest = state;
      const current = latest.users.find(row => row.username.toLowerCase() === username);
      if (!registering) {
        if (current?.credential?.hash !== hash || current.credential.salt !== salt) return fail('Неверный логин или пароль.');
        latest.activeId = current.id;
        setLocalSession(current.id);
        return go('/offers');
      } else {
        if (current && !legacyUser(current)) return fail('Этот логин уже занят.');
        const profile = Object.fromEntries(Object.keys(profileLimits).map(key => [key, fields[key]]));
        const registered = {...profile, id: current?.id ?? nextId(latest.users), username, credential: {salt, hash}};
        if (current) Object.assign(current, registered);
        else latest.users.push(registered);
        latest.activeId = registered.id;
        const res = await save(latest);
        if (res !== true) return fail('Ошибка базы данных: ' + res);
        return go('/offers', 'Аккаунт создан.');
      }
    } catch {
      return fail('Не удалось обработать вход или регистрацию. Попробуй ещё раз.');
    } finally {
      button.disabled = false;
    }
  }

  if (!user) return go('/login');

  if (path === '/profile') {
    if (!Object.entries(profileLimits).every(([key, max]) => fields[key] && fields[key].length <= max)) {
      return fail('Проверь поля профиля.');
    }
    const profile = Object.fromEntries(Object.keys(profileLimits).map(key => [key, fields[key]]));
    const users = state.users.map(row => row.id === user.id ? {...row, ...profile} : row);
    const res = await save({...state, users});
    if (res !== true) return fail('Ошибка базы данных: ' + res);
    return go('/profile', 'Профиль сохранён.');
  }

  if (path === '/offers/new') {
    const quantity = Number(fields.quantity);
    const budget = Number(fields.budget);
    if (!fields.title || !fields.description || !Number.isInteger(quantity) || quantity < 1 || quantity > 100 || !Number.isInteger(budget) || budget < 1 || budget > 1000000) {
      return fail('Проверь название, описание, количество и бюджет.');
    }
    state.offers.push({id: nextId(state.offers), owner_id: user.id, title: fields.title, description: fields.description, quantity, budget, closed: false, deleted: false});
    const res = await save();
    if (res !== true) return fail('Ошибка базы данных: ' + res);
    return go('/offers', 'Объявление опубликовано.');
  }

  const id = Number(fields.id);
  if (path === '/request/create') {
    const offer = find(state.offers, id);
    if (!offer || offer.deleted || offer.closed || offer.owner_id === user.id) return fail('Предложение недоступно.');
    const existing = state.requests.find(row => row.offer_id === id && row.applicant_id === user.id);
    if ((existing && holdsPlace(existing)) || state.requests.filter(row => row.offer_id === id && holdsPlace(row)).length >= offer.quantity) {
      return fail('Свободных мест нет или отклик уже отправлен.');
    }
    if (existing) existing.status = 'pending';
    else state.requests.push({id: nextId(state.requests), offer_id: id, applicant_id: user.id, status: 'pending'});
    const res = await save();
    if (res !== true) return fail('Ошибка базы данных: ' + res);
    return go('/requests', 'Отклик отправлен.');
  }

  if (path === '/offer/close' || path === '/offer/delete') {
    const offer = find(state.offers, id);
    if (!offer || offer.owner_id !== user.id || offer.deleted) return fail('Это объявление недоступно.');
    offer.closed = true;
    offer.deleted = path === '/offer/delete';
    for (const request of state.requests) {
      if (request.offer_id === id && request.status === 'pending') request.status = 'declined';
    }
    const res = await save();
    if (res !== true) return fail('Ошибка базы данных: ' + res);
    return go('/offers');
  }

  const request = find(state.requests, id);
  const offer = request && find(state.offers, request.offer_id);
  const decision = {'/request/accept': 'accepted', '/request/decline': 'declined', '/request/cancel': 'cancelled'}[path];
  const allowed = decision === 'cancelled' ? request?.applicant_id === user.id : offer?.owner_id === user.id && !offer.closed && !offer.deleted;
  if (!decision || request?.status !== 'pending' || !allowed) return fail('Действие недоступно.');
  request.status = decision;
  const res = await save();
  if (res !== true) return fail('Ошибка базы данных: ' + res);
  if (decision === 'accepted') {
    go('/matches');
    showMatch(find(state.users, request.applicant_id).name);
  } else go('/requests');
});

window.addEventListener('hashchange', async () => {
  await loadCloudState();
  render();
});

(async () => {
  await loadCloudState();
  render();
})();
