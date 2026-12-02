const swaggerJsdoc = require('swagger-jsdoc');

const errorResponse = {
  description: 'Ошибка',
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
};

const postBody = {
  required: true,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/PostInput' } } },
};

module.exports = swaggerJsdoc({
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Blog Platform API',
      version: '3.0.0',
      description: 'Итоговый backend-проект: блог, JWT, RBAC, PostgreSQL и Socket.io.',
    },
    servers: [
      { url: 'http://localhost:3000', description: 'Локальный сервер' },
      { url: process.env.PUBLIC_URL || 'https://example.onrender.com', description: 'Production' },
    ],
    tags: [
      { name: 'Auth' }, { name: 'Posts' }, { name: 'Users' }, { name: 'Admin' }, { name: 'System' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
      schemas: {
        Error: {
          type: 'object',
          required: ['error'],
          properties: { error: { type: 'string', example: 'Недостаточно прав' } },
        },
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            email: { type: 'string', format: 'email', example: 'user@example.com' },
            name: { type: 'string', example: 'Иван' },
            role: { type: 'string', enum: ['USER', 'MODERATOR', 'ADMIN'] },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        Tag: {
          type: 'object',
          properties: { id: { type: 'integer' }, name: { type: 'string', example: 'nodejs' } },
        },
        Post: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            title: { type: 'string', example: 'Express и Prisma' },
            content: { type: 'string', nullable: true },
            published: { type: 'boolean' },
            authorId: { type: 'integer' },
            createdAt: { type: 'string', format: 'date-time' },
            author: { $ref: '#/components/schemas/User' },
            tags: { type: 'array', items: { $ref: '#/components/schemas/Tag' } },
          },
        },
        PostInput: {
          type: 'object',
          required: ['title', 'authorId'],
          properties: {
            title: { type: 'string', maxLength: 200 },
            content: { type: 'string', nullable: true },
            published: { type: 'boolean', default: false },
            authorId: { type: 'integer' },
            tags: { type: 'array', items: { type: 'string' } },
          },
        },
        Pagination: {
          type: 'object',
          properties: {
            total: { type: 'integer' }, page: { type: 'integer' },
            limit: { type: 'integer' }, pages: { type: 'integer' },
          },
        },
        AuthTokens: {
          type: 'object',
          properties: {
            accessToken: { type: 'string' },
            user: { $ref: '#/components/schemas/User' },
          },
        },
      },
    },
    paths: {
      '/health': {
        get: { tags: ['System'], summary: 'Проверка состояния', responses: { 200: { description: 'Сервис работает' } } },
      },
      '/auth/register': {
        post: {
          tags: ['Auth'], summary: 'Регистрация',
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['email', 'name', 'password'], properties: { email: { type: 'string', format: 'email' }, name: { type: 'string' }, password: { type: 'string', minLength: 8 } } } } } },
          responses: { 201: { description: 'Пользователь создан', content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } } }, 400: errorResponse, 409: errorResponse },
        },
      },
      '/auth/login': {
        post: {
          tags: ['Auth'], summary: 'Вход',
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['email', 'password'], properties: { email: { type: 'string', format: 'email' }, password: { type: 'string' } } } } } },
          responses: { 200: { description: 'Токен выдан', content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthTokens' } } } }, 401: errorResponse, 429: errorResponse },
        },
      },
      '/auth/refresh': {
        post: { tags: ['Auth'], summary: 'Обновление access token', responses: { 200: { description: 'Токен обновлён' }, 401: errorResponse } },
      },
      '/auth/logout': {
        post: { tags: ['Auth'], summary: 'Выход', responses: { 204: { description: 'Cookie очищена' } } },
      },
      '/auth/me': {
        get: { tags: ['Auth'], summary: 'Текущий пользователь', security: [{ bearerAuth: [] }], responses: { 200: { description: 'Профиль', content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } } }, 401: errorResponse } },
      },
      '/api/posts': {
        get: {
          tags: ['Posts'], summary: 'Список постов с фильтрами',
          parameters: [
            { name: 'search', in: 'query', schema: { type: 'string' } },
            { name: 'published', in: 'query', schema: { type: 'boolean' } },
            { name: 'authorId', in: 'query', schema: { type: 'integer' } },
            { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 } },
          ],
          responses: { 200: { description: 'Страница постов', content: { 'application/json': { schema: { type: 'object', properties: { data: { type: 'array', items: { $ref: '#/components/schemas/Post' } }, meta: { $ref: '#/components/schemas/Pagination' } } } } } } },
        },
        post: { tags: ['Posts'], summary: 'Создать пост', security: [{ bearerAuth: [] }], requestBody: postBody, responses: { 201: { description: 'Пост создан', content: { 'application/json': { schema: { $ref: '#/components/schemas/Post' } } } }, 400: errorResponse, 401: errorResponse } },
      },
      '/api/posts/{id}': {
        get: { tags: ['Posts'], summary: 'Получить пост', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }], responses: { 200: { description: 'Пост', content: { 'application/json': { schema: { $ref: '#/components/schemas/Post' } } } }, 404: errorResponse } },
        patch: { tags: ['Posts'], summary: 'Изменить свой или любой доступный пост', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }], requestBody: postBody, responses: { 200: { description: 'Пост обновлён' }, 401: errorResponse, 403: errorResponse, 404: errorResponse } },
        delete: { tags: ['Posts'], summary: 'Удалить пост', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }], responses: { 204: { description: 'Пост удалён' }, 401: errorResponse, 403: errorResponse, 404: errorResponse } },
      },
      '/api/users': {
        get: { tags: ['Users'], summary: 'Список пользователей (MODERATOR/ADMIN)', security: [{ bearerAuth: [] }], parameters: [{ name: 'page', in: 'query', schema: { type: 'integer' } }, { name: 'limit', in: 'query', schema: { type: 'integer' } }], responses: { 200: { description: 'Пользователи' }, 401: errorResponse, 403: errorResponse } },
        post: { tags: ['Users'], summary: 'Создать пользователя (ADMIN)', security: [{ bearerAuth: [] }], responses: { 201: { description: 'Пользователь создан' }, 403: errorResponse } },
      },
      '/api/users/{id}': {
        get: { tags: ['Users'], summary: 'Пользователь с постами', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }], responses: { 200: { description: 'Пользователь', content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } } }, 404: errorResponse } },
        patch: { tags: ['Users'], summary: 'Изменить пользователя (ADMIN)', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }], responses: { 200: { description: 'Пользователь обновлён' }, 403: errorResponse } },
        delete: { tags: ['Users'], summary: 'Удалить пользователя (ADMIN)', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }], responses: { 204: { description: 'Пользователь удалён' }, 403: errorResponse } },
      },
      '/admin/users/{id}/role': {
        patch: {
          tags: ['Admin'], summary: 'Изменить роль пользователя', security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['role'], properties: { role: { type: 'string', enum: ['USER', 'MODERATOR', 'ADMIN'] } } } } } },
          responses: { 200: { description: 'Роль изменена' }, 403: errorResponse, 404: errorResponse },
        },
      },
    },
  },
  apis: [],
});
