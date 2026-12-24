const pino = require('pino');
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason,
    jidDecode, Browsers, makeCacheableSignalKeyStore, fetchLatestWaWebVersion
} = require('@whiskeysockets/baileys');
const fs = require('fs-extra');
const path = require('path');
const { parsePhoneNumber } = require('awesome-phonenumber');
const { smsg } = require('./myfuncn');
const Config = require('../config');
const events = require('./commands');
const { dispatch, receive } = require('./dispatch');

const {phoneFor, pairingHandler} = require('./pairing');
let retries = 0;
let versionCache;
async function webVersion() {
    if (versionCache && Date.now() < versionCache.until) return versionCache;
    const latest = await fetchLatestWaWebVersion({ timeout: 20000 });
    if (latest.isLatest) versionCache = {...latest, until:Date.now()+3600000};
    return latest;
}
function retry(agent) {
    const delay = Math.min(60000, 2000 * 2 ** retries++);
    console.warn('Retrying in', delay / 1000, 'seconds');
    setTimeout(() => start({ agent }).catch(() => retry(agent)), delay);
}

async function start({ agent } = {}) {
    const cache = new Map();
    const store = {
        contacts: Object.create(null),
        loadMessage: async (jid, id) => cache.get(jid + ':' + id)
    };
    // Ensure auth directory exists
    const authDir = path.join(process.env.SHADOW_HOME || __dirname, 'auth_info_baileys');
    if (!fs.existsSync(authDir)) {
        fs.ensureDirSync(authDir, { mode: 0o700 });
    }

    const { state, saveCreds } = await useMultiFileAuthState(authDir);
    let phone;
    try { phone = await phoneFor(state.creds, Config.PAIRING_NUMBER); }
    catch (err) {
        console.error(err.message);
        process.exitCode = 1;
        fs.unwatchFile(require.resolve('../config'));
        fs.unwatchFile(require.resolve('./myfuncn'));
        return;
    }
    // An interrupted pairing can leave a provisional identity, with no signed account.
    if (phone) {
        delete state.creds.me;
        delete state.creds.pairingCode;
        state.creds.registered = false;
    }
    const { version, isLatest } = await webVersion();
    console.log("WhatsApp Web version", version.join("."), isLatest ? "current" : "bundled fallback");
    const client = makeWASocket({
        agent,
        logger: pino({ level: 'silent' }),
        browser: Browsers.macOS("Chrome"),
        auth: {
            creds: state.creds,
            keys: makeCacheableSignalKeyStore(state.keys, pino({ level: "fatal" }).child({ level: "fatal" })),
        },
        version,
        connectTimeoutMs: 60000,
        keepAliveIntervalMs: 10000,
        emitOwnEvents: true,
        fireInitQueries: false,
        generateHighQualityLinkPreview: true,
        syncFullHistory: false,
        markOnlineOnConnect: false,
        getMessage: async key => (await store.loadMessage(key.remoteJid, key.id))?.message
    });

    client.ev.on('connection.update', pairingHandler(client, phone));
    let saving = Promise.resolve();
    client.ev.on('creds.update', () => {
        saving = saving.then(saveCreds).catch(() => console.error('Session save failed. Check folder permissions.'));
    });
    client.sendButtonText = (jid, buttons, text) => client.sendMessage(jid,{text});
    // Helpers
    client.decodeJid = (jid) => {
        if (!jid) return jid;
        if (/:\d+@/gi.test(jid)) {
            let decode = jidDecode(jid) || {};
            return decode.user && decode.server && decode.user + '@' + decode.server || jid;
        } else return jid;
    };

    client.getName = async jid => {
        const id = client.decodeJid(jid);
        if (id.endsWith('@g.us')) {
            try { return (await client.groupMetadata(id)).subject || id; }
            catch { return id; }
        }
        const contact = store.contacts[id] || {};
        return contact.name || contact.notify || contact.verifiedName || id.split('@')[0];
    };

    client.ev.on('connection.update', async ({connection, lastDisconnect}) => {
        if (connection === 'close') {
            const code = lastDisconnect?.error?.output?.statusCode;
            console.warn('WhatsApp disconnected', code);
            if (code === 405) {
                versionCache = null;
                if (retries < 3) return retry(agent);
            }
            if (code === DisconnectReason.restartRequired) {
                await saving;
                return start({agent}).catch(() => retry(agent));
            }
            if ([DisconnectReason.loggedOut, DisconnectReason.badSession,
                DisconnectReason.connectionReplaced, DisconnectReason.forbidden, 405, 411].includes(code)) {
                console.error('Check linked devices, account and client version before restarting.');
                process.exitCode = 1;
                fs.unwatchFile(require.resolve('../config'));
                fs.unwatchFile(require.resolve('./myfuncn'));
                return;
            }
            await saving;
            return retry(agent);
        }
        if (connection === 'open') {
            retries = 0;
            if (!global.owner.length && client.user?.id) global.owner = [jidDecode(client.user.id).user];
            console.log('Connected to WhatsApp. Send .ping or .games in Message yourself.');
            const dir = path.join(__dirname, '..', 'commands');
            for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.js'))) {
                try { require(path.join(dir, file)); }
                catch (err) { console.error('Plugin failed:', file, err.message); }
            }
            console.log('Registered commands:', events.commands.length);
        }
    });



    for (const event of ['contacts.upsert','contacts.update']) {
        client.ev.on(event, contacts => {
            for (const contact of contacts) {
                const id = client.decodeJid(contact.id);
                store.contacts[id] = { ...store.contacts[id], ...contact };
            }
        });
    }

    client.ev.on('messages.upsert', update => receive(update, async msg => {
        msg.message = msg.message.ephemeralMessage?.message || msg.message;
        const key = msg.key.remoteJid + ':' + msg.key.id;
        if (cache.has(key)) return;
        cache.set(msg.key.remoteJid + ':' + msg.key.id, msg);
        if (cache.size > 500) cache.delete(cache.keys().next().value);
        const m = await smsg(client, msg, store);
        await dispatch(client, m, events.commands, Config);
    }));

    // Group Participants Update
    client.ev.on('group-participants.update', async (anu) => {
        try {
            let metadata = await client.groupMetadata(anu.id);
            let participants = anu.participants;
            for (let num of participants) {
                // Antifake Logic
                if (anu.action === 'add' && Config.antifake && num.endsWith('@s.whatsapp.net')) {
                    const countryCode = parsePhoneNumber('+' + num.split('@')[0]).countryCode;
                    if (countryCode && String(Config.antifake).split(/, */).includes(String(countryCode))) {
                        await client.sendMessage(anu.id, { text: `${countryCode} number is not allowed` });
                        await client.groupParticipantsUpdate(anu.id, [num], 'remove');
                        continue;
                    }
                }

                // Welcome/Goodbye/Promote/Demote Logic

                const { sck } = require('./database/group');
                let checkinfo = await sck.findOne({ id: anu.id });
                if (checkinfo) {
                    let events = checkinfo.events || "false";
                    let ppuser;
                    try {
                        ppuser = await client.profilePictureUrl(num, 'image');
                    } catch {
                        ppuser = 'https://i0.wp.com/www.gambarunik.id/wp-content/uploads/2019/06/Top-Gambar-Foto-Profil-Kosong-Lucu-Tergokil-.jpg';
                    }

                    if (anu.action == 'add' && events == "true") {
                        let welcome_messages = checkinfo.welcome
                            .replace(/@user/gi, `@${num.split("@")[0]}`)
                            .replace(/@gname/gi, metadata.subject)
                            .replace(/@desc/gi, metadata.desc || "")
                            .replace(/@count/gi, metadata.participants.length);

                        if (/@pp/g.test(welcome_messages)) {
                            await client.sendMessage(anu.id, {
                                image: { url: ppuser },
                                caption: welcome_messages.replace(/@pp/g, ''),
                                mentions: [num]
                            });
                        } else {
                            await client.sendMessage(anu.id, { text: welcome_messages, mentions: [num] });
                        }
                    } else if (anu.action == 'remove' && events == "true") {
                        let goodbye_messages = checkinfo.goodbye
                            .replace(/@user/gi, `@${num.split("@")[0]}`)
                            .replace(/@gname/gi, metadata.subject)
                            .replace(/@desc/gi, metadata.desc || "")
                            .replace(/@count/gi, metadata.participants.length);

                        if (/@pp/g.test(goodbye_messages)) {
                            await client.sendMessage(anu.id, {
                                image: { url: ppuser },
                                caption: goodbye_messages.replace(/@pp/g, ''),
                                mentions: [num]
                            });
                        } else {
                            await client.sendMessage(anu.id, { text: goodbye_messages, mentions: [num] });
                        }
                    } else if (anu.action == 'promote') {
                        await client.sendMessage(anu.id, {
                            image: { url: ppuser },
                            caption: `[ PROMOTE - DETECTED ]\n\nName : @${num.split("@")[0]}\nStatus : Member -> Admin\nGroup : ${metadata.subject}`,
                            mentions: [num]
                        });
                    } else if (anu.action == 'demote') {
                        await client.sendMessage(anu.id, {
                            image: { url: ppuser },
                            caption: `[ DEMOTE - DETECTED ]\n\nName : @${num.split("@")[0]}\nStatus : Admin -> Member`,
                            mentions: [num]
                        });
                    }
                }
            }
        } catch (err) {
            console.log(err);
        }
    });

    return client;
}

module.exports = { start, retry };

