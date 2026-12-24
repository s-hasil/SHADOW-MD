const {test}=require('node:test');
const assert=require('node:assert/strict');
const {phoneFor,pairingHandler,numberOf}=require('../lib/pairing');
process.env.SHADOW_DB=':memory:';
const {sck}=require('../lib/database/group');
const {notes}=require('../lib/database/notes');
const {warndb}=require('../lib/database/warn');
const wallet=require('../lib/wallet');
const {Levels}=require('../lib/local');

test('phone input, incomplete login and session reuse',async()=>{
    assert.equal(numberOf('+91 98765-43210'),'919876543210');
    for(const value of ['','91a99999999','0123456789','123456','1234567890123456']) assert.throws(()=>numberOf(value));
    assert.equal(await phoneFor({me:{id:'pending'}},'+91 9876543210'),'919876543210');
    assert.equal(await phoneFor({me:{id:'linked'},account:{}},''),null);
});
test('one code per handshake and no QR output',async()=>{
    let calls=0;
    const messages=[];
    const update=pairingHandler({requestPairingCode:async n=>{
        assert.equal(n,'919876543210'); calls++; return 'ABCD1234';
    }},'919876543210',s=>messages.push(s),false);
    await update({connection:'connecting'});
    assert.equal(calls,0);
    await Promise.all([update({qr:'privateQR'}),update({qr:'refresh'})]);
    assert.equal(calls,1);
    assert.match(messages[0],/ABCD-1234/);
    assert.doesNotMatch(messages[0],/privateQR/);
});
test('no pairing after close or on an existing session',async()=>{
    let count=0;
    const socket={requestPairingCode:async()=>{count++;}};
    const update=pairingHandler(socket,'919876543210');
    await update({connection:'close'});
    await update({qr:'unused'});
    await pairingHandler(socket,null)({qr:'unused'});
    assert.equal(count,0);
});
test('group preferences and multiple warnings',async()=>{
    await new sck({id:'a'}).save();
    await sck.updateOne({id:'a'},{events:'true'});
    assert.equal((await sck.findOne({id:'a'})).events,'true');
    for(let i=0;i<2;i++) await new warndb({id:'a'}).save();
    assert.equal((await warndb.find({id:'a'})).length,2);
});
test('notes survive gaps and delete-all is scoped',async()=>{
    for(const note of ['one','two']) await new notes({note}).save();
    await notes.deleteOne({id:'1'});
    await new notes({note:'three'}).save();
    assert.equal((await notes.findOne({id:3})).note,'three');
    await notes.collection.drop();
    assert.equal(await notes.countDocuments(),0);
});
test('wallet cooldown, transfer, deposit, withdrawal and invalid amounts',()=>{
    wallet.daily('x','s',2000);
    assert.equal(wallet.daily('x','s',2000).cd,true);
    wallet.deposit('x','s',900);
    wallet.withdraw('x','s',100);
    wallet.transfer('x','y',200);
    assert.equal(wallet.balance('x').wallet,1000);
    assert.equal(wallet.balance('x').bank,800);
    assert.equal(wallet.balance('y').wallet,200);
    assert.throws(()=>wallet.transfer('x','y',-10));
    assert.equal(wallet.transfer('x','y',5000).noten,true);
    assert.equal(wallet.balance('x').wallet,1000);
});
test('XP level and leaderboard',()=>{
    Levels.appendXp('x','s',8);
    assert.equal(Levels.appendXp('y','s',100),true);
    assert.equal(Levels.fetchLeaderboard('s',1)[0].userID,'y');
});

test('cloud pairing sends the secret only to the socket and never logs it',async t=>{
    const prior=process.env.PAIRING_CODE;
    t.after(()=>{if(prior===undefined) delete process.env.PAIRING_CODE; else process.env.PAIRING_CODE=prior;});
    const messages=[];
    const socket={requestPairingCode:t.mock.fn(async()=>{})};
    process.env.PAIRING_CODE='';
    await pairingHandler(socket,'123456789',s=>messages.push(s),true)({qr:'ready'});
    assert.equal(socket.requestPairingCode.mock.callCount(),0);
    process.env.PAIRING_CODE='A3H6B9XM';
    await pairingHandler(socket,'123456789',s=>messages.push(s),true)({qr:'ready'});
    assert.deepEqual(socket.requestPairingCode.mock.calls[0].arguments,['123456789','A3H6B9XM']);
    assert.doesNotMatch(messages.join(' '),/123456789|A3H6B9XM/);
});
