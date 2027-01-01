# Четыре игровых режима

Каждая папка в `modes/` — самостоятельный проект со страницей запуска, игровым кодом, ресурсами, зависимостями и тестами. Корень объединяет четыре режима в одном меню.

| Режим | Исходники и инструкция | Готовая сборка | Запуск |
| --- | --- | --- | --- |
| Шарики | [modes/marbles](modes/marbles/) | `dist/client/marbles/` | [Открыть](https://togliatti-eclipse-balls.splendidthyme128.chatgpt.site/marbles/index.html) |
| Скачки · Коныки Стойца | [modes/horses](modes/horses/) | `dist/client/horses/` | [Открыть](https://togliatti-eclipse-balls.splendidthyme128.chatgpt.site/horses/index.html) |
| Бой гладиаторов · Арена Седоклитора | [modes/arena](modes/arena/) | `dist/client/arena/` | [Открыть](https://togliatti-eclipse-balls.splendidthyme128.chatgpt.site/arena/index.html) |
| Эволюция · Питательная маслушка | [modes/evolution](modes/evolution/) | `dist/client/evolution/` | [Открыть](https://togliatti-eclipse-balls.splendidthyme128.chatgpt.site/evolution/index.html) |

## Как забрать один режим

Скопируйте нужную папку целиком или выполните одну из команд в корне клонированного репозитория. Архив содержит исходники выбранного режима из последнего локального коммита.

```sh
git archive --format=zip -o horses.zip HEAD:modes/horses
git archive --format=zip -o marbles.zip HEAD:modes/marbles
git archive --format=zip -o arena.zip HEAD:modes/arena
git archive --format=zip -o evolution.zip HEAD:modes/evolution
```

В извлечённой папке нужны Node.js 22.12+ и npm. Выполните `npm ci`, затем `npm run dev` для разработки или `npm run build` для публикации. Перенесите содержимое полученной папки `dist/` на статический HTTP-сервер. Шарики и арена используют WebGL 2, скачки и эволюция — Canvas 2D.

## Как встроить готовую игру

Можно сразу подключить один режим без общего меню. Замените `horses` на `marbles` для шариков, на `evolution` для эволюции или на `arena` для арены. При собственном размещении укажите адрес своей сборки.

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

## Команды в корне

Сначала выполните `npm ci`. Устанавливать зависимости внутри режимов для работы из корня не требуется.

| Команда | Результат |
| --- | --- |
| `npm run dev` | Общее меню и четыре игры для разработки |
| `npm run build` | Сервер в `dist/server/`, меню в `dist/client/` и четыре самостоятельные сборки в подкаталогах |
| `npm run build:horses` | Только скачки |
| `npm run build:marbles` | Только шарики |
| `npm run build:arena` | Только арена |
| `npm run build:evolution` | Только эволюция |
| `npm run test:horses`, `npm run test:marbles`, `npm run test:arena` или `npm run test:evolution` | Тесты выбранной игры |
| `npm test` | Проверка копий интерфейса и все наборы тестов |

## Изменение кода

Логику конкретной игры меняйте внутри её папки. `mode.js` предоставляет создание игры, шаг симуляции, отрисовку, аватары и обработку завершения. Модули режимов не импортируют друг друга.

Корневые `main.js`, `index.html` и `style.css` задают общее меню. В `player.js` и `base.css` находятся список участников, таймер, звук, результаты и базовые стили. После изменения этих двух файлов выполните `npm run sync:ui` и закоммитьте обновлённые копии вместе с ними. Это позволяет извлекать любую игру без внешних ссылок на корневую папку.

## Сетевая игра

В корне используйте Node.js 24. Команда `npm run dev` запускает меню и API с временной базой SQLite. Для проверки откройте две независимые вкладки. Создайте лобби в одной, войдите под другим именем во второй. Боты добавляются в лобби по имени. Если человек один, все действия автоматические.

Для сетевой публикации нужны Worker из `dist/server/index.js`, статические файлы из `dist/client` и D1 с привязкой `DB`. Примените миграции из `drizzle/`. Отдельные игры по-прежнему работают без сервера.

В `online/server.js` находятся проверка пароля, состав комнаты и журнал действий. Клиенты воспроизводят игру с общим начальным числом и фиксированным шагом. Действия вступают в силу с задержкой 900 мс. Когда гость уходит, его заменяет бот. При потере связи замена происходит через 40 секунд, а при потере создателя комната закрывается. При выходе создателя к выбору режимов комната остаётся открытой для следующей партии.
