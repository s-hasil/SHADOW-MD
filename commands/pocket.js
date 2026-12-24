// Shadow MD • JoyBoySer
const {cmd}=require('../lib/commands');
const {randomInt}=require('node:crypto');
const {read,put}=require('../lib/local');
function add(pattern,desc,fn,alias=[],category='utility'){
    cmd({pattern,desc,alias,category,filename:__filename},async(client,m,text,{prefix})=>{
        const value=text || m.quoted?.text || '';
        if(value.length>1500)return m.reply('Use up to 1500 characters.');
        return m.reply(String(await fn(value,m,prefix)).slice(0,3500));
    });
}
add('reverse','Reverse a message',t=>t?Array.from(new Intl.Segmenter().segment(t),x=>x.segment).reverse().join(''):'Enter or quote text.');
add('style','Typography styles',t=>t?[0x1d400,0x1d5d4,0x1d670].map(start=>t.replace(/[a-z]/gi,c=>String.fromCodePoint(start+c.charCodeAt(0)-(c<'a'?65:71)))).join('\n'):'Enter text.',['styletext','font']);
add('calc','Example: 12 * 8',t=>{
    const parts=/^(-?\d+(?:\.\d+)?)\s*([+*/%-])\s*(-?\d+(?:\.\d+)?)$/.exec(t);
    if(!parts)return 'Try 12 * 8';
    const [,x,op,y]=parts,a=Number(x),b=Number(y);
    const v={'+':a+b,'-':a-b,'*':a*b,'/':a/b,'%':a%b}[op];
    return Number.isFinite(v)?Number(v.toPrecision(12)):'Undefined result';
},['calculator']);
add('b64','Encode text as Base64',t=>t?Buffer.from(t).toString('base64'):'Enter text.');
add('unb64','Decode Base64',t=>t && Buffer.from(t,'base64').toString('base64')===t?Buffer.from(t,'base64').toString():'Invalid Base64.');
add('choose','Pick from options separated by |',t=>{
    const choices=t.split('|').map(x=>x.trim()).filter(Boolean);
    return choices.length<2?'Try tea | coffee':choices[randomInt(choices.length)];
});
add('match','Two names separated by |',t=>{
    const names=t.split('|').map(x=>x.trim()).filter(Boolean);
    return names.length===2?names.join(' × ')+' · '+randomInt(101)+'% 💫 (just for fun)':'Try Alex | Sam';
},['matches'],'fun');
add('teams','Split names into two teams',t=>{
    const users=t.split(',').map(x=>x.trim()).filter(Boolean);
    if(users.length<2)return 'Enter names separated by commas.';
    for(let i=users.length-1;i>0;i--){const j=randomInt(i+1);[users[i],users[j]]=[users[j],users[i]];}
    const mid=Math.ceil(users.length/2);
    return '🔵 '+users.slice(0,mid).join(', ')+'\n🟠 '+users.slice(mid).join(', ');
},[],'game');
add('duel','Challenge the bot',()=>['🏆 You win!','⚡ Draw!','🛡️ Shadow wins!'][randomInt(3)],[],'game');
add('countdown','Days until YYYY-MM-DD',t=>{
    const d=new Date(t+'T00:00:00+05:30');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(t)||isNaN(d)||new Date(+d+19800000).toISOString().slice(0,10)!==t)return 'Use YYYY-MM-DD.';
    const days=Math.ceil((d-Date.now())/86400000);
    return days===0?'Today':Math.abs(days)+(days<0?' days ago':' days left');
});
for(const pattern of ['todo','tasks','done','cleartasks']){
    add(pattern,'Personal tasks in this chat',(t,m,p)=>{
        const id=m.chat+':'+m.sender;
        const a=read('tasks',id)||[];
        if(pattern==='tasks')return a.map((v,i)=>(i+1)+'. '+v).join('\n')||'No tasks yet.';
        if(pattern==='todo'){
            if(!t.trim()||a.length>=20)return 'Enter a task. Maximum 20 tasks.';
            a.push(t.trim().slice(0,120));
        }
        if(pattern==='done'){
            if(!/^\d+$/.test(t)||+t<1||+t>a.length)return p+'done <task number>';
            a.splice(+t-1,1);
        }
        if(pattern==='cleartasks'){
            if(t!=='confirm')return p+'cleartasks confirm';
            a.length=0;
        }
        put('tasks',id,a);
        return 'Tasks remaining: '+a.length;
    });
}
