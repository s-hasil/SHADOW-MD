# Always-on Shadow MD

Run one background worker. No public domain, web port, browser, cron or uptime pinger is needed. The bot connects outbound to WhatsApp. Keep the repo and hosting account private.

## Railway

1. Select the GitHub branch that contains this file. In the Railway project create a service from the repository, using the root Dockerfile.
2. Attach one persistent volume at /data before starting. The launcher checks for the Railway volume variable. Never share this volume with another bot instance.
3. Use a Free workspace only. Keep Serverless enabled and use one replica with on-failure restarts. Do not upgrade or add a payment method. WhatsApp’s active socket may keep the worker awake, but sustained uptime depends on remaining usage. Check the Railway usage dashboard. When trial credits expire, select Free and redeploy if required.
4. Set the private service variables below. Deploy. When the logs say to enter the private code, open WhatsApp → Linked Devices → Link a Device → Link with phone number instead. Enter your code there. Do not send codes through chat or commit config.env.
5. Wait for Connected to WhatsApp and the plugin count. Send .ping and .games in Message yourself. Remove both pairing variables after first login and redeploy with the same volume. Repeat .ping to confirm session persistence.

## Private variables

- PAIRING_NUMBER is the account number including country code, digits only.
- PAIRING_CODE is a new random eight-character secret you generate in your password manager from ABCDEFGHJKMNPQRSTVWXYZ23456789. It is only for this link attempt. No SMS code is needed. If expired, generate a new value and restart.
- WORKTYPE defaults to private. Review commands before changing to public.

## Existing VPS

On a Linux server with Docker Compose, clone the branch into a private directory. Save the pairing variables above as KEY=value lines in config.env with permissions 600. Run docker compose up -d --build and docker compose logs -f shadow. Finish linking as above. Clear the pairing variables from config.env and run docker compose up -d again. Enable Docker at boot. Never run docker compose down -v unless you intend to erase the volume.

## Reliability

The volume holds shadow.sqlite and auth_info_baileys. Protect both as private data. Stop the worker before taking a filesystem backup. A disconnected device requires relinking. If necessary, rename only the auth_info_baileys directory while stopped. Keep shadow.sqlite. In-memory puzzle rounds reset on restart. Host maintenance, redeployments, external services and WhatsApp can still cause delays or downtime.
