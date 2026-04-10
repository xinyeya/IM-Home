const User = require('./models/User');
const Room = require('./models/Room');
const { isDbReady } = require('./config/db');
const memoryStore = require('./memoryStore');

const ensureDefaultUsers = async () => {
    const defaults = [
        { username: 'admin', password: '123456', role: 'admin' },
        { username: 'demo', password: '123456', role: 'user' },
        { username: 'test1', password: '123456', role: 'user' },
        { username: 'test2', password: '123456', role: 'user' },
        { username: 'test3', password: '123456', role: 'user' }
    ];

    if (!isDbReady()) {
        for (const u of defaults) {
            const exists = memoryStore.findUserByUsername(u.username);
            if (!exists) {
                const seed = Math.random().toString(36).slice(2);
                const avatar = `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`;
                memoryStore.addUser({
                    username: u.username,
                    password: u.password,
                    avatar,
                    role: u.role
                });
            }
        }
        return;
    }

    for (const u of defaults) {
        const exists = await User.findOne({ username: u.username });
        if (exists) continue;

        const seed = Math.random().toString(36).slice(2);
        const avatar = `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`;

        await User.create({
            username: u.username,
            password: u.password,
            avatar,
            role: u.role
        });
    }

    const defaultRoom = await Room.findOne({ name: '公共聊天室' });
    if (!defaultRoom) {
        await Room.create({
            name: '公共聊天室',
            isPrivate: false
        });
    }
};

module.exports = ensureDefaultUsers;
