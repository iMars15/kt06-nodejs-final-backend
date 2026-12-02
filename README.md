# КТ 5 — Realtime-чат на Socket.io

Проект построен на базе КТ 4. В существующий Express API интегрирован WebSocket-чат с JWT-аутентификацией и загрузкой пользователя из PostgreSQL через Prisma.

## Реализовано

- Socket.io подключён к Express HTTP-серверу;
- JWT проверяется при каждом подключении;
- пользователь загружается из БД, в события не попадает хеш пароля;
- события `message:send`, `message:new`, `user:online`, `user:offline`;
- комнаты `room:join`, `room:leave`, `room:message`;
- новый пользователь получает список пользователей онлайн;
- сообщения и имена комнат валидируются;
- автоматические тесты HTTP API и Socket.io.

## Запуск

```bash
cp .env.example .env
docker compose up --build
```

Локальный запуск:

```bash
npm install
npx prisma generate
npx prisma migrate deploy
npm start
```

Клиент подключается с токеном:

```js
const socket = io('http://localhost:3000', {
  auth: { token: accessToken }
});

socket.emit('message:send', 'Привет');
socket.emit('room:join', 'general');
socket.emit('room:message', { room: 'general', message: 'Всем привет' });
```

## Проверка

```bash
npm test
```
