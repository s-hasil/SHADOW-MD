/**
 Copyright (C) 2022.
 Licensed under the  GPL-3.0 License;
 You may not use this file except in compliance with the License.
 It is supplied in the hope that it may be useful.
 * @project_name : shadow-Md
 * @author JoyBoySer
 * @description : Shadow,A Multi-functional whatsapp bot.
 * @version 2.0.0
 **/

const { tlang, botpic,cmd, prefix, runtime,Config } = require('../lib')
const axios = require('axios')
const speed = require('performance-now')
//---------------------------------------------------------------------------
cmd({
        pattern: "chat",
        desc: "chat with an AI",
        category: "general",
        use: '<Hii,JoyBoySer>',
        filename: __filename,
    },
    async(Void, citel,text) => {
        if (!text) return citel.reply(prefix+'chat <question>');
        const {OPENAI_API_KEY, OPENAI_MODEL} = process.env;
        if (!OPENAI_API_KEY || !OPENAI_MODEL) return citel.reply('Chat needs OPENAI_API_KEY and OPENAI_MODEL.');
        if (text.length > 2000) return citel.reply('Please keep questions under 2000 characters.');
        try {
            const {data} = await axios.post('https://api.openai.com/v1/responses',
                {model:OPENAI_MODEL, input:text, max_output_tokens:400, store:false},
                {headers:{Authorization:'Bearer '+OPENAI_API_KEY}, timeout:30000});
            const answer = data.output.flatMap(item=>item.content || [])
                .filter(part=>part.type === 'output_text').map(part=>part.text).join('\n');
            return citel.reply(answer || 'No answer returned.');
        } catch { return citel.reply('Chat unavailable. Check the API model, key and billing.'); }
    }
)
//---------------------------------------------------------------------------
