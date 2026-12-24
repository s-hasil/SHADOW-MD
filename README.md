<p align="center">
<a href="https://github.com/JoyBoySer"><img title="Author" src="https://img.shields.io/badge/CREATOR-ᴊᴏʏ ʙᴏʏ ꜱᴇʀ-black.svg?style=for-the-badge&logo=github"></a>
<p align="center">  
  <a href="https://bit.ly/m/SHADOW-MD"> 
    <img alt="X-2.0" height="300" src="https://i.imgur.com/EBmqEoB.jpeg">
  </a>

<a href="https://git.io/typing-svg"><img src="https://readme-typing-svg.demolab.com?font=Impact&size=50&pause=1000&color=db0000&center=true&width=910&height=100&lines=THIS IS+SHADOW-MD ;MULTI+DEVICE+WHATSAPP+BOT;CREATED+BY+JOY BOY SER;IF+YOU+LIKE+MY+BOT+STAR+THE+REPO+⭐"  /></a>
  



<div align="center">
  
## Shadow MD 2.0 · JoyBoySer

**Upgrading an existing server?** Stop it and take a private backup first. Use the [update ZIP](https://github.com/s-hasil/SHADOW-MD/raw/refs/heads/main/downloads/ShadowMD-KataBump-Update.zip). It excludes config.env, data/ and lib/auth_info_baileys/. Replace matching code files only. Keep the server root and saved login intact. Start again and send .menu to yourself.

Choose .setmenu nova for artwork, .setmenu classic for vertical lists or .setmenu compact for text only. Try .menu 2, .find sticker, .games, .todo Buy groceries or .neon JoyBoySer. Reply to ordinary photos with .mono or .sticker. Send .photo on a sticker to receive a JPEG. View Once messages stay private.

## New installation

**[Download the ready-to-upload KataBump ZIP](https://github.com/s-hasil/SHADOW-MD/raw/refs/heads/main/downloads/ShadowMD-KataBump.zip)**

Use this package for the phone-code setup. It includes a blank `config.env` and places `index.js` at the top level. The green GitHub Code button downloads a different source archive.

### 1. Create a free server

Open the [KataBump dashboard](https://dashboard.katabump.com/), create a **Node.js** server named Shadow MD and choose **Free**. Open the [control panel](https://control.katabump.com/) and select your server.

### 2. Upload the ZIP

Stop the server. In **Files**, upload the ZIP, open its ⋯ menu and choose **Unarchive**. Check that `index.js`, `package.json`, `.npmrc` and `config.env` are at the server root. Back up existing settings and data before replacing an installation.

### 3. Set your phone number

Open **Files → config.env**. Replace the example with your own country code and number, using digits only. For India, use 91 followed by ten digits. Save the file.

```env
PAIRING_NUMBER=91XXXXXXXXXX
WORKTYPE=private
```

### 4. Configure Startup

| Field | Value |
| --- | --- |
| Node.js version | 24 recommended, minimum 22.13 |
| JS FILE | `index.js` |
| Additional packages | Leave blank |

Open **Console → Start**. Wait for npm to install dependencies and the private linking code to appear.

### 5. Link WhatsApp

1. On your phone open WhatsApp → Settings (iPhone) or ⋮ (Android) → **Linked Devices → Link a Device → Link with phone number instead**.
2. Enter the eight-character code from your own server console. If it expires, restart the server for a fresh one. Never share the code, console screenshots or session files.
3. Wait for **Connected to WhatsApp**. A temporary 515 disconnect followed by a successful connection requires no action.
4. Open **Message yourself** in WhatsApp and send `.ping`, then `.menu` or `.games`. Keep the server running. You can close the browser.

### Keep the bot online

- [Renew the free server](https://docs.katabump.com/hosting/renew-your-server/) every four days. Missing renewal risks losing the server and files.
- Preserve `lib/auth_info_baileys/` for login and `data/` for SQLite. No MongoDB URL is required. Keep backups private.
- Private mode limits commands to your account and configured owners. Review plugins before allowing public access.
- Optional services use your own `OMDB_KEY`, `WEATHER_KEY`, `TENOR_KEY`, `TELEGRAPH_TOKEN`, `ACR_ACCESS_KEY` `ACR_ACCESS_SECRET` and `PASTEBIN_KEY` in `config.env`.

### Troubleshooting

If startup fails, check the Node.js version and root files against [KataBump's Node.js guide](https://docs.katabump.com/guides/nodejs/). If the bot connects but a command fails, report the command, expected reply and redacted error name in [Issues](https://github.com/s-hasil/SHADOW-MD/issues). Some handlers have reported ReferenceError or AxiosError. Registration alone does not confirm that a command works.



## [Run online on Railway Free or an existing VPS](CLOUD.md)

# Link your phone

Install Node.js 24 LTS and extract the project. On Windows double-click **Start-Shadow.cmd**. On Linux or macOS run `npm ci --ignore-scripts` and `npm start`.

Enter your WhatsApp number with country code. Open **Linked Devices → Link a Device → Link with phone number instead** on your phone and enter the eight-character code shown in your terminal. Keep the code private.

Send `.ping` to yourself, then try `.games`. Private mode is the default. SQLite saves records locally. No external database URL or QR scanner is required.

[Full setup and troubleshooting](SHADOW-SETUP.md) · [VPS instructions](deploy-on-vps.md)

# OWNER
<a href='https://www.instagram.com/joy_boy_ser_' target="_blank"><img alt='Instagram' src='https://img.shields.io/badge/CONTACT-h?color=black&style=for-the-badge&logo=instagram' width="96.35" height="28"/></a></p>
<a href='https://wa.me/+918714504817' target="_blank"><img alt='Whatsapp' src='https://img.shields.io/badge/CONTACT-h?color=black&style=for-the-badge&logo=whatsapp' width="96.35" height="28"/></a></p>
<a href='https://chat.whatsapp.com/KXje6Iq1XHY5JVdOnm0jKG' target="_blank"><img alt='Whatsapp' src='https://img.shields.io/badge/OFFICIAL-GC-h?color=black&style=for-the-badge&logo=whatsapp' width="96.35" height="28"/></a></p>
<a href='https://www.youtube.com/@JoyBoySer' target="_blank"><img alt='Youtube' src='https://img.shields.io/badge/SUBSCRIBE-h?color=black&style=for-the-badge&logo=youtube' width="96.35" height="28"/></a></p>
</p>


# Note

I can't guarantee or can be held responsible if you get blocked or banned by using this software. WhatsApp does not allow bots using unofficial methods on their platform, so this shouldn't be considered totally safe. <br>

# LICENSE


The SHADOW-MD is made available under the [GPL-3 license](https://github.com/JoyBoySer/SHADOW-MD/blob/main/LICENCE).
<div> </center></center>


