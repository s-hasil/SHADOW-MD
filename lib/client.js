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

let retries = 0;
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
    const authDir = path.join(__dirname, 'auth_info_baileys');
    if (!fs.existsSync(authDir)) {
        fs.ensureDirSync(authDir);
    }

    const { state, saveCreds } = await useMultiFileAuthState(authDir);
    const { version, isLatest } = await fetchLatestWaWebVersion({ timeout: 20000 });
    console.log("WhatsApp Web version", version.join("."), isLatest ? "current" : "bundled fallback");
    const client = makeWASocket({
        agent,
        logger: pino({ level: 'silent' }),
        browser: Browsers.macOS("Desktop"),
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

    let pairing = false;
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

    client.ev.on('connection.update', async ({connection, lastDisconnect, qr}) => {
        if (connection === 'close') {
            const code = lastDisconnect?.error?.output?.statusCode;
            console.warn('WhatsApp disconnected', code);
            if ([DisconnectReason.loggedOut, DisconnectReason.badSession,
                DisconnectReason.connectionReplaced, DisconnectReason.forbidden, 405, 411].includes(code)) {
                console.error('Check linked devices, account and client version before restarting.');
                process.exitCode = 1;
                fs.unwatchFile(require.resolve('../config'));
                fs.unwatchFile(require.resolve('./myfuncn'));
                return;
            }
            return retry(agent);
        }
        if (qr && !state.creds.registered) {
            if (!Config.PAIRING_NUMBER) require('qrcode-terminal').generate(qr, {small:true});
            else if (!pairing) {
                pairing = true;
                try {
                    console.log('Pairing code:', await client.requestPairingCode(Config.PAIRING_NUMBER.replace(/\D/g,'')));
                } catch {
                    pairing = false;
                    console.error('Pairing failed. Check country code and number.');
                }
            }
        }
        if (connection === 'open') {
            retries = 0;
            console.log('Connected to WhatsApp');
            if (process.env.MONGODB_URI) require('./database-ready')('main').then(ok => {
                if (!ok) console.warn('MongoDB unavailable. Check MONGODB_URI.');
            });
            const dir = path.join(__dirname, '..', 'commands');
            for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.js'))) {
                try { require(path.join(dir, file)); }
                catch (err) { console.error('Plugin failed:', file, err.message); }
            }
            console.log('Registered commands:', events.commands.length);
        }
    });

    // Handle Credentials Update
    client.ev.on('creds.update', saveCreds);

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
                if (require('mongoose').connection.readyState !== 1) return;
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

