const { EmbedBuilder } = require("discord.js")
const fs = require("fs")
const path = require("path")

const ticketFile = path.join(__dirname,"tickets.json")

function loadTickets(){
  if(!fs.existsSync(ticketFile)) return {}
  return JSON.parse(fs.readFileSync(ticketFile))
}

module.exports = async (client, guildId, data) => {

  const tickets = loadTickets()

  const guild = tickets[guildId]
  if(!guild || !guild.logChannel) return

  const channel = await client.channels.fetch(guild.logChannel).catch(()=>null)
  if(!channel) return

  const embed = new EmbedBuilder()
    .setColor("DarkButNotBlack")
    .setTitle(data.title)
    .setDescription(data.description)
    .setTimestamp()

  channel.send({ embeds:[embed] })

}


