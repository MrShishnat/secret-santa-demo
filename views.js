const escapes = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;'};
const e = value => String(value ?? '').replace(/[&<>"']/g, char => escapes[char]);
const money = value => Intl.NumberFormat('ru-RU').format(value).replaceAll('\u00a0', ' ') + ' ₽';

function field(name, label, value = '', placeholder = '', {type = 'text', max = 120, min, pattern, autocomplete, area} = {}) {
  const attributes = `maxlength="${max}"${min ? ` minlength="${min}"` : ''}${pattern ? ` pattern="${e(pattern)}"` : ''}${autocomplete ? ` autocomplete="${autocomplete}"` : ''} placeholder="${e(placeholder)}" required`;
  const control = area
    ? `<textarea name="${name}" ${attributes}>${e(value)}</textarea>`
    : `<input name="${name}" type="${type}" value="${e(value)}" ${attributes}>`;
  return `<label class="field"><span>${e(label)}</span>${control}</label>`;
}

function hidden(csrf) {
  return `<input type="hidden" name="csrf" value="${e(csrf)}">`;
}

function action(csrf, path, label, kind = 'primary', id) {
  const target = id === undefined ? '' : `<input type="hidden" name="id" value="${e(id)}">`;
  return `<form class="inline" method="post" action="${path}">${hidden(csrf)}${target}<button class="btn ${kind}" type="submit">${e(label)}</button></form>`;
}

function profileFields(values = {}) {
  return field('name', 'Имя или псевдоним', values.name, 'Например, Саша', {max: 60})
    + '<div class="fields-grid">'
    + field('colors', 'Любимые цвета', values.colors, 'Зелёный, белый, бордовый')
    + field('hobbies', 'Хобби', values.hobbies, 'Игры, книги, рисование', {max: 250})
    + field('activity', 'Деятельность', values.activity, 'Учёба, работа, творчество', {max: 250})
    + field('character', 'Характер', values.character, 'Спокойный, общительный', {max: 250})
    + '</div>'
    + field('about', 'О себе и пожеланиях', values.about, 'Что любишь, чего лучше не дарить?', {max: 1000, area: true})
    + field('contact', 'Контакт для связи (скрыт до совпадения)', values.contact, 'Telegram @username, email или телефон', {max: 150});
}

function publicProfile(row) {
  return `<details class="profile-preview"><summary>О человеке</summary><dl>
    <dt>Цвета</dt><dd>${e(row.colors)}</dd><dt>Хобби</dt><dd>${e(row.hobbies)}</dd>
    <dt>Деятельность</dt><dd>${e(row.activity)}</dd><dt>Характер</dt><dd>${e(row.character)}</dd>
    <dt>О себе</dt><dd>${e(row.about)}</dd></dl></details>`;
}

export function page(session, title, body, {notice, error} = {}) {
  const nav = session.user
    ? `<a href="/offers">Объявления</a><a href="/requests">Мои отклики</a><a href="/matches">Совпадения</a><a href="/profile">Профиль</a>${action(session.csrf, '/logout', 'Выйти', 'ghost')}`
    : '<a href="/offers">Объявления</a><a href="/login">Войти</a><a class="btn primary" href="/register">Регистрация</a>';
  const success = notice ? `<div class="alert success" role="status">${e(notice)}</div>` : '';
  const failure = error ? `<div class="alert error" role="alert">${e(error)}</div>` : '';
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(title)} · Тайный Санта</title><link rel="stylesheet" href="/static/style.css"><script src="/static/app.js" defer></script></head>
    <body data-auth="${session.user ? 1 : 0}"><div class="snow" aria-hidden="true"></div><header class="top"><div class="nav-wrap"><a class="brand" href="/"><span>Тайный Санта<small>ПРАЗДНИК НАЧИНАЕТСЯ ЗДЕСЬ</small></span></a><nav>${nav}</nav></div></header>
    <main class="container">${success}${failure}${body}</main><footer><span>✦ Тайный Санта</span><span>Дарите радость, а не только подарки.</span></footer>
    ${session.user ? `<dialog id="magic" aria-labelledby="magic-title" aria-describedby="magic-text">
      <canvas class="magic-fireworks" aria-hidden="true"></canvas>
      <div class="magic-card">
        <div class="magic-gift" aria-hidden="true"><span class="magic-glow"></span><span class="magic-box"></span><span class="magic-lid"></span><span class="magic-star">✦</span></div>
        <h2 id="magic-title">Вы нашли друг друга!</h2>
        <p id="magic-text"></p><p>Теперь вам обоим доступны контакты для обмена подарками.</p>
        <div class="actions center"><a class="btn primary" href="/matches">Открыть контакты</a><button type="button" class="btn ghost" id="magic-close" autofocus>Закрыть</button></div>
      </div>
    </dialog>` : ''}</body></html>`;
}

export function loginPage(csrf, values = {}) {
  return `<section class="form-card narrow"><div class="eyebrow">С ВОЗВРАЩЕНИЕМ</div><h1>Вход в аккаунт</h1><p class="muted">Твои новогодние чудеса уже ждут.</p><form method="post" action="/login">${hidden(csrf)}${field('username', 'Логин', values.username, 'Твой логин', {max: 32, autocomplete: 'username'})}${field('password', 'Пароль', '', '', {type: 'password', max: 128, autocomplete: 'current-password'})}<button class="btn primary full">Войти</button></form><p class="muted">Нет аккаунта? <a href="/register">Зарегистрироваться</a></p></section>`;
}

export function registerPage(csrf, values = {}) {
  const username = field('username', 'Логин (5–20 символов)', values.username, 'santa2026', {min: 5, max: 20, pattern: '[A-Za-z0-9_.\\-]{5,20}', autocomplete: 'username'});
  const password = field('password', 'Пароль (от 8 символов)', '', '', {type: 'password', min: 8, max: 128, autocomplete: 'new-password'});
  return `<section class="form-card"><div class="eyebrow">ШАГ НАВСТРЕЧУ ЧУДУ</div><h1>Создать профиль</h1><p class="muted">Расскажи о себе, чтобы другой участник смог выбрать подходящий подарок.</p><form method="post" action="/register">${hidden(csrf)}<div class="fields-grid">${username}${password}</div>${profileFields(values)}<button class="btn primary full">Зарегистрироваться</button></form><p class="muted">Уже есть аккаунт? <a href="/login">Войти</a></p></section>`;
}

export function offersPage({user, csrf}, rows) {
  const cards = rows.map(row => {
    const free = row.quantity - row.occupied;
    const own = row.owner_id === user?.id;
    let label;
    let button;
    if (own) {
      label = 'Твоё объявление';
      button = row.closed
        ? '<span class="muted">Набор закрыт</span>'
        : action(csrf, '/offer/close', 'Закрыть набор', 'ghost', row.id);
      button += action(csrf, '/offer/delete', 'Удалить объявление', 'danger', row.id);
    } else {
      label = free ? `Свободно: ${free}` : 'Мест нет';
      if (row.my_status === 'pending' || row.my_status === 'accepted') {
        const text = row.my_status === 'pending' ? 'Отклик отправлен' : 'Совпадение!';
        button = `<a class="btn ghost" href="/requests">${text}</a>`;
      } else if (free > 0) {
        button = user ? action(csrf, '/request/create', 'Откликнуться →', 'primary', row.id) : '<a class="btn ghost" href="/login">Войти для отклика</a>';
      } else {
        button = '<span class="muted">Свободных мест нет</span>';
      }
    }
    return `<article class="card offer"><div class="offer-top"><div class="avatar">${e(row.name.slice(0, 1).toUpperCase())}</div><div><strong>${e(row.name)}</strong><div class="muted small">Участник праздника</div></div><span class="tag">${label}</span></div><h3>${e(row.title)}</h3><p class="offer-desc">${e(row.description)}</p><div class="offer-stats"><div><span>На один подарок</span><strong>${money(row.budget)}</strong></div><div><span>Подарков</span><strong>${row.quantity}</strong></div></div><div class="capacity"><span>Занято мест</span><strong>${row.occupied} / ${row.quantity}</strong></div><progress value="${row.occupied}" max="${row.quantity}"></progress>${publicProfile(row)}<div class="offer-action">${button}</div></article>`;
  }).join('') || '<div class="empty">🎄<h3>Объявлений пока нет</h3><p>Создай первое предложение и начни праздник.</p></div>';
  return `<section class="hero compact"><div><div class="eyebrow">✦ ПОДАРКИ УЖЕ ЖДУТ</div><h1>${user ? `Привет, ${e(user.name)}!` : 'Подарки от Тайного Санты'}</h1><p>Найди подходящее предложение или стань Сантой для других.</p>${user ? '<a class="btn primary" href="/offers/new">＋ Создать объявление</a>' : '<a class="btn primary" href="/register">Стать участником →</a>'}</div><div class="compact-art" aria-hidden="true">🎄</div></section><div class="section-heading split"><div><div class="eyebrow">ДОСКА ОБЪЯВЛЕНИЙ</div><h2>Новогодние предложения</h2></div><span class="muted">Всего: ${rows.length}</span></div><div class="offer-grid">${cards}</div>`;
}

export function newOffer(csrf, values = {}) {
  return `<section class="form-card"><a class="back" href="/offers">← К объявлениям</a><div class="eyebrow">ПОДАРИ РАДОСТЬ</div><h1>Новое объявление</h1><p class="muted">Укажи количество подарков и бюджет на каждый. Число откликов не превысит количество доступных подарков.</p><form method="post" action="/offers/new">${hidden(csrf)}${field('title', 'Название', values.title, 'Готов сделать три новогодних подарка', {max: 100})}${field('description', 'Описание', values.description, 'Какие подарки планируешь, условия обмена и пожелания', {max: 1000, area: true})}<div class="fields-grid"><label class="field"><span>Количество подарков</span><input type="number" name="quantity" min="1" max="100" value="${e(values.quantity ?? 3)}" required></label><label class="field"><span>Бюджет на один подарок, ₽</span><input type="number" name="budget" min="1" max="1000000" value="${e(values.budget ?? 1000)}" required></label></div><button class="btn primary full">Опубликовать</button></form></section>`;
}

const labels = {pending: 'Ожидает подтверждения', accepted: 'Совпадение', declined: 'Отклонён', cancelled: 'Отменён'};

function requestCards(csrf, rows, incoming) {
  return rows.map(row => {
    let buttons = '';
    if (row.status === 'pending') {
      buttons = incoming
        ? action(csrf, '/request/accept', 'Принять', 'primary', row.id) + action(csrf, '/request/decline', 'Отклонить', 'ghost', row.id)
        : action(csrf, '/request/cancel', 'Отменить отклик', 'ghost', row.id);
    } else if (row.status === 'accepted') {
      buttons = '<a class="btn primary" href="/matches">Открыть контакты</a>';
    }
    return `<article class="card request"><div class="offer-top"><div class="avatar">${e(row.name.slice(0, 1).toUpperCase())}</div><div><strong>${e(row.name)}</strong><div class="muted small">${e(row.title)}</div></div></div><span class="tag ${row.status}">${labels[row.status]}</span>${publicProfile(row)}<div class="actions">${buttons}</div></article>`;
  }).join('') || '<div class="empty small-empty">Пока ничего нет.</div>';
}

export function requestsPage(csrf, incoming, outgoing) {
  return `<div class="page-heading"><div class="eyebrow">ВЗАИМНЫЙ ВЫБОР</div><h1>Мои отклики</h1><p class="muted">Совпадение происходит, когда владелец объявления принимает отклик.</p></div><div class="two"><section><h2>Входящие</h2><p class="muted">Люди, которые откликнулись на твои объявления.</p><div class="stack">${requestCards(csrf, incoming, true)}</div></section><section><h2>Исходящие</h2><p class="muted">Предложения, на которые ты откликнулся.</p><div class="stack">${requestCards(csrf, outgoing, false)}</div></section></div>`;
}

export function matchesPage(rows) {
  const cards = rows.map(row => `<article class="card match"><div class="offer-top"><div class="avatar">🎁</div><div><strong>${e(row.name)}</strong><div class="muted small">${e(row.title)}</div></div><span class="tag accepted">Совпадение</span></div><p>Бюджет подарка: <strong>${money(row.budget)}</strong></p><div class="contact"><span>Контакт для связи</span><strong>${e(row.contact)}</strong></div>${publicProfile(row)}</article>`).join('')
    || '<div class="empty">✦<h3>Чудо ещё впереди</h3><p>После подтверждения отклика здесь появятся контакты.</p><a class="btn primary" href="/offers">Найти предложение</a></div>';
  return `<div class="page-heading"><div class="eyebrow">✦ МАГИЯ СЛУЧИЛАСЬ</div><h1>Мои совпадения</h1><p class="muted">Контакты видны только участникам подтверждённой пары.</p></div><div class="offer-grid">${cards}</div>`;
}

export function profilePage({csrf, user}, values = user) {
  return `<section class="form-card"><div class="eyebrow">О ТЕБЕ</div><h1>Мой профиль</h1><p class="muted">Логин: ${e(user.username)}. Контакт увидят только подтверждённые участники.</p><form method="post" action="/profile">${hidden(csrf)}${profileFields(values)}<button class="btn primary full">Сохранить изменения</button></form></section>`;
}

export const home = "<section class=\"hero landing\"><div><div class=\"eyebrow\">✦ СЕЗОН ДОБРЫХ ДЕЛ</div><h1>Маленький подарок.<br><em>Большое чудо.</em></h1><p>Найди своего Тайного Санту, расскажи о себе и обменяйся подарками с теми, кто тоже верит в праздничное настроение.</p><div class=\"actions\"><a class=\"btn primary\" href=\"/register\">Стать участником →</a><a class=\"btn ghost\" href=\"/login\">Войти</a></div></div><div class=\"hero-art\" aria-hidden=\"true\"><div class=\"orbit\"></div><div class=\"gift\">🎁</div><span class=\"star s1\">✦</span><span class=\"star s2\">✧</span><span class=\"star s3\">❄</span><span class=\"star s4\">✦</span></div></section><section class=\"how\"><div class=\"section-heading\"><div class=\"eyebrow\">ВСЁ ПРОСТО</div><h2>Три шага до праздника</h2></div><div class=\"three\"><article class=\"card\"><span class=\"step\">1</span><h3>Расскажи о себе</h3><p>Заполни профиль и укажи любимые цвета, увлечения и пожелания.</p></article><article class=\"card\"><span class=\"step\">2</span><h3>Найди предложение</h3><p>Создай объявление или откликнись на предложение другого участника.</p></article><article class=\"card\"><span class=\"step\">3</span><h3>Поймай чудо</h3><p>После взаимного согласия откроются контакты и появится праздничная анимация.</p></article></div></section>";
