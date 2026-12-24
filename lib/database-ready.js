// Never open external connections during plugin registration.
const attempts = new Map();
async function ready(kind) {
    const uri = process.env.MONGODB_URI;
    if (!uri) return false;
    if (!attempts.has(kind)) {
        const connect = async () => {
            if (kind === 'main') await require('mongoose').connect(uri,{serverSelectionTimeoutMS:5000});
            if (kind === 'economy') await require('discord-mongoose-economy').connect(uri);
            else if (kind === 'xp') await require('discord-xp').setURL(uri);
            return true;
        };
        attempts.set(kind,connect().catch(() => { attempts.delete(kind); return false; }));
    }
    return attempts.get(kind);
}
module.exports = ready;
