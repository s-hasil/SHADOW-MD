const {atomic,read,put,list}=require('./local');
function balance(id) {
    if (!id) throw new Error('Missing player');
    return read('wallet',id) || {userID:id,wallet:0,bank:0,bankCapacity:10000,dailyAt:0};
}
function save(user) {
    for (const n of [user.wallet,user.bank,user.bankCapacity])
        if(!Number.isSafeInteger(n) || n<0) throw new RangeError('Invalid balance');
    put('wallet',user.userID,user);
}
function change(id,amount,action) {
    const n=Number(amount);
    if (!Number.isSafeInteger(n) || n<0) throw new RangeError('Use whole coins');
    return atomic(()=>{
        const user=balance(id);
        const result=action(user,n);
        if(result) return result;
        save(user);
        return {amount:n,...user};
    });
}
module.exports={
    balance,
    give:(id,server,n)=>change(id,n,(u,v)=>{u.wallet+=v;}),
    deduct:(id,server,n)=>change(id,n,(u,v)=>{u.wallet-=v;}),
    giveCapacity:(id,server,n)=>change(id,n,(u,v)=>{u.bankCapacity+=v;}),
    deposit:(id,server,n)=>change(id,n,(u,v)=>{
        if(!v || v>u.wallet || u.bank+v>u.bankCapacity) return {noten:true};
        u.bank+=v; u.wallet-=v;
    }),
    withdraw:(id,server,n)=>change(id,n,(u,v)=>{
        if(!v || v>u.bank) return {noten:true};
        u.bank-=v; u.wallet+=v;
    }),
    transfer:(from,to,n)=>change(from,n,(u,v)=>{
        if(!v || v>u.wallet || from===to) return {noten:true};
        const other=balance(to);
        u.wallet-=v; other.wallet+=v; save(other);
    }),
    daily:(id,server,n)=>change(id,n,(u,v)=>{
        const now=Date.now();
        const left=u.dailyAt+86400000-now;
        if(left>0) return {cd:true,cdL:Math.ceil(left/60000)+' minutes'};
        u.dailyAt=now; u.wallet+=v;
    }),
    lb:(server,n)=>list('wallet').sort((a,b)=>b.wallet-a.wallet).slice(0,n)
};
