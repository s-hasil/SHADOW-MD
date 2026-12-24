const requiresDB = new Set('addnote delnote delallnotes allnotes ban unban warn checkwarn resetwarn setwelcome setgoodbye chatbot bot leaderboard'.split(' '));
function owner(m) {
    if (m.key.fromMe) return true;
    const [number, domain] = (m.sender || '').split('@');
    return domain === 's.whatsapp.net' && !!number &&
        (process.env.OWNER_NUMBER || '').split(',').some(n => n.replace(/\D/g, '') === number);
}

async function dispatch(client, m, commands, config) {
    const body = typeof m.body === 'string' ? m.body : '';
    if (!body) return;
    const trusted = owner(m);
    if (!trusted && config.WORKTYPE !== 'public') return;
    const prefix = [].concat(config.HANDLERS || '.').find(p => p && body.startsWith(p));
    const allowed = c => trusted || !(c.category === 'owner' || c.fromMe || c.owner || c.isOwner || c.onlyOwner || c.sudo || c.admin || c.isAdmin);
    if (!prefix) {
        for (const c of commands) {
            if (allowed(c) && ['body','text'].includes(c.on)) {
                const args = body.trim().split(/\s+/);
                await c.function(client, m, c.on === 'body' ? { args, body } : args, { body });
            }
        }
        return;
    }
    const line = body.slice(prefix.length).trim();
    const name = line.split(/\s+/)[0].toLowerCase();
    if (!name) return;
    const cmd = commands.find(c => c.pattern === name) ||
        commands.find(c => [].concat(c.alias || []).includes(name));
    if (!cmd || !allowed(cmd)) return;
    if (['eval','shell'].includes(cmd.pattern)) return m.reply('Remote execution is disabled.');
    if (requiresDB.has(cmd.pattern) && !await require('./database-ready')('main'))
        return m.reply('Database unavailable. Check MONGODB_URI.');
    if (cmd.category === 'economy' && !await require('./database-ready')('economy'))
        return m.reply('Wallet unavailable. Check MONGODB_URI.');
    const text = line.slice(name.length).trim();
    await cmd.function(client, m, text, { args: text ? text.split(/\s+/) : [], body, prefix, isCmd:true, isCreator:trusted, isOwner:trusted });
}

async function receive(update, handle) {
    if (update.type !== 'notify') return;
    for (const msg of update.messages || []) {
        if (!msg?.message || !msg.key?.id || !/@(g\.us|s\.whatsapp\.net|lid)$/.test(msg.key.remoteJid)) continue;
        try { await handle(msg); }
        catch (error) { console.error('Message handler failed:', error.name); }
    }
}
module.exports = { dispatch, receive };
