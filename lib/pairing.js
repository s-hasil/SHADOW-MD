const readline = require('node:readline/promises');

function numberOf(value) {
    const digits = value.trim().replace(/[ ()-]/g,'').replace(/^\+/,'');
    if (!/^[1-9]\d{7,14}$/.test(digits)) throw new Error('Enter 8–15 digits including the country code, e.g. +91 followed by your number.');
    return digits;
}

async function phoneFor(creds, configured) {
    if (creds.account && creds.me?.id) return null;
    if (configured?.trim()) return numberOf(configured);
    if (!process.stdin.isTTY) throw new Error('First start needs a terminal or PAIRING_NUMBER in config.env.');
    const rl = readline.createInterface({input:process.stdin, output:process.stdout});
    try {
        while (true) {
            const value = await rl.question('WhatsApp number with country code (+91 for India): ');
            try { return numberOf(value); } catch (err) { console.warn(err.message); }
        }
    } finally { rl.close(); }
}

// Baileys signals that the login handshake is ready through its qr event.
// Never display the QR or request another code on each refresh.
function pairingHandler(socket, phone, show = console.log, cloud = Boolean(process.env.SHADOW_HOME)) {
    let sent = false;
    let finished = false;
    return async ({connection,qr}) => {
        if (connection === 'open' || connection === 'close') finished = true;
        if (!phone || !qr || finished || sent) return;
        sent = true;
        try {
            if (cloud) {
                const secret = process.env.PAIRING_CODE || '';
                if (!/^[A-HJ-KM-NP-TV-Z2-9]{8}$/.test(secret)) {
                    show('Set a fresh private PAIRING_CODE for first login. See CLOUD.md.');
                    return;
                }
                await socket.requestPairingCode(phone, secret);
                if (!finished) show('Enter the private PAIRING_CODE in WhatsApp Linked Devices now.');
                return;
            }
            const code = await socket.requestPairingCode(phone);
            if (!finished) show('WhatsApp → Linked Devices → Link a Device → Link with phone number instead\nPrivate linking code: '+code.slice(0,4)+'-'+code.slice(4)+'\nOnly enter this code on your own phone. Restart if it expires.');
        } catch {
            if (!finished) show('Could not get a linking code. Check the phone number and restart.');
        }
    };
}
module.exports = {numberOf, phoneFor, pairingHandler};
