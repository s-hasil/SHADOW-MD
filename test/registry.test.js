const {test,after} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {dispatch} = require('../lib/dispatch');
const {commands} = require('../lib/commands');
const {smsg} = require('../lib/myfuncn');
process.env.SHADOW_DB = ':memory:';
delete process.env.OWNER_NUMBER;
const config = {HANDLERS:['.'], WORKTYPE:'public'};
const files = fs.readdirSync(__dirname+'/../commands').filter(x=>x.endsWith('.js'));
for(const file of files) require('../commands/'+file);
after(()=>{
    for(const file of Object.keys(require.cache)) fs.unwatchFile(file);
});
const named = commands.filter(c=>c.pattern);
const routes = named.flatMap(c=>[c.pattern,...(c.alias||[])].map(name=>[name,c]));
test('registry has unique commands and aliases',()=>{
    console.log(files.length,'files',named.length,'commands',routes.length-named.length,'aliases');
    assert.equal(new Set(routes.map(([key])=>key)).size,routes.length);
    for(const c of commands) assert.equal(typeof c.function,'function');
});
test('every command and alias resolves to the expected plugin without running external actions',async()=>{
    const spies=commands.map(c=>({...c,function:()=>{selected=c;}}));
    let selected;
    for(const [name,c] of routes){
        selected=null;
        const m={key:{fromMe:true},body:'.'+name,reply:r=>{selected=r;}};
        await dispatch({},m,spies,config);
        if(['eval','shell'].includes(c.pattern)) assert.match(selected,/disabled/);
        else assert.equal(selected,c,name);
    }
});
async function send(body, player='11', chat='123@g.us'){
    const out=[];
    const client={sendButtonText:async(jid,buttons,text)=>out.push(text),decodeJid:x=>x,sendMessage:async (jid,payload)=>{assert.equal(jid,chat);out.push(payload.text||payload.caption);}};
    const key={remoteJid:chat,id:'test',fromMe:false,participant:player+'@s.whatsapp.net'};
    const m=smsg(client,{message:{conversation:body},key,pushName:'Test'}, {});
    await dispatch(client,m,commands,config);
    return out.join('\n');
}
for(const name of 'truth dare question help menu list uptime runtime'.split(' ')){
    test(name,async()=>assert.match(await send('.'+name),/\S/));
}
for(const name of 'imdb weather horo google image tts video play ringtone pint mediafire audio yts tiny emix'.split(' ')){
    test(name+' missing input',async()=>assert.match(await send('.'+name),/\S/));
}
test('binary and text',async()=>{
    assert.equal(await send('.ebinary A'),'1000001');
    assert.equal(await send('.dbinary 1000001'),'A');
    assert.match(await send('.fliptext hello'),/olleh/);
});
test('arcade menu and single moves',async()=>{
    assert.match(await send('.games'),/scramble/);
    assert.match(await send('.coin heads'),/heads|tails/);
    assert.match(await send('.dice 2'),/[12] \/ 2/);
    assert.match(await send('.dice 101'),/Choose/);
    assert.match(await send('.rps paper'),/I chose/);
});
test('puzzle sessions isolate players and chats',async()=>{
    const prompt=await send('.quickmath');
    const [,a,b]=prompt.match(/(\d+) × (\d+)/);
    assert.match(await send('.endgame','12'),/No active/);
    assert.match(await send('.endgame','11','999@g.us'),/No active/);
    assert.match(await send('.quickmath '+a*b),/Correct/);
    assert.match(await send('.scramble'),/Unscramble/);
    assert.match(await send('.endgame'),/ended/);
    await send('.guess');
    let low=1, high=50;
    for(let i=0;i<6;i++){
        const mid=Math.floor((low+high)/2);
        const result=await send('.guess '+mid);
        if(result.includes('Correct')) return;
        if(result.includes('Higher')) low=mid+1;
        else high=mid-1;
    }
    assert.fail('guess round failed');
});
test('two-player tic tac toe stays in one group and finishes with local storage',async()=>{
    assert.match(await send('.ttt'),/Waiting/);
    assert.match(await send('.ttt','22','999@g.us'),/Waiting/);
    assert.match(await send('.ttt','22'),/Current turn/);
    for(const [move,user] of [['1','11'],['4','22'],['2','11'],['5','22']]) await send(move,user);
    assert.match(await send('3'),/@11 won/);
});
test('alive, missing chat config and local wallet settings',async()=>{
    delete process.env.OPENAI_API_KEY;
    assert.match(await send('.alive'),/Uptime/);
    assert.match(await send('.chat hello'),/OPENAI_API_KEY/);
    assert.match(await send('.wallet'),/not active/);
});
test('scramble can be solved and ends after three errors',async()=>{
    const prompt=await send('.scramble');
    const clue=prompt.split(' ')[1].slice(0,-1);
    const sorted=s=>[...s].sort().join('');
    const answer='rocket galaxy planet shadow dragon pirate castle meteor puzzle forest'.split(' ').find(w=>sorted(w)===sorted(clue));
    assert.notEqual(answer,clue);
    assert.match(await send('.scramble '+answer),/Correct/);
    await send('.scramble');
    await send('.scramble wrong');
    await send('.scramble wrong');
    assert.match(await send('.scramble wrong'),/Game over/);
});
test('group settings are available without a server',async()=>{
    const {sck}=require('../lib/database/group');
    await sck.updateOne({id:'123@g.us'},{economy:'true'});
    assert.equal((await sck.findOne({id:'123@g.us'})).economy,'true');
    assert.match(await send('.daily'),/2000/);
    assert.match(await send('.wallet'),/Purse/);
    assert.match(await send('.deposit 20'),/20/);
    assert.match(await send('.withdraw 10'),/10/);
});
test('privileged actions cannot run as an ordinary sender',async()=>{
    let count=0;
    const plugins=commands.map(c=>({...c,function:()=>count++}));
    for(const name of ['restart','shell','eval','exec','delallnotes'])
        await dispatch({}, {body:'.'+name,key:{fromMe:false},sender:'99@s.whatsapp.net'},plugins,config);
    assert.equal(count,0);
});
test('mocked AI reply parses text and only forwards the current prompt',async t=>{
    const axios=require('axios');
    process.env.OPENAI_API_KEY='test-only';
    process.env.OPENAI_MODEL='mock';
    t.after(()=>{delete process.env.OPENAI_API_KEY; delete process.env.OPENAI_MODEL;});
    const post=t.mock.method(axios,'post',async()=>({data:{output:[{content:[{type:'output_text',text:'Test answer'}]}]}}));
    assert.equal(await send('.chat hello'),'Test answer');
    assert.equal(post.mock.calls[0].arguments[1].input,'hello');
});

