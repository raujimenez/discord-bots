const { Client, GatewayIntentBits } = require('discord.js');
const Sentiment = require('sentiment');
require('dotenv').config();

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent],
});
const sentiment = new Sentiment();

client.on('error', console.error);

client.on('clientReady', async () => {
  console.log(`Logged in as ${client.user.tag}!`);
  try {
    const channel = await client.channels.fetch(process.env.CHANNEL_ID || '261287689066774528');
    const messages = await channel.messages.fetch({ limit: 100 });

    let sum = 0;
    let count = 0;
    for (const message of messages.values()) {
      sum += sentiment.analyze(message.content).score;
      count++;
    }
    const avg = count ? sum / count : 0;

    let output = "sentiment analysis score over the past " + count + " messages: " + avg;
    if (avg < -1) {
      output += "\noverall negative vibes in the past " + count + " messages.";
    } else if (avg > 1) {
      output += "\noverall positive vibes in the past " + count + " messages.";
    } else {
      output += "\noverall neutral vibes in the past " + count + " messages.";
    }
    await channel.send(output);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
});

client.login(process.env.YOUR_TOKEN);
