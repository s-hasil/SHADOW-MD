# Shadow MD phone login

1. Install Node.js 24 LTS. Extract the full project to a writable folder.
2. On Windows double-click Start-Shadow.cmd. On macOS or Linux run npm ci --ignore-scripts and then npm start.
3. Enter the account number with country code, such as 91 followed by your ten-digit Indian mobile number.
4. In WhatsApp open Settings (iPhone) or the three-dot menu (Android), then Linked Devices → Link a Device → Link with phone number instead.
5. Enter the eight-character code from the private bot terminal on your phone. Never send it to anyone. No SMS password, QR scan, session generator or database URL is needed.
6. Wait for Connected to WhatsApp and the plugin count. In Message yourself send .ping, .games and .shadowtools.

The bot runs while your computer and terminal stay on. Reopen the launcher to use the saved connection. If a code expires, stop the bot and restart it. If you removed the linked device, stop the bot and rename lib/auth_info_baileys before relinking. Keep the old folder private. Never delete data/ when relinking.

## Settings

Private mode is the default. The linked account can issue commands. To let other people play, review legacy commands first, then put WORKTYPE=public in config.env. For unattended first startup set PAIRING_NUMBER with country code there. Keep config.env and the console private. See [VPS instructions](deploy-on-vps.md).

SQLite creates data/shadow.sqlite automatically. It starts empty. Existing external records are not imported or erased. Back up the data folder while stopped. Enable group wallets with .act economy as an admin. Use .daily and .wallet to check them.

## Games

Send .games for examples. Try .rps paper, .coin heads or .dice 20.
Use .guess, .quickmath or .scramble, then send the same command with your answer.
Use .endgame to quit. Puzzle rounds expire after five minutes or a restart.
For group Tic-Tac-Toe, two people in the same group send .ttt and alternate numbers 1 to 9.

## Verification and optional services

Run npm test. Routing tests check names and aliases. Offline tests use simulated WhatsApp messages and linking codes. Live WhatsApp delivery, external providers, media conversion, group moderation and hosting controls need separate verification.
Legacy media plugins may require FFmpeg. Chat requires OPENAI_API_KEY and OPENAI_MODEL and incurs API charges. Rotate credentials previously committed to the repository. Remote shell, eval and exec remain disabled.