test('Nova header, shortcuts and theme switching',async()=>{
    const image=await require('../lib/banner')();
    assert.equal((await require('sharp')(image).metadata()).width,1000);
    assert.match(await send('.menu'),/JoyBoySer/);
    assert.match(await send('.menu 2'),/\.photo/);
    assert.match(await send('.gamemenu'),/\.guess/);
    assert.match(await send('.find neon'),/\.neon/);
    assert.match(await send('.creator'),/JoyBoySer/);
    assert.match(await send('.repo'),/s-hasil/);
    for(const style of ['classic','compact','nova']){
        let response='';
        await dispatch({}, {key:{fromMe:true},body:'.setmenu '+style,reply:v=>response=v},commands,config);
        assert.equal(require('../lib/local').read('preferences','menu').theme,style);
        assert.match(response,/JoyBoySer/);
    }
});
test('pocket utilities and private task lists',async()=>{
    assert.equal(await send('.calc 12 * 8'),'96');
    assert.equal(await send('.calc 1 / 0'),'Undefined result');
    assert.equal(await send('.reverse Hi👋'),'👋iH');
    assert.equal(await send('.unb64 '+await send('.b64 Hello')),'Hello');
    assert.equal((await send('.style abc')).split('\n').length,3);
    assert.match(await send('.teams a,b,c,d'),/🔵.*\n🟠/);
    assert.match(await send('.duel'),/win|Draw/);
    assert.match(await send('.match A | B'),/%/);
    assert.match(await send('.choose tea | coffee'),/^(tea|coffee)$/);
    assert.match(await send('.countdown 2050-01-01'),/days/);
    await send('.todo Write tests');
    assert.match(await send('.tasks'),/Write tests/);
    assert.equal(await send('.tasks','22'),'No tasks yet.');
    assert.match(await send('.done 1'),/0/);
    assert.match(await send('.cleartasks confirm'),/0/);
});
test('media tools produce valid images and WebP',async()=>{
    const sharp=require('sharp');
    const input=await sharp({create:{width:60,height:80,channels:3,background:'red'}}).png().toBuffer();
    for(const name of ['photo','retrieve','mono','invert','blur','mirror','rotate','square','brighten','sharpen','sticker','neon','sunset','ice']){
        let output;
        const client={sendMessage:async(jid,payload)=>{output=payload.image||payload.sticker;}};
        const m={body:'.'+name+' JoyBoySer',key:{fromMe:false},chat:'a',quoted:{mtype:'imageMessage',download:async()=>input},reply:()=>{}};
        await dispatch(client,m,commands,config);
        assert.ok(output,name);
        const info=await sharp(output).metadata();
        assert.equal(info.format,name==='sticker'?'webp':['ice','neon','sunset'].includes(name)?'png':'jpeg');
    }
});
test('private photo is never downloaded',async()=>{
    let count=0;
    await dispatch({}, {body:'.retrive',key:{fromMe:false},quoted:{mtype:'imageMessage',viewOnce:true,download:()=>count++},reply:()=>{}},commands,config);
    assert.equal(count,0);
});
test('quoted media is wrapped for Baileys and private quotes stay unavailable',()=>{
    const wrap=quotedMessage=>smsg({decodeJid:x=>x},{key:{remoteJid:'11@s.whatsapp.net',id:'test'},message:{
        extendedTextMessage:{text:'.photo',contextInfo:{quotedMessage,stanzaId:'q',participant:'22@s.whatsapp.net'}}
    }},{});
    const image=wrap({imageMessage:{mimetype:'image/jpeg'}});
    assert.equal(image.quoted.fakeObj.message.imageMessage.mimetype,'image/jpeg');
    assert.equal(image.quoted.fakeObj.key.id,'q');
    assert.equal(wrap({viewOnceMessageV2:{message:{imageMessage:{}}}}).quoted,null);
    assert.equal(wrap({imageMessage:{viewOnce:true}}).quoted,null);
});
