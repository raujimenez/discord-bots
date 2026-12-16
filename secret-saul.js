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

// Pairings of an in-progress raffle, so a retry never reshuffles.
const ASSIGNMENTS_FILE = process.env.ASSIGNMENTS_FILE || path.join(__dirname, 'assignments.json');

function loadAssignments() {
  try {
    const data = JSON.parse(fs.readFileSync(ASSIGNMENTS_FILE, 'utf8'));
    return Array.isArray(data) ? data : [];
  } catch (err) {
    if (err.code !== 'ENOENT') console.error('could not read ' + ASSIGNMENTS_FILE + ': ' + err.message);
    return [];
  }
}

function saveAssignments() {
  const tmp = ASSIGNMENTS_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(assignments, null, 2));
  fs.renameSync(tmp, ASSIGNMENTS_FILE);
}

let assignments = loadAssignments(); // [{ giverId, giverUsername, receiverUsername, sent }]

function reply(message, text) {
  return message.channel.send(text).catch(console.error);
}

// Clears participants and pairings once every DM has been delivered.
async function finishIfDone(message) {
  if (assignments.every(a => a.sent)) {
    participants = []
    assignments = []
    saveParticipants()
    saveAssignments()
    await reply(message, '>>> all DMs sent, raffle complete')
    return true
  }
  return false
}

// DM every giver that has not yet received their pairing, using the saved receiver.
async function sendPending(message) {
  const failed = []
  for (const a of assignments) {
    if (a.sent) continue
    try {
      const user = await client.users.fetch(a.giverId)
      await user.send('you got ' + a.receiverUsername)
      a.sent = true
      saveAssignments()
    } catch (err) {
      console.error('could not DM ' + a.giverUsername + ': ' + err.message)
      failed.push(a.giverUsername + ' (id ' + a.giverId + ')')
    }
  }
  if (failed.length > 0) {
    await reply(message, '>>> could not DM: ' + failed.join(', ') + '. Pairings are saved. Fix DM settings and run `!santa resend`, or remove someone who left with `!santa out <id>` (or `!santa reset`).')
  } else {
    await finishIfDone(message)
  }
}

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

client.on('error', console.error);

client.on('clientReady', () => {
  console.log(`Logged in as ${client.user.tag}!`);
});

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;
  try {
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
    message.channel.send('>>> Secret Santas 🎅: \n' + ((usernames.length == 0) ? 'no one :PepeHands:': usernames.join('\n'))).catch(console.error)
  }
  else if (/^!santa raffle$/.test(message.content)) {
    if (assignments.length > 0) {
      await reply(message, '>>> a raffle is already in progress. Use `!santa resend` to retry failed DMs, or `!santa reset` to start over.')
      return
    }
    if (participants.length < 2) {
      await reply(message, '>>> need at least 2 participants for a raffle')
      return
    }
    // single shuffle, then pair circularly: giver[i] gives to giver[(i+1) % n]. Nobody draws themselves.
    const order = shuffle(participants.slice(0))
    assignments = order.map((giver, i) => ({
      giverId: giver.id,
      giverUsername: giver.username,
      receiverUsername: order[(i + 1) % order.length].username,
      sent: false,
    }))
    saveAssignments() // saved before sending so a crash or failure never reshuffles
    await sendPending(message)
  }
  else if (/^!santa resend$/.test(message.content)) {
    if (assignments.length === 0) {
      await reply(message, '>>> no raffle in progress')
      return
    }
    await sendPending(message)
  }
  else if (/^!santa out (\d+)$/.test(message.content)) {
    const id = message.content.match(/^!santa out (\d+)$/)[1]
    const before = participants.length + assignments.length
    participants = participants.filter(p => p.id != id)
    assignments = assignments.filter(a => a.giverId != id)
    saveParticipants()
    saveAssignments()
    await reply(message, before === participants.length + assignments.length ? '>>> no participant with that id' : '>>> removed <@' + id + '>')
    if (assignments.length > 0) await finishIfDone(message)
  }
  else if (/^!santa reset$/.test(message.content)) { 
    participants = []
    assignments = []
    saveParticipants()
    saveAssignments()
    await reply(message, '>>> list has been reset')
  }
  else if (/^!santa help$/.test(message.content)) {
    const help_str = `>>> \`!santa me in\`\nput your name in the secret santa raffle\n\`!santa me out\`\nput your name out of the secret santa raffle\n\`!santa list\`\nlist everyone participating in the raffle\n\`!santa raffle\`\nstart the raffle with all the participants. Check DMs\n\`!santa resend\`\nretry only the DMs that failed (same pairings)\n\`!santa out <user id>\`\nremove someone (e.g. who left the server)\n\`!santa reset\`\nreset secret santas\n\`!santa help\`\nshow help menu`

    message.channel.send(help_str).catch(console.error);
  }
  } catch (err) {
    console.error(err);
  }
});

client.login(process.env.SECRET_SAUL_TOKEN);
