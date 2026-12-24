// Shadow MD • JoyBoySer • GPL-3.0
const {cmd,commands}=require('../lib/commands');
const {read,put}=require('../lib/local');
const {basename}=require('node:path');
const version=require('../package.json').version;
const repo='https://github.com/s-hasil/SHADOW-MD';
const sections={
    play:['🎮','Arcade',['game','games','fun']],
    studio:['🎨','Media studio',['studio','sticker','converter','media','editor','logo']],
    group:['👥','Groups',['group','admin','groups']],
    tools:['🧰','Tools',['utility','tools','tool','misc']],
    search:['🔎','Search',['search','download','downloader']],
    wallet:['🪙','Economy',['economy']],
    owner:['🔐','Owner',['owner']],
    more:['🛰️','Other',['general']]
};
const disabled=new Set(['exec','eval','shell']);
const visible=()=>commands.filter(c=>c.pattern && !disabled.has(c.pattern) && !c.dontAddCommandList);
const lookup=name=>visible().find(c=>c.pattern===name || [].concat(c.alias||[]).includes(name));
function section(c){
    const cat=String(c.category).toLowerCase();
    return Object.keys(sections).find(k=>sections[k][2].includes(cat)) || 'more';
}
function render(m,request,prefix){
    const theme=read('preferences','menu')?.theme||'nova';
    const compact=theme==='compact';
    const active=visible();
    const title=({nova:'✦  S H A D O W   /   M D',classic:'◈  SHADOW • MD  ◈',compact:'Shadow MD'})[theme];
    const head=['*'+title+'*  v'+version,'_by JoyBoySer_'];
    const keys=Object.keys(sections);
    const page=keys[Number(request)-1] || request;
    if(page && page!=='all' && !sections[page]){
        const c=lookup(page);
        if(!c)return 'No match. Try '+prefix+'menu or '+prefix+'find '+page.slice(0,32);
        return [...head,'','*'+prefix+c.pattern+'* '+(c.use||''),c.desc||c.category,
            c.alias?.length?'Aliases · '+[].concat(c.alias).map(a=>prefix+a).join('  '):''].join('\n').trim();
    }
    const rows=[];
    if(!page && !compact) rows.push('Hello, '+String(m.pushName||'friend').slice(0,32)+' 👋',active.length+' commands  ·  '+keys.length+' categories','');
    for(const [i,key] of keys.entries()){
        if(page && page!=='all' && key!==page)continue;
        const [icon,name]=sections[key];
        const items=active.filter(c=>section(c)===key).map(c=>prefix+c.pattern).sort();
        const label=compact?name:icon+'  '+name;
        if(!page)rows.push(label+'  ·  '+prefix+'menu '+(i+1)+'  ('+items.length+')');
        else rows.push('*'+label+'*',items.join(theme==='classic'?'\n':'   '),'');
    }
    const foot=page?prefix+'menu  ·  '+prefix+'help <command>':prefix+'allmenu  ·  '+prefix+'games  ·  '+prefix+'find sticker';
    return [...head,'',...rows,'',foot].join('\n');
}
function add(pattern,desc,fn,alias=[],category='general'){
    cmd({pattern,desc,alias,category,filename:__filename},(client,m,t,{prefix})=>m.reply(fn(m,t.toLowerCase(),prefix)));
}
cmd({pattern:'help',alias:['menu','listmenu'],category:'general',filename:__filename,desc:'Open menu or look up a command'},
    async(client,m,text,{prefix})=>{
        const caption=render(m,text.toLowerCase().replace(/^\./,''),prefix);
        if(!text && (read('preferences','menu')?.theme||'nova')==='nova'){
            try {return await client.sendMessage(m.chat,{image:await require('../lib/banner')(),caption},{quoted:m});}
            catch { /* Use text if the media upload fails. */ }
        }
        return m.reply(caption);
    });
add('list','Show all commands',(m,t,p)=>render(m,'all',p),['allmenu','commands']);
for(const [name,key] of Object.entries({gamemenu:'play',funmenu:'play',groupmenu:'group',toolmenu:'tools',searchmenu:'search',downloadmenu:'search',stickermenu:'studio',ownermenu:'owner',economymenu:'wallet'})){
    add(name,'Browse '+sections[key][1],(m,t,p)=>render(m,key,p));
}
add('setmenu','Choose nova, classic or compact',(m,t,p)=>{
    if(!['nova','classic','compact'].includes(t))return p+'setmenu nova | classic | compact';
    put('preferences','menu',{theme:t});
    return render(m,'',p);
},['menustyle'],'owner');
add('find','Search commands',(m,t,p)=>!t?p+'find sticker':visible().filter(c=>[c.pattern,c.desc,...[].concat(c.alias||[])].join(' ').toLowerCase().includes(t)).map(c=>p+c.pattern).join('  ')||'No matching command.');
add('owner','Bot creator',()=>'*JoyBoySer*\n'+repo,['creator']);
add('file','Find a plugin file',(m,t)=>basename(lookup(t)?.filename||'Unknown'));
add('repo','Source and releases',()=>'*Shadow MD · JoyBoySer*\n'+repo,['git','sc','script']);
add('status','Bot status',()=>'*Shadow MD · JoyBoySer*\nv'+version+' · '+Math.floor(process.uptime())+'s online\n'+Math.round(process.memoryUsage().rss/1048576)+' MB RAM · '+visible().length+' commands',['about','botinfo']);
add('support','Report an issue',()=>repo+'/issues');
