
# Wardrobe

Веб-клиент для Wardrobe API. В приложении можно зарегистрироваться, войти, создать набор, переименовать его, изменить состав и удалить. Таблица поддерживает поиск по названию, фильтр по наличию вещей, сортировку и цифровую пагинацию по 8 записей. Номер строки показывает её позицию в текущей выборке. Карточка набора показывает включённые вещи.

## Запуск с нуля

Нужны Node.js 20.19+ или 22.12+, .NET 8 SDK и PostgreSQL. API и клиент запускаются в отдельных терминалах.

### Подготовить PostgreSQL

1. Запустите службу PostgreSQL. Стандартная конфигурация проекта использует базу `postgres` на `localhost:5432`.
2. Откройте `WardrobeAPI/API/appsettings.json` и проверьте `ConnectionStrings:DefaultConnection`. Пользователь из строки подключения должен иметь право создавать таблицы в выбранной базе.
3. Примените миграции и заполните таблицы первым запуском API. Для ручного управления миграциями используйте команды ниже.

### Запустить API и заполнить базу

Из каталога `Wardrobe` запустите API.

```powershell
cd .\WardrobeAPI
if (-not $env:JwtSettings__SecretKey) {
    $env:JwtSettings__SecretKey = [Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
}
dotnet run --project API/API.csproj --launch-profile http
```

Локальный ключ подписи JWT задаётся для текущего терминала. Чтобы сессии сохранялись между перезапусками API, используйте один и тот же ключ из локального хранилища секретов.

API слушает `http://localhost:5113`. При запуске он применяет миграции из `WardrobeAPI/Repositories/Migrations` и заполняет пустые таблицы ролями, категориями и брендами. Если таблица пользователей пуста, API создаёт тестового администратора.

### Запустить клиент

В другом терминале из каталога `Wardrobe` запустите клиент.

```powershell
cd .\WardrobeAPI-UI
npm install
npm run dev
```

Откройте [http://127.0.0.1:5173/](http://127.0.0.1:5173/) и оставьте терминал `npm run dev` открытым. Vite слушает этот IPv4-адрес. Если порт занят, команда завершится с ошибкой. Остановите предыдущий запуск через `Ctrl+C` в его терминале и запустите клиент заново.

Vite проксирует `/api` и `/uploads`. Другой адрес API задаётся через `WARDROBE_API_ORIGIN` в окружении или `.env.local`.

Для нового экземпляра API предусмотрена локальная тестовая учётная запись `admin@wardrobe.local` с паролем `Admin123!`. В разделе «Гардероб» администратор может добавлять вещи, открывать карточки для редактирования и удалять вещи через кнопку с корзиной. После подтверждения вещь удаляется из гардероба и из составов наборов. Обычный аккаунт получает доступ к своим наборам и существующим вещам в своём гардеробе.

### Создать или применить миграцию вручную

Установите `dotnet-ef` версии 9.0.10 для этого проекта. Все команды `dotnet ef` выполняйте из каталога `WardrobeAPI`.

```powershell
dotnet tool install --global dotnet-ef --version 9.0.10
```

Создавайте новую миграцию при изменении модели EF Core. Замените `DescribeSchemaChange` именем, которое отражает изменение схемы. Для чистой базы с текущей моделью достаточно применить миграции из репозитория.

```powershell
dotnet ef migrations add DescribeSchemaChange --project Repositories/Repositories.csproj --startup-project API/API.csproj --context AppDbContext --output-dir Migrations
```

Примените существующие миграции вручную, если хотите подготовить схему до запуска API. Команда берёт строку подключения из `appsettings.json` и явно передаёт её инструменту EF.

```powershell
$connection = (Get-Content API/appsettings.json -Raw | ConvertFrom-Json).ConnectionStrings.DefaultConnection
dotnet ef database update --project Repositories/Repositories.csproj --startup-project API/API.csproj --context AppDbContext --connection $connection
```

После применения схемы запустите API по инструкции выше. Начальные данные добавляются при запуске API.

## Маршруты

| Маршрут | Назначение |
| --- | --- |
| `#/` | Список, фильтрация, сортировка и пагинация наборов |
| `#/detail/:id` | Карточка набора и управление вещами в составе |
| `#/create` | Создание набора |
| `#/edit/:id` | Редактирование набора |
| `#/clothes` | Гардероб |
| `#/clothes/create` | Добавление вещи администратором |
| `#/clothes/edit/:id` | Редактирование вещи администратором |
| `#/login` | Вход |
| `#/register` | Регистрация |

## Устройство

- `src/api` содержит типизированный HTTP-клиент, сессию и операции Wardrobe.
- `src/types` описывает контракты API.
- `src/services` обрабатывает список, полученный от API.
- `src/router` переключает страницы по hash-маршрутам.
- `src/ui` содержит страницы и общие компоненты загрузки, ошибки и пустого результата.

Wardrobe API хранит JWT в HttpOnly-cookie с атрибутом SameSite=Strict. При обновлении страницы клиент проверяет сессию через `GET /api/auth/session`. Ответ `401` на странице приложения возвращает пользователя на вход, а кнопка «Выйти» удаляет cookie через API. При публикации используйте HTTPS для передачи cookie с атрибутом Secure. Для таблицы Wardrobe API возвращает `createdAt` и `itemCount` в DTO набора.

## Проверки

```powershell
npm run lint
npm run build
npm run preview
```

При публикации каталога `dist` настройте на том же домене проксирование `/api` и `/uploads` к Wardrobe API.
