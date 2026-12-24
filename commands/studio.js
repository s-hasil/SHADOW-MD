// Shadow MD • JoyBoySer
const {cmd}=require('../lib/commands');
const sharp=require('sharp');
const {Sticker,StickerTypes}=require('wa-sticker-formatter');
const options={limitInputPixels:16000000};
const styles={
    mono:img=>img.greyscale(), invert:img=>img.negate({alpha:false}),
    blur:img=>img.blur(9), mirror:img=>img.flop(), rotate:img=>img.rotate(90),
    square:img=>img, brighten:img=>img.modulate({brightness:1.25}),
    sharpen:img=>img.sharpen(), photo:img=>img, retrieve:img=>img
};
const aliases={photo:['toimg','toimage'],retrieve:['retrive'],mono:['bw','grayscale'],sticker:['s','stickerwm']};
for(const pattern of [...Object.keys(styles),'sticker']){
    cmd({pattern,alias:aliases[pattern],category:'studio',filename:__filename,desc:'Reply to a regular photo or sticker. '+pattern},
        async (client,m,text)=>{
            const q=m.quoted;
            if(!q || q.viewOnce || !['imageMessage','stickerMessage',...(pattern==='sticker'?['videoMessage']:[])].includes(q.mtype))
                return m.reply('Reply to a regular photo or sticker. View Once media stays private.');
            if(Number(q.fileLength)>6000000 || Number(q.seconds)>12) return m.reply('Choose a file under 6 MB and 12 seconds.');
            try{
                const data=await q.download();
                if(data.length>6000000)return m.reply('File too large. Choose a smaller photo.');
                if(pattern==='sticker'){
                    const sticker=await new Sticker(data,{pack:'Shadow MD',author:'JoyBoySer',quality:77,
                        type:text.includes('--crop')?StickerTypes.CROPPED:StickerTypes.FULL}).toBuffer();
                    return await client.sendMessage(m.chat,{sticker},{quoted:m});
                }
                const image=await styles[pattern](sharp(data,options)).resize(pattern==='square'?720:1440,pattern==='square'?720:1440,
                    pattern==='square'?{fit:'cover'}:{fit:'inside',withoutEnlargement:true}).jpeg({quality:88}).toBuffer();
                return await client.sendMessage(m.chat,{image,caption:'Shadow MD · JoyBoySer'},{quoted:m});
            }catch{return m.reply('Could not convert this file. Try a fresh, smaller photo. Video stickers require FFmpeg.');}
        });
}
const palettes={neon:['#070c24','#73ffea'],sunset:['#320f2b','#ffba77'],ice:['#091d38','#c5edff']};
for(const [pattern,[bg,ink]] of Object.entries(palettes)){
    cmd({pattern,category:'studio',desc:'Create a name card',use:'<name>',filename:__filename},async(client,m,text,{prefix})=>{
        if(!text)return m.reply(prefix+pattern+' JoyBoySer');
        const name=Array.from(text.replace(/[\x00-\x1f]/g,' ')).slice(0,24).join('').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
        const size=Math.min(112,Math.floor(800/Math.max(Math.min(text.length,24),1)));
        const svg='<svg width="1080" height="600" xmlns="http://www.w3.org/2000/svg"><rect width="1080" height="600" fill="'+bg+'"/><g fill="none" stroke="'+ink+'"><circle cx="540" cy="300" r="241" opacity=".24"/><circle cx="540" cy="300" r="221" opacity=".15"/><path d="M65 120V65H125 M955 535H1015V480" stroke-width="5"/></g><g text-anchor="middle" fill="'+ink+'" font-family="sans-serif"><text x="540" y="150" font-size="19" letter-spacing="9">SHADOW MD</text><text x="540" y="330" font-size="'+size+'" font-weight="bold">'+name+'</text><text x="540" y="470" font-size="22">JoyBoySer</text></g></svg>';
        const image=await sharp(Buffer.from(svg)).png().toBuffer();
        return client.sendMessage(m.chat,{image},{quoted:m});
    });
}
