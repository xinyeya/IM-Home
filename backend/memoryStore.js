const users = new Map();
const rooms = new Map();
const messages = [];

const randomId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
const randomAvatar = () => {
    const seed = Math.random().toString(36).slice(2);
    return `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`;
};

// Rooms API
const ensureDefaultRoom = () => {
    for (const r of rooms.values()) {
        if (r.name === '公共聊天室') return r;
    }
    const room = {
        _id: `room_${randomId()}`,
        name: '公共聊天室',
        isPrivate: false,
        allowedUsers: [],
        createdAt: new Date()
    };
    rooms.set(room._id, room);
    return room;
};

const getRooms = () => Array.from(rooms.values()).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

const addRoom = ({ name, isPrivate = false, allowedUsers = [] }) => {
    for (const r of rooms.values()) {
        if (r.name === name) return { ok: false, reason: 'Room already exists' };
    }
    const room = {
        _id: `room_${randomId()}`,
        name,
        isPrivate,
        allowedUsers,
        createdAt: new Date()
    };
    rooms.set(room._id, room);
    return { ok: true, room };
};

const deleteRoom = (id) => rooms.delete(id);

const getUsers = () => Array.from(users.values());

const ensureDemoUser = () => {
    for (const u of users.values()) {
        if (u.username === 'demo') return u;
    }
    const demo = {
        _id: `mem_${randomId()}`,
        username: 'demo',
        password: '123456',
        avatar: randomAvatar(),
        createdAt: new Date()
    };
    users.set(demo._id, demo);
    return demo;
};

ensureDemoUser();

const findUserByUsername = (username) => {
    for (const u of users.values()) {
        if (u.username === username) return u;
    }
    return null;
};

const findUserById = (id) => users.get(id) || null;

const listUsers = ({ page = 1, limit = 10 }) => {
    const all = Array.from(users.values()).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const start = (page - 1) * limit;
    return {
        count: all.length,
        data: all.slice(start, start + limit)
    };
};

const addUser = ({ username, password, avatar, role = 'user' }) => {
    const exists = findUserByUsername(username);
    if (exists) return { ok: false, reason: 'User already exists' };

    const user = {
        _id: `mem_${randomId()}`,
        username,
        password,
        avatar: avatar || randomAvatar(),
        role,
        createdAt: new Date()
    };
    users.set(user._id, user);
    return { ok: true, user };
};

const deleteUser = (id) => users.delete(id);

const addMessage = ({ senderId, roomId, content, type = 'text' }) => {
    const sender = findUserById(senderId) || ensureDemoUser();
    const msg = {
        _id: `mem_${randomId()}`,
        sender: { _id: sender._id, username: sender.username, avatar: sender.avatar },
        roomId,
        type,
        content,
        createdAt: new Date()
    };
    messages.push(msg);
    return msg;
};

const getMessages = (roomId, limit = 100) => {
    return messages.filter(m => m.roomId === roomId).slice(-limit);
};

ensureDefaultRoom();

module.exports = {
    ensureDemoUser,
    getUsers,
    findUserByUsername,
    findUserById,
    listUsers,
    addUser,
    deleteUser,
    addMessage,
    getMessages,
    ensureDefaultRoom,
    getRooms,
    addRoom,
    deleteRoom
};
