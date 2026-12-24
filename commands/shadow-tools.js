// Shadow MD • JoyBoySer
const { cmd } = require('../lib/commands');

const tools = {
    wordcount(text) {
        return 'Words: ' + (text.match(/\S+/gu) || []).length + ' | Characters: ' +
            Array.from(new Intl.Segmenter().segment(text)).length;
    },
    worldtime(zone) {
        try {
            return new Intl.DateTimeFormat('en-IN', {
                timeZone: zone || 'Asia/Kolkata', dateStyle:'medium', timeStyle:'long'
            }).format(new Date());
        } catch { return 'Use a city zone such as Asia/Dubai or Europe/London.'; }
    },
    splitbill(text) {
        const match = /^(\d{1,9})(?:\.(\d{1,2}))?\s+([1-9]\d{0,3})$/.exec(text);
        if (!match) return 'Usage: splitbill 450.50 3';
        const total = Number(match[1])*100 + Number((match[2] || '').padEnd(2,'0'));
        const people = Number(match[3]), extra = total % people;
        const share = Math.floor(total / people);
        const row = (n, amount) => n + ' × ₹' + (amount/100).toFixed(2);
        return row(people-extra, share) + (extra ? ' + ' + row(extra, share+1) : '');
    },
    percent(text) {
        const match = /^(\d{1,6}(?:\.\d+)?)\s+(\d{1,10}(?:\.\d+)?)$/.exec(text);
        return match ? (Number(match[1])*Number(match[2])/100).toFixed(2) : 'Usage: percent 18 500';
    }
};
for (const [pattern, run] of Object.entries(tools)) {
    cmd({ pattern, category:'utility', desc:pattern }, (client,m,text) =>
        client.sendMessage(m.chat, { text:run(text) }, { quoted:m }));
}
cmd({ pattern:'shadowtools', category:'utility' }, (client,m,text,{prefix}) =>
    client.sendMessage(m.chat, {text:['wordcount Hello world','worldtime Asia/Dubai','splitbill 500 3','percent 18 500'].map(s=>prefix+s).join('\n')}));
