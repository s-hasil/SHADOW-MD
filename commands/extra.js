/*
 *
 Copyright (C) 2022.
 Licensed under the  GPL-3.0 License;
 You may not use this file except in compliance with the License.
 It is supplied in the hope that it may be useful.
 * @project_name : Shadow-Md
 * @author JoyBoySer
 * @description : Shadow,A Multi-functional whatsapp bot.
 * @version 2.0.0
 *
 */

const {cmd} = require('../lib')
const PastebinAPI = require("pastebin-js");

cmd({
        pattern: "pastebin",
        desc: "Publish quoted text to Pastebin",
        category: "general",
        filename: __filename,
    },
    async(Void, citel) => {
        if(!citel.quoted) return citel.reply('Please quote any text to get link.')
        if(!process.env.PASTEBIN_KEY) return citel.reply('Pastebin requires PASTEBIN_KEY.');
        const pastebin=new PastebinAPI(process.env.PASTEBIN_KEY);
        let data = await pastebin.createPaste(citel.quoted.text, "JoyBoySer-Pastebin")
        citel.reply('_Here is your link._\n'+data)
    }
);

