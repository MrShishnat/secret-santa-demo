export const seed = {
  "users": [
    {
      "id": 1,
      "name": "Cherpak",
      "colors": "Зелёный, белый, бордовый",
      "hobbies": "Музыка и книги",
      "username": "santa_1",
      "activity": "Участник учебного проекта",
      "character": "Дружелюбный",
      "about": "Люблю новогодние сюрпризы и подарки, подобранные с вниманием.",
      "contact": "santa-1@example.invalid"
    },
    {
      "id": 2,
      "name": "Игнат",
      "colors": "Синий",
      "hobbies": "Компьютерные игры",
      "username": "santa_2",
      "activity": "Участник учебного проекта",
      "character": "Дружелюбный",
      "about": "Люблю новогодние сюрпризы и подарки, подобранные с вниманием.",
      "contact": "santa-2@example.invalid"
    },
    {
      "id": 3,
      "name": "CactusOnBreak",
      "colors": "Сиреневый и зелёный",
      "hobbies": "Комнатные растения",
      "username": "santa_3",
      "activity": "Участник учебного проекта",
      "character": "Дружелюбный",
      "about": "Люблю новогодние сюрпризы и подарки, подобранные с вниманием.",
      "contact": "santa-3@example.invalid"
    },
    {
      "id": 4,
      "name": "Илья",
      "colors": "Изумрудный и золотой",
      "hobbies": "Домашняя выпечка",
      "username": "santa_4",
      "activity": "Участник учебного проекта",
      "character": "Дружелюбный",
      "about": "Люблю новогодние сюрпризы и подарки, подобранные с вниманием.",
      "contact": "santa-4@example.invalid"
    },
    {
      "id": 5,
      "name": "Дед Мороз на удалёнке",
      "colors": "Красный и зелёный",
      "hobbies": "Настольные игры",
      "username": "santa_5",
      "activity": "Участник учебного проекта",
      "character": "Дружелюбный",
      "about": "Люблю новогодние сюрпризы и подарки, подобранные с вниманием.",
      "contact": "santa-5@example.invalid"
    },
    {
      "id": 6,
      "name": "Маша",
      "colors": "Сиреневый и серебристый",
      "hobbies": "Рисование и открытки",
      "username": "santa_6",
      "activity": "Участник учебного проекта",
      "character": "Дружелюбный",
      "about": "Люблю новогодние сюрпризы и подарки, подобранные с вниманием.",
      "contact": "santa-6@example.invalid"
    }
  ],
  "offers": [
    {
      "id": 1,
      "owner_id": 1,
      "title": "Три подарка к Новому году",
      "description": "Хочу подготовить три небольших сюрприза. Расскажи, что тебе нравится, и я выберу подарок под твои интересы.",
      "quantity": 3,
      "budget": 1000,
      "closed": false,
      "deleted": false
    },
    {
      "id": 2,
      "owner_id": 1,
      "title": "Книжный сюрприз",
      "description": "Выберу книгу по любимому жанру и упакую её как новогодний подарок. Расскажи, что уже читал.",
      "quantity": 1,
      "budget": 1100,
      "closed": false,
      "deleted": false
    },
    {
      "id": 3,
      "owner_id": 2,
      "title": "ГТА6",
      "description": "Хочу обменяться подарком для любителя GTA. Напиши, на какой платформе играешь, чтобы подобрать подходящий вариант.",
      "quantity": 1,
      "budget": 8000,
      "closed": false,
      "deleted": false
    },
    {
      "id": 4,
      "owner_id": 3,
      "title": "Подарок для компьютерного стола",
      "description": "Подберу что-то полезное для рабочего места. Например, держатель для проводов, коврик или подставку для телефона.",
      "quantity": 1,
      "budget": 1200,
      "closed": false,
      "deleted": false
    },
    {
      "id": 5,
      "owner_id": 4,
      "title": "Чай и домашнее печенье",
      "description": "Соберу чай и домашнее печенье к празднику. В отклике напиши, какие вкусы ты любишь.",
      "quantity": 2,
      "budget": 900,
      "closed": false,
      "deleted": false
    },
    {
      "id": 6,
      "owner_id": 5,
      "title": "Настольная игра UNO",
      "description": "Подарю новую колоду UNO в коробке. Карты +4 прилагаются, мир в семье — как повезёт.",
      "quantity": 1,
      "budget": 1600,
      "closed": false,
      "deleted": false
    },
    {
      "id": 7,
      "owner_id": 6,
      "title": "Небольшой набор для скетчей",
      "description": "Подарю скетчбук, пару линеров и карандаш. Если любите рисовать маркерами, подберу бумагу поплотнее.",
      "quantity": 1,
      "budget": 1300,
      "closed": false,
      "deleted": false
    },
    {
      "id": 8,
      "owner_id": 6,
      "title": "Какао и кое-что к нему",
      "description": "Соберу два пакета с какао, маршмеллоу и открытками. Маршмеллоу уйдут в пакеты, если я не съем их в процессе упаковки :)",
      "quantity": 2,
      "budget": 800,
      "closed": false,
      "deleted": false
    },
    {
      "id": 9,
      "owner_id": 6,
      "title": "Новогодние открытки ручной работы",
      "description": "Сделаю открытку и добавлю к ней небольшой сюрприз. Можно выбрать цветовую гамму.",
      "quantity": 3,
      "budget": 500,
      "closed": false,
      "deleted": false
    }
  ],
  "requests": [
    {
      "id": 1,
      "offer_id": 1,
      "applicant_id": 2,
      "status": "pending"
    }
  ],
  "activeId": null
};
