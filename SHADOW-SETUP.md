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

