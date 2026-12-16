const { Client, GatewayIntentBits } = require('discord.js');
require('dotenv').config();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

const johnID = process.env.JOHN_ID;

client.on('error', console.error);

client.on('clientReady', () => {
  console.log(`Logged in as ${client.user.tag}!`);
});

client.on('messageCreate', async (message) => {
  if (message.author.id == johnID) {
    const messageContent = '** ' + message.content.toUpperCase() + ' **';
    try {
      await message.channel.send(messageContent);
      setTimeout(() => message.delete().catch(console.error), 500);
    } catch (err) {
      console.error(err);
    }
  }
});

client.login(process.env.JOHN_SHOUT_TOKEN);
