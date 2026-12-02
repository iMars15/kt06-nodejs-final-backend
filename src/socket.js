const { verifyAccess } = require('./utils/jwt');
const { prisma } = require('./config');

const online = new Map();
const publicUser = (user) => ({ id: user.id, email: user.email, name: user.name, role: user.role });

function cleanText(value, field) {
  if (typeof value !== 'string' || !value.trim() || value.length > 2000) throw new Error(`Invalid ${field}`);
  return value.trim();
}

function configureSocket(io) {
  io.use(async (socket, next) => {
    try {
      const payload = verifyAccess(socket.handshake.auth?.token);
      const user = await prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, email: true, name: true, role: true },
      });
      if (!user) return next(new Error('Unauthorized'));
      socket.user = publicUser(user);
      return next();
    } catch {
      return next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    online.set(socket.id, socket.user);
    socket.emit('user:online', [...online.values()]);
    socket.broadcast.emit('user:online', socket.user);

    socket.on('message:send', (message, acknowledge = () => {}) => {
      try {
        io.emit('message:new', { user: socket.user, message: cleanText(message, 'message') });
        acknowledge({ ok: true });
      } catch (error) {
        acknowledge({ ok: false, error: error.message });
      }
    });

    socket.on('room:join', (room, acknowledge = () => {}) => {
      try {
        const name = cleanText(room, 'room');
        socket.join(name);
        acknowledge({ ok: true, room: name });
      } catch (error) {
        acknowledge({ ok: false, error: error.message });
      }
    });

    socket.on('room:leave', (room, acknowledge = () => {}) => {
      try {
        const name = cleanText(room, 'room');
        socket.leave(name);
        acknowledge({ ok: true, room: name });
      } catch (error) {
        acknowledge({ ok: false, error: error.message });
      }
    });

    socket.on('room:message', (payload, acknowledge = () => {}) => {
      try {
        const room = cleanText(payload?.room, 'room');
        const message = cleanText(payload?.message, 'message');
        io.to(room).emit('message:new', { room, user: socket.user, message });
        acknowledge({ ok: true });
      } catch (error) {
        acknowledge({ ok: false, error: error.message });
      }
    });

    socket.on('disconnect', () => {
      online.delete(socket.id);
      socket.broadcast.emit('user:offline', socket.user);
    });
  });
}

module.exports = configureSocket;
