# Пять игр и подключаемый мультиплеер

[Открыть сайт](https://togliatti-eclipse-balls.splendidthyme128.chatgpt.site) · [Настройки](game.config.js) · [Игры](modes/) · [Сетевой модуль](online/)

По умолчанию открывается локальное меню. Введите имена, выберите игру и начните партию. Все участники действуют автоматически. Код лобби и сетевые механики четырёх игр остаются в сборке.

## Быстрый старт

Из корня репозитория с Node.js 24 и npm выполните

```sh
npm ci
npm run dev
```

Для постоянного переключения измените единственную строку в [game.config.js](game.config.js) и перезапустите dev-сервер.

```js
export const multiplayer = false
```

| Значение | Что происходит |
| --- | --- |
| `false` | Сразу доступны имена и карточки. Нет подключения к комнатам, опроса сервера и голосований. Собранный Worker отвечает 404 на `/api/room` до чтения базы. |
| `true` | Открывается экран «Войти / Создать». Для управления нужны хотя бы два человека. Один человек с ботами играет автоматически. |

Флаг читается при открытии страницы. После переключения перезагрузите вкладки. Для разовой проверки можно переопределить флаг командой, исходный файл останется прежним.

| Задача | По конфигу | Локально | С мультиплеером |
| --- | --- | --- | --- |
| Разработка | `npm run dev` | `npm run dev:offline` | `npm run dev:online` |
| Полная сборка | `npm run build` | `npm run build:offline` | `npm run build:online` |
| Применить настройки к уже собранному сайту | `npm run config` | `npm run config -- offline` | `npm run config -- online` |

Последняя команда обновляет `dist/client/game.config.js` и `dist/server/index.js` без пересборки игр. Сначала нужна хотя бы одна полная сборка. Проверяйте результат через `npm run test:build`. Публикуйте клиент и Worker вместе. Ручное изменение только клиентского файла не включает сервер. При изменении кода или графики сделайте полную сборку.

## Где менять код

| Файлы | Задача |
| --- | --- |
| [game.config.js](game.config.js), [profiles.js](profiles.js) | Флаг по умолчанию, приоритет разовых профилей и список идентификаторов |
| [main.js](main.js), [index.html](index.html), [style.css](style.css), [icons.js](icons.js), [hud.css](hud.css) | Общее меню, иконки и игровая панель. При включённом флаге `main.js` загружает `online/index.js` |
| [player.js](player.js), [base.css](base.css) | Имена, выбор, игровой цикл, результаты. Обработчик сессии подключается через `begin(driver, names)` |
| [sync-ui.js](sync-ui.js) | Копирует общий интерфейс в игры и `online/vote.js` в три режима с голосованием |
| [vite.config.js](vite.config.js), [build.js](build.js), [configure.js](configure.js) | Dev-сервер, сборка шести страниц, применение флага к готовой сборке |
| [export-mode.js](export-mode.js) | Экспорт одной игры в отдельную папку |
| [db/schema.ts](db/schema.ts), [drizzle.config.ts](drizzle.config.ts), [drizzle/](drizzle/) | Схема комнат, настройки генератора и миграции SQLite/D1 |
| [package.json](package.json), [package-lock.json](package-lock.json) | Команды и зафиксированные зависимости корня. В каждой игре своя пара файлов |

После изменения общего интерфейса или голосования выполните `npm run sync:ui` и закоммитьте обновлённые копии. Внутри игры редактируйте её собственные файлы. Не импортируйте соседнюю игру или файлы из корня в `modes/<id>/`.

## Игры


| Режим | Исходники и инструкция | Готовая сборка | Запуск |
| --- | --- | --- | --- |
| Шарики | [modes/marbles](modes/marbles/) | `dist/client/marbles/` | [Открыть](https://togliatti-eclipse-balls.splendidthyme128.chatgpt.site/marbles/index.html) |
| Скачки · Коныки Стойца | [modes/horses](modes/horses/) | `dist/client/horses/` | [Открыть](https://togliatti-eclipse-balls.splendidthyme128.chatgpt.site/horses/index.html) |
| Бой гладиаторов · Арена Седоклитора | [modes/arena](modes/arena/) | `dist/client/arena/` | [Открыть](https://togliatti-eclipse-balls.splendidthyme128.chatgpt.site/arena/index.html) |
| Эволюция · Питательная маслушка | [modes/evolution](modes/evolution/) | `dist/client/evolution/` | [Открыть](https://togliatti-eclipse-balls.splendidthyme128.chatgpt.site/evolution/index.html) |
| Набег · Осада гунеров | [modes/raid](modes/raid/) | `dist/client/raid/` | [Открыть](https://togliatti-eclipse-balls.splendidthyme128.chatgpt.site/raid/index.html) |

«Набег» доступен только локально. При включении мультиплеера он скрыт в лобби, сервер отклоняет его выбор. Отдельная страница остаётся локальной. [Правила и API](modes/raid/README.md).

## Экспорт одной игры

В корне после `npm ci` выполните, например,

```sh
npm run export:mode -- horses
```

Допустимые имена — `marbles`, `horses`, `arena`, `evolution`, `raid`. Папка `exports/horses/` содержит три независимых варианта подключения.

- `source/` содержит самостоятельный проект с графикой, тестами, сетевыми правилами и зависимостями в `package-lock.json`. Внутри выполните `npm ci`, затем `npm run dev`, `npm test` или `npm run build`.
- `web/` содержит готовую страницу для HTTP-сервера. Копируйте всю папку вместе с ресурсами и лицензиями. Открытая отдельно игра запускает локальную партию. Для сетевой комнаты используйте общую оболочку либо свой клиент с адаптером.
- `engine/` содержит ES-модули без DOM. `index.mjs` выполняет симуляцию, `multiplayer.mjs` подключает управление. Их можно перенести в проект с собственным интерфейсом. Сохраните файлы лицензий рядом с ними. У `raid` есть только `index.mjs`.

Экспорт читает текущее рабочее дерево. Перед повторным экспортом перенесите прежнюю папку, чтобы сохранить свои правки. Сгенерированные `exports/` и `dist/` не коммитятся.

## Как встроить готовую игру

Можно сразу подключить один режим без общего меню. Замените `horses` на `marbles` для шариков, на `evolution` для эволюции, на `arena` для арены или на `raid` для набега. При собственном размещении укажите адрес своей сборки.

```html
<iframe src="https://togliatti-eclipse-balls.splendidthyme128.chatgpt.site/horses/index.html"
  title="Скачки" style="width:100%;height:90dvh;border:0" allowfullscreen></iframe>
```

Чтобы заполнить список участников из другого приложения, передайте имена во фрагменте адреса. Симуляция выполняется в каждой вкладке независимо.

```js
const params = new URLSearchParams()
for (const name of ['Даша', 'Соня', 'Максим']) params.append('name', name)
document.querySelector('iframe').src = '/horses/index.html#' + params
```

### Пример для игры с сетевым адаптером

```js
import { create, advance, step } from './engine/index.mjs'
import { attach } from './engine/multiplayer.mjs'
import { multiplayer } from './game.config.js'

const game = create(['Даша', 'Соня', 'Петя'])
const controls = attach(game, { multiplayer, manual: [true, true, false] })
console.log(controls?.panel(0)) // Доступные действия первого игрока

// В интерфейсе выполняйте шаги по накопленному времени в секундах.
while (game.finish.length < game.balls.length && game.time < 180) {
  advance(game, step)
}
console.log(game.finish.map(player => player.name))
```

Скопируйте `game.config.js` из корня или передайте свой логический флаг. `manual` соответствует порядку имён. Если флаг выключен или людей меньше двух, `attach` возвращает `null` и не меняет симуляцию. Вызывайте его один раз при создании партии.

Для сетевой партии создавайте состояние через `create(names, random, aspect)`. У всех клиентов должны совпадать порядок имён, генератор с одинаковым начальным числом, шаг и пропорции поля. Встроенный клиент использует `aspect = 1.2` для многопользовательской арены и эволюции. Другие игры игнорируют пропорции. Перед нужным шагом передавайте `controls.act({ player, choice, serial })`. Индексы идут с нуля, `serial` берётся из `controls.panel(player).choices[choice]`. При выходе вызывайте `controls.bot(player)`. Сетевую доставку и проверку прав обеспечивает сервер, сам адаптер не отправляет запросов.

## Сетевой модуль

| Файл | Назначение |
| --- | --- |
| [online/index.js](online/index.js), [online/lobby.html](online/lobby.html), [online/style.css](online/style.css) | `connect(modes, app, config)` добавляет лобби в общее меню только при включённом флаге |
| [online/client.js](online/client.js) | Вход, PIN, список участников, боты, права создателя и опрос комнаты |
| [online/play.js](online/play.js) | Общие часы, упорядоченные действия, повтор симуляции при запоздалом событии и отрисовка панели |
| [online/vote.js](online/vote.js), [online/icons.js](online/icons.js) | Общие правила голосования и значки. При равенстве голосов выбор делает общий генератор партии |
| [online/server.js](online/server.js), [online/build.js](online/build.js) | Worker, проверка PIN, права, журнал событий, упаковка HTML и конфига |
| [online/dev.js](online/dev.js), [online/local.js](online/local.js) | Локальный API и временная SQLite. Перезапуск очищает комнаты |

Сетевые правила четырёх онлайн-режимов находятся в её папке. `engine.js` предоставляет общий API симуляции, `mode.js` связывает его с графикой и экспортирует `attach` как метод режима.

| Игра | Логика и отображение | Сетевые действия |
| --- | --- | --- |
| Шарики | `race.js`, `maps.js`, `free.js`, `phases.js`, `view.js` | [Голосование за одну из четырёх фаз](modes/marbles/multiplayer.js) |
| Скачки | `gallop.js`, `meadow.js` | [До двух заклинаний и автоматический выбор цели](modes/horses/multiplayer.js) |
| Арена | `combat.js`, `field.js`, `models.js`, `scene.js`, `tribune.js` | [Стрелы, молния или землетрясение](modes/arena/multiplayer.js) |
| Эволюция | `life.js`, `cells.js` | [Коготь, пластина или пластырь](modes/evolution/multiplayer.js) |
| Набег | `engine.js`, `scene.js` | Только локально |

Для проверки запустите `npm run dev:online`, откройте две независимые сессии браузера и войдите под разными именами. После старта комната исчезает из списка. Проверьте действия и выход гостя. Когда остаётся один человек, управление становится автоматическим.

Клиент отправляет JSON на `POST /api/room`. Поле `op` принимает `list`, `create`, `join`, `poll`, `mode`, `lock`, `add`, `remove`, `start`, `act`, `back` и `leave`. После создания или входа клиент хранит `id` и личный `key` в `sessionStorage`. Не публикуйте ключи игроков. Время применения действия определяет сервер с запасом 450 мс. При потере связи на 40 секунд гость в партии заменяется ботом, при потере создателя лобби закрывается.

## Публикация и проверка

Для локального режима достаточно статических файлов из `dist/client/`. Для полного сайта с переключением профиля обслуживайте файлы из `dist/client/` и Worker из `dist/server/index.js` на одном домене. Для сетевой игры нужна D1 с привязкой `DB`. Примените SQL-миграции из `drizzle/` по порядку. После правок схемы создайте миграцию через `npm run db:generate` и проверьте SQL до применения. Параметры конкретного хостинга и секреты в переносимые модули не входят.

- `npm test` проверяет синхронизацию копий, пять симуляций, переключение сетевых правил, API и воспроизведение партий с задержками.
- `npm run test:modules` проверяет интерфейсы движков, `npm run test:online` проверяет комнаты и сетевые события.
- `npm run test:build` проверяет готовые страницы, наличие сетевого кода в сборке и соответствие ответа API текущему флагу.
- `npm run build:arena` и `npm run test:arena` собирают и проверяют только арену. Подставьте другой идентификатор для остальных игр.
- После экспорта всех пяти игр запустите `node test-modules.js exports`. Тот же тест принимает путь к копии каталога за пределами репозитория.

Для добавления игры зарегистрируйте её в `profiles.js`, `main.js` и `index.html`. Добавьте иконку, стили, команды сборки и тестов. Для сетевого режима обновите список режимов и проверку допустимых действий в `online/server.js`, иконки действий и тесты. Проверьте оба профиля перед публикацией.
