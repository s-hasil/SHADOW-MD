/**
 Copyright (C) 2022.
 Licensed under the  GPL-3.0 License;
 You may not use this file except in compliance with the License.
 It is supplied in the hope that it may be useful.
 * @project_name : Shadow-Md
 * @author : JoyBoySer <https://github.com/JoyBoySer>
 * @description : Shadow,A Multi-functional whatsapp bot.
 * @version 0.0.6
 **/

//---------------------------------------------------------------------------
const { cmd } = require('../lib/commands');
cmd({ pattern: 'restart', category: 'owner', fromMe: true, desc: 'Restart this PM2 bot' },
    async (client, message) => {
        if (!/^\d+$/.test(process.env.pm_id || '')) return message.reply('Start this bot with PM2 to enable restart.');
        await message.reply('Restarting Shadow MD.');
        require('child_process').execFile('pm2', ['restart', process.env.pm_id], err => {
            if (err) console.error('PM2 restart failed');
        });
    });

