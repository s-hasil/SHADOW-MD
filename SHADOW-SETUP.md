# Shadow MD quick check
Use Node 22 or 24 and npm. In a fresh checkout run:

    npm ci
    npm test
    WORKTYPE=private npm start

On Windows PowerShell use `$env:WORKTYPE="private"; npm start`.
For a permanent setting put WORKTYPE=private in config.env. The original config defaults to public. Review legacy plugins and config before enabling public replies.
Keep QR codes, pairing codes, auth files and config.env private. Link from WhatsApp > Linked devices on a trusted machine. Leave PAIRING_NUMBER empty for QR.
Send .shadowtools and .ping from the linked account. Try .splitbill 500 3.
The new utilities need no database. Legacy commands may require MongoDB, FFmpeg, provider keys or other services.
The project uses legacy peer resolution for Jimp compatibility. The lockfile pins the npm libsignal distribution in place of the Git dependency.


## Games
Send .games to see examples. Use .rps paper, .coin heads or .dice 20 for instant results.
Start .guess, .quickmath or .scramble, then send the same command with your answer.
Use .endgame to quit. Rounds are per sender and chat, expire after five minutes, and reset on restart.
For group Tic-Tac-Toe, two people in the same group send .ttt and alternate numbers 1 to 9.
Only enable public mode after reviewing the legacy plugins. Private mode requires authorized senders for both players.

## Test coverage
Run npm test on Node 24. The registry suite loads every local plugin, checks unique names and aliases, and simulates routing with substitute callbacks. A routing pass alone does not prove the command works.
The tests cover real handlers with simulated messages for the arcade, group Tic-Tac-Toe, utilities, ping, menus, uptime, alive, truth, dare, question, binary conversion and text reversal.
Search and download tests exercise missing input. Chat uses a mocked API. Wallet and group settings are tested with MongoDB absent.
Live WhatsApp delivery, third-party providers, MongoDB writes, media conversion, group moderation, hosting controls and scheduled actions are unverified.

## Optional services
Set MONGODB_URI for persistent features. Keep credentials outside Git.
Chat requires OPENAI_API_KEY and OPENAI_MODEL. It sends the prompt to OpenAI and incurs API charges. In public mode other users can invoke it.
Rotate any credentials previously committed to the repository before deployment. Removing text from the current version cannot revoke a credential.
Remote execution commands shell, eval and exec are disabled and hidden from menus.
