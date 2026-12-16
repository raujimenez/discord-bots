const { Client, GatewayIntentBits } = require('discord.js');
const { MongoClient } = require('mongodb');
require('dotenv').config();

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent],
});
const mongoClient = new MongoClient(process.env.MONGO_URL || 'mongodb://localhost:27017');

client.on('clientReady', () => {
  console.log(`logged in as ${client.user.tag}`)
});

async function getAllMessages(message) {
  const collection = mongoClient.db('discordLogger').collection('messages');
  await collection.createIndex({ messageId: 1 }, { unique: true });

  let before = message.id;
  let total = 0;
  while (true) {
    const messages = await message.channel.messages.fetch({ limit: 100, before });
    if (messages.size === 0) break;

    const ops = [...messages.values()].map(m => ({
      updateOne: {
        filter: { messageId: m.id },
        update: { $set: {
          messageId: m.id,
          author: m.author.username,
          content: m.content,
          timestamp: m.createdAt,
        } },
        upsert: true,
      },
    }));
    await collection.bulkWrite(ops, { ordered: false });
    total += messages.size;
    before = messages.last().id; // oldest message of this batch
  }
  return total;
}

client.on('error', console.error);

const ADMIN_USER_ID = process.env.ADMIN_USER_ID;

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;
  if (message.content == '!getlogs') {
    if (!ADMIN_USER_ID || message.author.id !== ADMIN_USER_ID) return;
    try {
      await mongoClient.connect();
      const total = await getAllMessages(message);
      await message.channel.send(`I logged ${total} messages 🕵️‍♀️`);
    } catch (err) {
      console.error(err);
      await message.channel.send('logging failed, check the bot console').catch(console.error);
    }
  }
})

client.login(process.env.LOGTOKEN)
