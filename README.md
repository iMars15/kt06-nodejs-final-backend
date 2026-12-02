# КТ 6 — итоговый backend-проект

Полноценный backend блога на Node.js: Express, PostgreSQL, Prisma, JWT, RBAC, Socket.io, Swagger, Jest и Docker Compose.

## Возможности

- связанные модели User, Post и Tag, миграции Prisma;
- CRUD пользователей и постов;
- поиск, фильтры и пагинация;
- регистрация, логин, access/refresh JWT и httpOnly cookie;
- роли USER, MODERATOR, ADMIN и проверка владельца поста;
- Joi-валидация, корректные статусы и глобальный error handler;
- Helmet, ограничение тела запроса и rate limit;
- realtime-чат Socket.io с JWT и комнатами;
- Swagger UI со всеми маршрутами и схемами;
- Docker Compose: app, PostgreSQL и Redis с healthcheck и томами;
- тесты Jest, Supertest и Socket.io.

## Запуск через Docker

```bash
cp .env.example .env
```

Замените пароли и JWT-секреты в `.env`, затем:

```bash
docker compose up --build
```

API: `http://localhost:3000`

Swagger UI: `http://localhost:3000/api/docs`

OpenAPI JSON: `http://localhost:3000/api/docs.json`
Healthcheck: `http://localhost:3000/health`

## Локальный запуск

```bash
npm install
npx prisma generate
npx prisma migrate deploy
npm test
npm start
```

## Эндпоинты

| Метод | Путь | Доступ |
|---|---|---|
| POST | `/auth/register` | все |
| POST | `/auth/login` | все |
| POST | `/auth/refresh` | refresh cookie |
| POST | `/auth/logout` | все |
| GET | `/auth/me` | авторизованные |
| GET | `/api/posts` | все |
| POST | `/api/posts` | авторизованные |
| GET | `/api/posts/:id` | все |
| PATCH, DELETE | `/api/posts/:id` | владелец, MODERATOR, ADMIN |
| GET | `/api/users` | MODERATOR, ADMIN |
| GET | `/api/users/:id` | все |
| POST, PATCH, DELETE | `/api/users...` | ADMIN |
| PATCH | `/admin/users/:id/role` | ADMIN |

Фильтры постов: `search`, `published`, `authorId`, `page`, `limit`.

## Тестирование

```bash
npm test
```

Тесты проверяют регистрацию, дублирующийся email, логин, JWT, защищённые маршруты, создание и удаление постов, ownership, роли, фильтрацию, пагинацию, Swagger и Socket.io.

## Деплой

В репозитории есть `render.yaml` для Render Blueprint. После подключения репозитория Render создаст web-service и PostgreSQL. Для production нужно также задать `PUBLIC_URL` и при необходимости внешний `REDIS_URL`.
