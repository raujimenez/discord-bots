const { Client, GatewayIntentBits } = require('discord.js');
require('dotenv').config();

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

const status = ['online', 'idle', 'dnd'];

client.on('clientReady', async () => {
  console.log(`Logged in as ${client.user.tag}!`);
  const channel = await client.channels.fetch(process.env.CHANNEL_ID || '261287689066774528');
  client.user.setActivity("with my homies feelings");
  setInterval(() => {
    client.user.setStatus(status[Math.floor(Math.random() * status.length)]);
    channel.sendTyping().catch(console.error);
  }, 2000 + Math.floor(Math.random() * 2000));
});

client.login(process.env.YOUR_TOKEN);
