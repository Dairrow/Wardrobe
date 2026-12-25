
# Wardrobe

Веб-клиент для Wardrobe API. В приложении можно зарегистрироваться, войти, создать набор, переименовать его, изменить состав и удалить. Таблица поддерживает поиск по названию, фильтр по наличию вещей, сортировку и цифровую пагинацию по 8 записей. Номер строки показывает её позицию в текущей выборке. Карточка набора показывает включённые вещи.

## Запуск

Нужны Node.js 20.19+ или 22.12+, .NET 8 SDK и PostgreSQL. API и клиент запускаются в отдельных терминалах.

Из каталога `Wardrobe` запустите API.

```powershell
cd .\WardrobeAPI
dotnet run --project API/API.csproj --launch-profile http
```

API слушает `http://localhost:5113`. Строка подключения берётся из настроек API или переменной `ConnectionStrings__DefaultConnection`.

Если существующая база выдаёт ошибку `MigrationId` в `__EFMigrationsHistory`, для лабораторной используйте отдельную базу. Следующие команды берут настройки подключения из API и заменяют имя базы только для текущего терминала. Пользователю PostgreSQL нужно право создать базу, если её ещё нет.

```powershell
$base = (Get-Content API/appsettings.json -Raw | ConvertFrom-Json).ConnectionStrings.DefaultConnection
$dev = (Get-Content API/appsettings.Development.json -Raw | ConvertFrom-Json).ConnectionStrings.DefaultConnection
$env:ConnectionStrings__DefaultConnection = ($dev ?? $base) -replace '(?i)(Database|Initial Catalog)\s*=\s*[^;]+', 'Database=wardrobe_ui_lab'
dotnet run --project API/API.csproj --launch-profile http
```

В другом терминале из каталога `Wardrobe` запустите клиент.

```powershell
cd .\WardrobeAPI-UI
npm install
npm run dev
```

Откройте [http://localhost:5173](http://localhost:5173). Vite проксирует `/api` и `/uploads`. Другой адрес API задаётся через `WARDROBE_API_ORIGIN` в окружении или `.env.local`.

Для нового экземпляра API предусмотрена локальная тестовая учётная запись `admin@wardrobe.local` с паролем `Admin123!`. Администратор может добавить одежду через экран «Гардероб». Обычный аккаунт получает доступ к своим наборам и существующим вещам в своём гардеробе. Ограничения на создание вещей определяет API.

## Маршруты

| Маршрут | Назначение |
| --- | --- |
| `#/` | Список, фильтрация, сортировка и пагинация наборов |
| `#/detail/:id` | Карточка набора и управление вещами в составе |
| `#/create` | Создание набора |
| `#/edit/:id` | Редактирование набора |
| `#/clothes` | Гардероб |
| `#/clothes/create` | Добавление вещи администратором |
| `#/login` | Вход |
| `#/register` | Регистрация |

## Устройство

- `src/api` содержит типизированный HTTP-клиент, сессию и операции Wardrobe.
- `src/types` описывает контракты API.
- `src/services` обрабатывает список, полученный от API.
- `src/router` переключает страницы по hash-маршрутам.
- `src/ui` содержит страницы и общие компоненты загрузки, ошибки и пустого результата.

JWT живёт в памяти модуля и автоматически добавляется к защищённым запросам. Ответ `401` завершает сессию и возвращает пользователя на вход. Для таблицы Wardrobe API возвращает `createdAt` и `itemCount` в DTO набора.

## Проверки

```powershell
npm run lint
npm run build
npm run preview
```

При публикации каталога `dist` настройте на том же домене проксирование `/api` и `/uploads` к Wardrobe API.
