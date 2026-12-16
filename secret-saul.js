const fs = require('fs');
const path = require('path');
const { Client, GatewayIntentBits } = require('discord.js');
require('dotenv').config();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

// Participants are persisted so a restart does not lose sign-ups.
const PARTICIPANTS_FILE = process.env.PARTICIPANTS_FILE || path.join(__dirname, 'participants.json');

function loadParticipants() {
  try {
    const data = JSON.parse(fs.readFileSync(PARTICIPANTS_FILE, 'utf8'));
    return Array.isArray(data) ? data : [];
  } catch (err) {
    if (err.code !== 'ENOENT') console.error('could not read ' + PARTICIPANTS_FILE + ': ' + err.message);
    return [];
  }
}

function saveParticipants() {
  const tmp = PARTICIPANTS_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(participants, null, 2));
  fs.renameSync(tmp, PARTICIPANTS_FILE);
}

let participants = loadParticipants(); // [{ id, username }]

function shuffle(a) {
  var j, x, i;
  for (i = a.length - 1; i > 0; i--) {
    j = Math.floor(Math.random() * (i + 1));
    x = a[i];
    a[i] = a[j];
    a[j] = x;
  }
  return a;
}

// React with a custom emoji if the guild has it, otherwise a unicode fallback.
async function react(message, emojiName, fallback) {
  const custom = message.guild && message.guild.emojis.cache.find(emoji => emoji.name == emojiName);
  try {
    await message.react(custom || fallback);
  } catch (err) {
    console.error('could not react: ' + err.message);
  }
}

client.on('clientReady', () => {
  console.log(`Logged in as ${client.user.tag}!`);
});

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;
  if (/^!santa me in$/.test(message.content)) {
    if (participants.some(user => user.id == message.author.id)) {
      console.log('did not add ' + message.author.username)
      await react(message, 'REEE', '😡')
    }
    else {
      console.log('added user ' + message.author.username)
      participants.push({ id: message.author.id, username: message.author.username })
      saveParticipants()
      await react(message, 'Thumbsup', '👍')
    }
  }
  else if (/^!santa me out$/.test(message.content)) {
    if (participants.some(user => user.id == message.author.id)) {
      participants = participants.filter(participant => participant.id != message.author.id)
      saveParticipants()
      console.log('removed user ' + message.author.username)
      await react(message, 'sadup', '😢')
    }
    else {
      console.log('did not remove user ' + message.author.username)
      await react(message, 'REEE', '😡')
    }
  }
  else if (/^!santa list$/.test(message.content)) {
    const usernames = participants.map(participant => participant.username)
    message.channel.send('>>> Secret Santas 🎅: \n' + ((usernames.length == 0) ? 'no one :PepeHands:': usernames.join('\n')))
  }
  else if (/^!santa raffle$/.test(message.content)) {
    if (participants.length < 2) {
      message.channel.send('>>> need at least 2 participants for a raffle')
      return
    }
    let givers = shuffle(participants.slice(0))
    let receivers = shuffle(participants.slice(0))

    // check to make sure no one got themselves
    let match = true
    while (match) {
      givers = shuffle(participants.slice(0))
      receivers = shuffle(participants.slice(0))
      match = false
      for (let i = 0; i < participants.length; i++) {
        if (givers[i].id == receivers[i].id) {
          match = true
        }
      }
    }

    for (let i = 0; i < participants.length; i++) {
      const user = await client.users.fetch(givers[i].id)
      await user.send('you got ' + receivers[i].username)
    }
    participants = []
    saveParticipants()
  }
  else if (/^!santa reset$/.test(message.content)) { 
    message.channel.send('>>> list has been reset')
    participants = []
    saveParticipants()
  }
  else if (/^!santa help$/.test(message.content)) {
    const help_str = `>>> \`!santa me in\`\nput your name in the secret santa raffle\n\`!santa me out\`\nput your name out of the secret santa raffle\n\`!santa list\`\nlist everyone participating in the raffle\n\`!santa raffle\`\nstart the raffle with all the participants. Check DMs\n\`!santa reset\`\nreset secret santas\n\`!santa help\`\nshow help menu`

    message.channel.send(help_str);
  }
});

client.login(process.env.SECRET_SAUL_TOKEN);
