# Run Shadow MD on a PC or VPS

Install Node.js 24 LTS. Use a private terminal and a persistent directory on a trusted machine.
Run these commands in the extracted project folder.

    npm ci --ignore-scripts
    npm start

Enter the WhatsApp number including its country code. On the phone, open Linked Devices, choose Link a Device, then Link with phone number instead. Enter the eight-character code from the terminal. Keep the terminal running. A VPS can use a process manager after the first successful link.

Run one bot process per session. Keep data/ and lib/auth_info_baileys/ private and persistent. The first holds local SQLite records. The second contains the WhatsApp login. Preserve both when updating the code.

A non-interactive host needs PAIRING_NUMBER in config.env for the first run. Use a private console because the linking code is sensitive. See [setup](SHADOW-SETUP.md).
