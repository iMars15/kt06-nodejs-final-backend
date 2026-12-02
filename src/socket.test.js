jest.mock('./config', () => ({
  prisma: { user: { findUnique: jest.fn() } },
}));

const http = require('http');
const { Server } = require('socket.io');
const { io: createClient } = require('socket.io-client');
const configureSocket = require('./socket');
const { prisma } = require('./config');
const { signAccess } = require('./utils/jwt');

const user = { id: 1, email: 'chat@example.com', name: 'Chat User', role: 'USER' };
let server;
let io;
let url;
let clients;

function connect(token = signAccess(user)) {
  return new Promise((resolve, reject) => {
    const client = createClient(url, { auth: { token }, transports: ['websocket'], forceNew: true });
    clients.push(client);
    client.once('connect', () => resolve(client));
    client.once('connect_error', reject);
  });
}

beforeEach(async () => {
  clients = [];
  prisma.user.findUnique.mockResolvedValue(user);
  server = http.createServer();
  io = new Server(server);
  configureSocket(io);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  url = `http://127.0.0.1:${server.address().port}`;
});

afterEach(async () => {
  clients.forEach((client) => client.disconnect());
  await new Promise((resolve) => io.close(resolve));
  jest.clearAllMocks();
});

test('rejects a connection without valid JWT', async () => {
  await expect(connect('invalid')).rejects.toThrow('Unauthorized');
});

test('loads authenticated user from database', async () => {
  const client = await connect();
  expect(client.connected).toBe(true);
  expect(prisma.user.findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 1 } }));
});

test('sends online user list on connection', async () => {
  const onlineList = new Promise((resolve, reject) => {
    const client = createClient(url, { auth: { token: signAccess(user) }, transports: ['websocket'], forceNew: true });
    clients.push(client);
    client.once('user:online', resolve);
    client.once('connect_error', reject);
  });
  await expect(onlineList).resolves.toEqual(expect.arrayContaining([expect.objectContaining({ id: 1 })]));
});

test('broadcasts a new message', async () => {
  const client = await connect();
  const received = new Promise((resolve) => client.once('message:new', resolve));
  client.emit('message:send', ' hello ');
  await expect(received).resolves.toEqual(expect.objectContaining({ message: 'hello' }));
});

test('delivers messages only to joined room', async () => {
  const member = await connect();
  const outsider = await connect();
  await new Promise((resolve) => member.emit('room:join', 'team', resolve));
  const received = new Promise((resolve) => member.once('message:new', resolve));
  const outside = jest.fn();
  outsider.on('message:new', outside);
  member.emit('room:message', { room: 'team', message: 'private' });
  await expect(received).resolves.toEqual(expect.objectContaining({ room: 'team', message: 'private' }));
  await new Promise((resolve) => setTimeout(resolve, 30));
  expect(outside).not.toHaveBeenCalled();
});

test('notifies other users about disconnect', async () => {
  const first = await connect();
  const second = await connect();
  const offline = new Promise((resolve) => first.once('user:offline', resolve));
  second.disconnect();
  await expect(offline).resolves.toEqual(expect.objectContaining({ id: 1 }));
});
