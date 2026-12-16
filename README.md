# discord-bots

Small Discord bots built on discord.js v14 (Node.js 22+ (selenium-webdriver 4.51 and mongodb 7 need it)). Copy `template.env` to `.env`, fill in the variables for the bot you want, then run it with the matching npm script.

In the Developer Portal, enable the **Message Content** privileged intent for every bot that reads message text (all except `type-troll` and `presence-switcher`).

| Bot | Run | What it does | Env vars |
| --- | --- | --- | --- |
| secret-saul | `npm run secret-saul` | Secret Santa: `!santa me in/out/list/raffle/reset/help`. Also `!santa resend` (retry only failed DMs, same pairings) and `!santa out <user id>`. Raffle results are DMed using a single shuffle with circular pairing; pairings and sign-ups are saved to JSON files and survive restarts. | `SECRET_SAUL_TOKEN`, optional `PARTICIPANTS_FILE` (default `participants.json`), optional `ASSIGNMENTS_FILE` (default `assignments.json`) |
| tony | `npm run tony` | Controls an Aternos Minecraft server: `!tony.status`, `.ip`, `.start`, `.help`. `.start` drives Chrome via selenium-webdriver (needs `/usr/bin/chromedriver`). | `TONY_TOKEN`, `aternoskey` |
| john_shout | `npm run john-shout` | Re-posts every message from one user in capitals and deletes the original. | `JOHN_SHOUT_TOKEN`, `JOHN_ID` |
| type-troll | `npm run type-troll` | Shows the bot as "typing" in a channel indefinitely. | `YOUR_TOKEN`, optional `CHANNEL_ID` |
| presence-switcher | `npm run presence-switcher` | Randomly flips the bot's status (online/idle/dnd) and typing indicator. | `YOUR_TOKEN`, optional `CHANNEL_ID` |
| getAllMessages | `npm run get-all-messages` | `!getlogs` copies a channel's history into MongoDB (`discordLogger.messages`, upserted by message id). | `LOGTOKEN`, `MONGO_URL`, `ADMIN_USER_ID` |
| example | `npm run example` | Sentiment analysis of the last 100 messages in a channel, posted back to it. | `YOUR_TOKEN`, optional `CHANNEL_ID` |

`npm run test-env` prints whether `MY_TOKEN` is set. Never commit `.env`.
