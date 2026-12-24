const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { dispatch, receive } = require('../lib/dispatch');
const { commands } = require('../lib/commands');
const { smsg } = require('../lib/myfuncn');
require('../commands/shadow-tools');
after(() => {
    for (const file of ['../config','../lib/myfuncn']) require('fs').unwatchFile(require.resolve(file));
});
const config = { HANDLERS:['.','!'], WORKTYPE:'public' };
const chat = '123@s.whatsapp.net';
const message = text => ({ key:{remoteJid:chat,id:'test',fromMe:false}, message:{conversation:text} });
async function reply(body) {
    let output;
    const client = { decodeJid:x=>x, sendMessage:(jid,{text})=>{assert.equal(jid,chat); output=text;} };
    await dispatch(client, smsg(client,message(body),{}), commands, config);
    return output;
}
test('bill keeps every paisa',async()=>assert.equal(await reply('.splitbill 100 3'),'2 × ₹33.33 + 1 × ₹33.34'));
test('rejects zero people', async()=>assert.match(await reply('.splitbill 100 0'),/Usage/));
test('percent',async()=>assert.equal(await reply('!PERCENT 18 500'),'90.00'));
test('Unicode count',async()=>assert.equal(await reply('.wordcount 👩‍💻 hi'),'Words: 2 | Characters: 4'));
test('time zones',async()=>{
    assert.match(await reply('.worldtime Asia/Kolkata'),/\d+:\d+/);
    assert.match(await reply('.worldtime Bad/Zone'),/Asia/);
});
test('help respects prefix',async()=>assert.match(await reply('!shadowtools'),/!splitbill/));
test('owner and private restrictions',async()=>{
    const m = { key:{fromMe:false}, body:'.x', sender:'123@lid' };
    let calls=0;
    const c={pattern:'x',fromMe:true,function:()=>calls++};
    await dispatch({},m,[c],config);
    await dispatch({},m,[{...c,fromMe:false}],{...config,WORKTYPE:'private'});
    assert.equal(calls,0);
    m.key.fromMe=true;
    await dispatch({},m,[c],config);
    assert.equal(calls,1);
});
test('batch filters status and history',async()=>{
    const messages=[message('a'),message('status'),message('b')];
    messages[1].key.remoteJid='status@broadcast';
    const seen=[];
    for(const type of ['append','notify']) await receive({type,messages},m=>seen.push(m.message.conversation));
    assert.deepEqual(seen,['a','b']);
});
test('existing ping uses the real reply helper',async()=>{
    require('../commands/ping');
    assert.match(await reply('.ping'),/Pong/);
});
