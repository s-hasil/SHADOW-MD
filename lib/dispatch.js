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
    const text = line.slice(name.length).trim();
    try { await cmd.function(client, m, text, { args: text ? text.split(/\s+/) : [], body, prefix, isCmd:true, isCreator:trusted, isOwner:trusted }); }
    catch(error){
        console.error('Command failed',cmd.pattern,error?.name,error?.response?.status || '');
        return m.reply(prefix+cmd.pattern+' failed. '+(error?.isAxiosError?'External service unavailable.':'Try again or report this command to JoyBoySer.'));
    }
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
