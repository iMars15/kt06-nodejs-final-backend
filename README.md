# КТ 4 — Безопасность и тесты

Проект построен на базе КТ 3. Реализованы Express REST API, Prisma/PostgreSQL, JWT-аутентификация, RBAC, Helmet, rate limiting и автоматические тесты Jest/Supertest.

## Реализовано

- регистрация и вход с bcrypt;
- access/refresh JWT и httpOnly cookie;
- роли USER, MODERATOR и ADMIN;
- проверка владельца поста;
- Helmet, ограничение тела 10 КБ и rate limit на логин;
- 13 тестов, включая регистрацию, вход, RBAC и JWT.

## Запуск

```bash
cp .env.example .env
docker compose up --build
```

API: `http://localhost:3000`, Swagger: `http://localhost:3000/api/docs`, проверка: `GET /health`.

Локально без Docker:

```bash
npm install
npx prisma generate
npx prisma migrate deploy
npm test
npm start
```

## Маршруты

- `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me`
- `GET|POST /api/posts`, `GET|PATCH|DELETE /api/posts/:id`
- `GET|POST /api/users`, `GET|PATCH|DELETE /api/users/:id`
- `PATCH /admin/users/:id/role` — только для ADMIN

Для защищённых маршрутов используется `Authorization: Bearer <accessToken>`. Пользователь изменяет и удаляет только свои посты; MODERATOR и ADMIN могут управлять всеми постами, а роль пользователя меняет только ADMIN.

## Socket.io

Токен передаётся в `auth.token`. События: `message:send`, `message:new`, `user:online`, `user:offline`, `room:join`, `room:leave`, `room:message`.

## Проверка

```bash
npm test
```

Тесты покрывают регистрацию, вход, неправильный пароль, защищённый маршрут, ownership, JWT, health и обработку 404.
