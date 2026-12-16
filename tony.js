const { Client, GatewayIntentBits } = require("discord.js");
const { Builder, By } = require("selenium-webdriver");
const { ServiceBuilder } = require("selenium-webdriver/chrome");
const fetch = require("node-fetch");
require("dotenv").config();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

client.on("clientReady", () => {
  console.log(`Logged in as ${client.user.tag}!`);
});

client.on("error", console.error);

client.on("messageCreate", async message => {
  if (message.author.bot) return;
  try {
  if (/^!tony.status$/.test(message.content)) {
    const response = await fetch("https://itsmetony.aternos.me/");
    const text = await response.text();
    await message.reply(text.includes("offline") ? "offline" : "online");
  } else if (/^!tony.ip$/.test(message.content)) {
    message.reply("`itsmetony.aternos.me`");
  } else if (/^!tony.start$/.test(message.content)) {
    console.log('start')
    const driver = await new Builder()
      .forBrowser("chrome")
      .setChromeService(new ServiceBuilder("/usr/bin/chromedriver"))
      .build();
    try {
      await driver.get("https://aternos.org/go/");
      // login
      await driver.findElement(By.id("user")).sendKeys("itsmetony");
      await driver.findElement(By.id("password")).sendKeys(process.env.aternoskey);
      await driver.findElement(By.id("login")).click();
      console.log("logged in");

      const start = await driver.findElement(By.id("start"));
      if (await start.isDisplayed()) {
        await start.click();
        console.log("click");
      }
    } finally {
      await driver.quit();
    }

    await message.reply("starting");
  } else if (/^!tony.help$/.test(message.content)) {
    let help = "!tony.status - test if server is up\n";
    help += "!tony.ip - show ip address for server\n";
    help += "!tony.start - start server\n";
    help += "!tony.stop - stop server";
    message.reply(help);
  } else if (/^!tony.*$/.test(message.content)) {
    message.reply("type !tony.help to see list of commands.");
  }
  } catch (err) {
    console.error(err);
    message.reply("something went wrong").catch(console.error);
  }
});

client.login(process.env.TONY_TOKEN);
