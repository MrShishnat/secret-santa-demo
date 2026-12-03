import {seed} from './data.js';
import {home, matchesPage, newOffer, offersPage, page, profilePage, requestsPage} from './views.js';

const storageKey = 'secret-santa-pages-demo-v1';
const editableProfileFields = ['name', 'colors', 'hobbies', 'activity', 'character', 'about'];
const holdsPlace = row => row.status === 'accepted' || row.status === 'pending';

function readState() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && ['users', 'offers', 'requests'].every(key => Array.isArray(saved[key]))) return saved;
  } catch {}
  return structuredClone(seed);
}

let state = readState();
const find = (rows, id) => rows.find(row => row.id === id);
const nextId = rows => Math.max(0, ...rows.map(row => row.id)) + 1;
const activeUser = () => find(state.users, state.activeId);
const route = () => location.hash.slice(1) || '/';

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {}
}

function go(path, notice) {
  if (route() !== path) history.pushState(null, '', '#' + path);
  render(notice);
  window.scrollTo(0, 0);
}

function board(user) {
  const rows = state.offers.filter(o => !o.deleted && (!o.closed || o.owner_id === user.id)).slice().reverse();
  return offersPage({user}, rows.map(offer => ({
    ...find(state.users, offer.owner_id), ...offer,
    occupied: state.requests.filter(row => row.offer_id === offer.id && holdsPlace(row)).length,
    my_status: state.requests.find(row => row.offer_id === offer.id && row.applicant_id === user.id)?.status,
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

function chooseUser(container) {
  for (const user of state.users) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn ghost';
    button.dataset.demoUser = user.id;
    button.textContent = user.name;
    container.append(button);
  }
}

function render(notice = '', error = '') {
  let path = route();
  if (path === '/demo') {
    state.activeId = activeUser()?.id ?? state.users[0].id;
    save();
    path = '/offers';
    history.replaceState(null, '', '#/offers');
  }

  const user = activeUser();
  if (!user && !['/', '/login', '/register'].includes(path)) {
    path = '/login';
    history.replaceState(null, '', '#/login');
  }

  let body;
  let title;
  switch (path) {
    case '/': [title, body] = ['Главная', home]; break;
    case '/login': [title, body] = ['Демо-профили', '<section class="form-card"><h1>Выбери участника</h1><p class="muted">Попробуй посмотреть объявления и отклики от разных участников.</p><div class="demo-people"></div><a href="/register">Создать демо-профиль</a></section>']; break;
    case '/register': [title, body] = ['Демо-профиль', profilePage({user: {username: 'демо'}})]; break;
    case '/profile': [title, body] = ['Мой профиль', profilePage({user})]; break;
    case '/offers': [title, body] = ['Объявления', board(user)]; break;
    case '/offers/new': [title, body] = ['Новое объявление', newOffer()]; break;
    case '/requests': [title, body] = ['Мои отклики', requestsPage('', entries(user, true), entries(user, false))]; break;
    case '/matches': [title, body] = ['Совпадения', matchesPage([...entries(user, true), ...entries(user, false)].filter(row => row.status === 'accepted'))]; break;
    default: [title, body] = ['Главная', home]; path = '/'; break;
  }

  const shell = new DOMParser().parseFromString(page({user}, title, body, {notice, error}), 'text/html');
  const {body: content} = shell;
  const nav = content.querySelector('nav');
  const switcher = document.createElement('a');
  switcher.href = '#/login';
  switcher.textContent = user ? 'Сменить участника' : 'Выбрать участника';
  if (user) nav.querySelector('form[action="/logout"]').replaceWith(switcher);
  else nav.querySelector('a[href="/login"]').replaceWith(switcher);
  const join = nav.querySelector('a[href="/register"]');
  if (join) join.textContent = 'Демо-профиль';

  const main = content.querySelector('main');
  const banner = document.createElement('p');
  banner.className = 'demo-banner';
  banner.textContent = 'Учебная демоверсия. Изменения сохраняются в этом браузере.';
  main.prepend(banner);
  if (path === '/') {
    const primary = main.querySelector('.hero a[href="/register"]');
    primary.setAttribute('href', '/demo');
    primary.textContent = 'Открыть демо';
    main.querySelector('.hero a[href="/login"]').textContent = 'Выбрать участника';
  }
  if (path === '/login') chooseUser(main.querySelector('.demo-people'));
  if (path === '/profile' || path === '/register') {
    main.querySelector('[name="contact"]').closest('label').remove();
    main.querySelector('section > p').textContent = 'Используй вымышленное имя. Контакт в демо генерируется автоматически.';
    if (path === '/register') {
      main.querySelector('h1').textContent = 'Создать демо-профиль';
      main.querySelector('form').setAttribute('action', '/register');
      main.querySelector('form button').textContent = 'Создать профиль';
    }
  }
  if (path === '/matches') {
    main.querySelector('.page-heading p').textContent = 'Здесь показаны тестовые контакты после подтверждения отклика.';
  }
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

document.addEventListener('click', event => {
  const control = event.target.closest('[data-demo-user]');
  if (!control) return;
  state.activeId = Number(control.dataset.demoUser);
  save();
  go('/offers');
});

document.addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  const path = form.getAttribute('action');
  const fields = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, String(value).trim()]));
  const user = activeUser();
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

  if (path === '/register' || path === '/profile') {
    if (!editableProfileFields.every(key => fields[key])) return fail('Заполни все поля профиля.');
    const profile = Object.fromEntries(editableProfileFields.map(key => [key, fields[key]]));
    if (path === '/register') {
      const id = nextId(state.users);
      state.users.push({...profile, id, username: `santa_${id}`, contact: `santa-${id}@example.invalid`});
      state.activeId = id;
    } else if (user) Object.assign(user, profile);
    save();
    return go(path === '/register' ? '/offers' : '/profile', 'Демо-профиль сохранён.');
  }
  if (!user) return go('/login');

  if (path === '/offers/new') {
    const quantity = Number(fields.quantity);
    const budget = Number(fields.budget);
    if (!fields.title || !fields.description || !Number.isInteger(quantity) || quantity < 1 || quantity > 100 || !Number.isInteger(budget) || budget < 1 || budget > 1000000) {
      return fail('Проверь название, описание, количество и бюджет.');
    }
    state.offers.push({id: nextId(state.offers), owner_id: user.id, title: fields.title, description: fields.description, quantity, budget, closed: false, deleted: false});
    save();
    return go('/offers', 'Объявление опубликовано в демоверсии.');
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
    save();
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
    save();
    return go('/offers');
  }

  const request = find(state.requests, id);
  const offer = request && find(state.offers, request.offer_id);
  const decision = {'/request/accept': 'accepted', '/request/decline': 'declined', '/request/cancel': 'cancelled'}[path];
  const allowed = decision === 'cancelled' ? request?.applicant_id === user.id : offer?.owner_id === user.id && !offer.closed && !offer.deleted;
  if (!decision || request?.status !== 'pending' || !allowed) return fail('Действие недоступно.');
  request.status = decision;
  save();
  if (decision === 'accepted') {
    go('/matches');
    showMatch(find(state.users, request.applicant_id).name);
  } else go('/requests');
});

window.addEventListener('hashchange', () => render());
window.addEventListener('storage', event => {
  if (event.key === storageKey) {
    state = readState();
    render();
  }
});
render();
