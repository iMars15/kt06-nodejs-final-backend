jest.mock('./config', () => ({
  port: 3000, isPostgres: true, buildMeta: (total, page, limit) => ({ total, page, limit, pages: Math.ceil(total / limit) }),
  prisma: {
    user: { create: jest.fn(), findUnique: jest.fn(), findMany: jest.fn(), count: jest.fn(), update: jest.fn(), delete: jest.fn() },
    post: { create: jest.fn(), findUnique: jest.fn(), findMany: jest.fn(), count: jest.fn(), update: jest.fn(), delete: jest.fn(), deleteMany: jest.fn() },
    $transaction: jest.fn(),
  },
}));
const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('./app');
const { prisma } = require('./config');
const { signAccess, verifyAccess } = require('./utils/jwt');
const user = { id: 1, email: 'user@example.com', name: 'User', role: 'USER', passwordHash: bcrypt.hashSync('password123', 4) };
beforeEach(() => jest.clearAllMocks());
test('health endpoint', async () => { await request(app).get('/health').expect(200, { status: 'ok' }); });
test('unknown route returns 404', async () => { await request(app).get('/missing').expect(404); });
test('registration validates input', async () => { await request(app).post('/auth/register').send({ email: 'bad' }).expect(400); });
test('registration succeeds', async () => { prisma.user.findUnique.mockResolvedValue(null); prisma.user.create.mockResolvedValue(user); const r = await request(app).post('/auth/register').send({ email: user.email, name: user.name, password: 'password123' }).expect(201); expect(r.body.passwordHash).toBeUndefined(); });
test('registration rejects duplicate email', async () => { prisma.user.findUnique.mockResolvedValue(user); await request(app).post('/auth/register').send({ email: user.email, name: user.name, password: 'password123' }).expect(409); });
test('login succeeds', async () => { prisma.user.findUnique.mockResolvedValue(user); const r = await request(app).post('/auth/login').send({ email: user.email, password: 'password123' }).expect(200); expect(r.body.accessToken).toBeTruthy(); });
test('login rejects bad password', async () => { prisma.user.findUnique.mockResolvedValue(user); await request(app).post('/auth/login').send({ email: user.email, password: 'wrongpass' }).expect(401); });
test('protected route rejects missing token', async () => { await request(app).post('/api/posts').send({}).expect(401); });
test('protected route accepts valid token', async () => { prisma.user.findUnique.mockResolvedValue(user); await request(app).get('/auth/me').set('Authorization', `Bearer ${signAccess(user)}`).expect(200); });
test('user can delete own post', async () => { prisma.post.findUnique.mockResolvedValue({ id: 2, authorId: 1 }); prisma.post.delete.mockResolvedValue({}); await request(app).delete('/api/posts/2').set('Authorization', `Bearer ${signAccess(user)}`).expect(204); });
test('user cannot delete another post', async () => { prisma.post.findUnique.mockResolvedValue({ id: 2, authorId: 99 }); await request(app).delete('/api/posts/2').set('Authorization', `Bearer ${signAccess(user)}`).expect(403); });
test('JWT signs and verifies identity', () => { expect(verifyAccess(signAccess(user)).sub).toBe(1); });
test('only admin can change a role', async () => { await request(app).patch('/admin/users/2/role').set('Authorization', `Bearer ${signAccess(user)}`).send({ role: 'MODERATOR' }).expect(403); });
test('authenticated user creates a post', async () => {
  const post = { id: 1, title: 'Post', content: 'Body', published: true, authorId: 1, tags: [] };
  prisma.post.create.mockResolvedValue(post);
  const response = await request(app)
    .post('/api/posts')
    .set('Authorization', `Bearer ${signAccess(user)}`)
    .send({ title: 'Post', content: 'Body', published: true, authorId: 99, tags: [] })
    .expect(201);
  expect(response.body.authorId).toBe(1);
});
test('post list supports filters and pagination', async () => {
  prisma.$transaction.mockResolvedValue([1, [{ id: 1, title: 'Node' }]]);
  const response = await request(app).get('/api/posts?search=node&published=true&page=1&limit=5').expect(200);
  expect(response.body.meta).toEqual({ total: 1, page: 1, limit: 5, pages: 1 });
});
test('OpenAPI contains every route group and model schemas', async () => {
  const response = await request(app).get('/api/docs.json').expect(200);
  expect(response.body.paths['/auth/register']).toBeDefined();
  expect(response.body.paths['/api/posts/{id}']).toBeDefined();
  expect(response.body.paths['/api/users/{id}']).toBeDefined();
  expect(response.body.paths['/admin/users/{id}/role']).toBeDefined();
  expect(response.body.components.schemas.User).toBeDefined();
  expect(response.body.components.schemas.Post).toBeDefined();
  expect(response.body.components.schemas.Tag).toBeDefined();
});
