const { Client, GatewayIntentBits } = require('discord.js');
require('dotenv').config();

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.on('error', console.error);

client.on('clientReady', async () => {
  console.log(`Logged in as ${client.user.tag}!`);
  try {
  const channel = await client.channels.fetch(process.env.CHANNEL_ID || '261287689066774528');
  // v14 typing lasts ~10s per call, so refresh it
  const type = () => channel.sendTyping().catch(console.error);
  type();
  setInterval(type, 9000);
  } catch (err) {
    console.error(err);
  }
});

client.login(process.env.YOUR_TOKEN);
