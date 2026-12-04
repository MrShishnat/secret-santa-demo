import * as views from './views.js?v=20261204-db';
import {fireworks} from './magic.js?v=20261204-db';

const endpoint = 'https://snfbkwanjtlnjsvnallm.supabase.co/rest/v1/rpc/secret_santa_app';
const publishableKey = 'sb_publishable_wWIgEI66Ftv4BlMUxH9zWQ_FNUM4aQ6';
const sessionKey = 'secret-santa-session-v2';
const empty = {user: null, offers: [], requests: []};
let state = empty;
let version = 0;
let busy = false;
let eventBusy = false;
let presented = null;

async function call(operation, args = {}) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {'Content-Type': 'application/json', apikey: publishableKey},
    body: JSON.stringify({operation, args, token: localStorage.getItem(sessionKey) ?? ''}),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error('Сервер базы не ответил. Попробуй ещё раз.');
  const result = await response.json();
  if (result.error) throw new Error(result.error);
  return result;
}

const route = () => location.hash.slice(1) || '/';
const guestPages = new Set(['/', '/offers', '/login', '/register']);

function render({notice, error} = {}) {
  let path = route();
  if (path === '/demo') path = '/offers';
  if (!state.user && !guestPages.has(path)) path = '/login';
  if (state.user && (path === '/login' || path === '/register')) path = '/offers';
  if (path !== route()) history.replaceState(null, '', '#' + path);

  const titleAndBody = {
    '/': () => ['Главная', views.home],
    '/login': () => ['Вход', views.loginPage('')],
    '/register': () => ['Регистрация', views.registerPage('')],
    '/offers': () => ['Объявления', views.offersPage(state, state.offers)],
    '/offers/new': () => ['Новое объявление', views.newOffer('')],
    '/requests': () => ['Мои отклики', views.requestsPage('', state.requests.filter(r => r.incoming), state.requests.filter(r => !r.incoming))],
    '/matches': () => ['Совпадения', views.matchesPage(state.requests.filter(r => r.status === 'accepted'))],
    '/profile': () => ['Профиль', views.profilePage(state)],
  };
  const [title, body] = (titleAndBody[path] ?? titleAndBody['/'])();
  const page = new DOMParser().parseFromString(views.page(state, title, body, {notice, error}), 'text/html');
  for (const link of page.body.querySelectorAll('a[href^="/"]')) link.setAttribute('href', '#' + link.getAttribute('href'));
  document.title = page.title;
  document.body.replaceChildren(...page.body.childNodes);
}

async function refresh(notice) {
  const request = ++version;
  try {
    const latest = await call('read');
    if (request !== version) return;
    state = latest;
    if (!state.user) localStorage.removeItem(sessionKey);
    render({notice});
    checkMatch();
  } catch {
    if (request === version) render({error: 'Не удалось загрузить базу. Обнови страницу или попробуй позже.'});
  }
}

const actions = {
  '/register': ['register', '/offers', 'Аккаунт создан.'],
  '/login': ['login', '/offers'],
  '/logout': ['logout', '/'],
  '/profile': ['profile', '/profile', 'Профиль сохранён.'],
  '/offers/new': ['new', '/offers', 'Объявление опубликовано.'],
  '/offer/close': ['close', '/offers'],
  '/offer/delete': ['delete', '/offers'],
  '/request/create': ['respond', '/requests', 'Отклик отправлен.'],
  '/request/accept': ['accept', '/matches'],
  '/request/decline': ['decline', '/requests'],
  '/request/cancel': ['cancel', '/requests'],
};

document.addEventListener('submit', async event => {
  const form = event.target;
  const action = actions[form.getAttribute('action')];
  if (!action) return;
  event.preventDefault();
  if (busy) return;
  const [operation, next, notice] = action;
  if (operation === 'delete' && !window.confirm('Удалить объявление? Подтверждённые совпадения сохранятся.')) return;
  busy = true;
  const button = form.querySelector('button');
  const args = Object.fromEntries(new FormData(form));
  delete args.csrf;
  if (button) button.disabled = true;
  try {
    const result = await call(operation, args);
    if (result.token) localStorage.setItem(sessionKey, result.token);
    if (operation === 'logout') {
      localStorage.removeItem(sessionKey);
      presented = null;
      state = empty;
    }
    if (route() !== next) history.pushState(null, '', '#' + next);
    await refresh(notice);
    window.scrollTo(0, 0);
  } catch (error) {
    let alert = form.querySelector('.alert.error');
    if (!alert) {
      alert = document.createElement('p');
      alert.className = 'alert error';
      alert.setAttribute('role', 'alert');
      form.prepend(alert);
    }
    alert.textContent = error.message || 'Не удалось сохранить данные.';
  } finally {
    busy = false;
    if (button) button.disabled = false;
  }
});

async function checkMatch() {
  const dialog = document.querySelector('#magic');
  if (eventBusy || !state.user || !dialog || document.hidden) return;
  eventBusy = true;
  try {
    if (presented !== null) {
      await call('seen', {id: presented});
      presented = null;
    }
    if (dialog.open) return;
    const {event} = await call('event');
    if (!event || !dialog.isConnected || document.hidden) return;
    dialog.querySelector('#magic-text').textContent = `Совпадение с участником «${event.name}» по объявлению «${event.title}».`;
    dialog.querySelector('#magic-close').addEventListener('click', () => dialog.close(), {once: true});
    dialog.querySelector('a').addEventListener('click', () => {dialog.close(); refresh();}, {once: true});
    dialog.showModal();
    presented = event.id;
    fireworks(dialog);
    await call('seen', {id: presented});
    presented = null;
  } catch (error) {
    console.debug('Не удалось проверить совпадения:', error.message);
  } finally {
    eventBusy = false;
  }
}

window.addEventListener('hashchange', () => refresh());
window.addEventListener('popstate', () => refresh());
document.addEventListener('visibilitychange', checkMatch);
setInterval(checkMatch, 5000);
refresh();
