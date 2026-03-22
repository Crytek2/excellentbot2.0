const {
  ChannelType,
  PermissionsBitField,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require("discord.js")

const fs = require("fs")
const path = require("path")
const transcript = require("discord-html-transcripts")
const logTicket = require("./ticketLogs")

const ticketFile = path.join(__dirname,"tickets.json")

let client

const inactivityTimers = {}
const AUTO_CLOSE_TIME = 15 * 60 * 1000
const WARNING_TIME = 10 * 60 * 1000

const userTickets = {}
const MAX_TICKETS_PER_USER = 2

/* ===================== */
/* LOAD / SAVE */
/* ===================== */

function loadTickets(){
  if(!fs.existsSync(ticketFile)) return {}
  try{
    return JSON.parse(fs.readFileSync(ticketFile))
  }catch{
    return {}
  }
}

function saveTickets(data){
  fs.writeFileSync(ticketFile,JSON.stringify(data,null,2))
}

/* ===================== */
/* COUNTER */
/* ===================== */

function getNextTicketNumber(guildId){
  const data = loadTickets()

  if(!data[guildId]) return "001"

  if(!data[guildId].counter){
    data[guildId].counter = 1
  }

  const number = data[guildId].counter++
  saveTickets(data)

  return String(number).padStart(3,"0")
}

/* ===================== */
/* INIT */
/* ===================== */

function init(botClient){
  client = botClient
}

/* ===================== */
/* OPEN TICKET */
/* ===================== */

async function openTicket(interaction, selectedType = null){

  const data = loadTickets()
  const guildId = interaction.guild.id
  const userId = interaction.user.id

  if(!data[guildId]){
    return interaction.reply({
      content:"❌ Ticket system not configured.",
      ephemeral:true
    })
  }

  const panels = data[guildId].panels
  if(!panels?.length){
    return interaction.reply({
      content:"❌ No ticket panels found.",
      ephemeral:true
    })
  }

  /* 🔥 TYPE BASED PANEL */
  let panel = panels[0]

/* 🔥 TYPE KIVÁLASZTÁS (B SYSTEM) */
let selected = null

if(selectedType){
  for(const p of panels){
    const found = p.types?.find(t => t.value === selectedType)
    if(found){
      panel = p
      selected = found
      break
    }
  }
}

/* 🔥 ROLE A TYPE-BÓL */
const supportRole = selected?.role

if(!supportRole){
  return interaction.reply({
    content:"❌ No support role set for this ticket type.",
    ephemeral:true
  })
}


  /* LIMIT */
  if(!userTickets[guildId]) userTickets[guildId] = {}
  if(!userTickets[guildId][userId]) userTickets[guildId][userId] = 0

  if(userTickets[guildId][userId] >= MAX_TICKETS_PER_USER){
    return interaction.reply({
      content:`⛔ Ticket limit reached (${MAX_TICKETS_PER_USER})`,
      ephemeral:true
    })
  }

  /* EXISTING */
  const existing = interaction.guild.channels.cache.find(c => {
    if(!c.name.startsWith("ticket-")) return false
    const overwrite = c.permissionOverwrites.cache.get(userId)
    return overwrite && overwrite.allow.has(PermissionsBitField.Flags.ViewChannel)
  })

  if(existing){
    return interaction.reply({
      content:"⛔ You already have a ticket.",
      ephemeral:true
    })
  }

  const ticketNumber = getNextTicketNumber(guildId)

  /* 🔥 CATEGORY SUPPORT */
  const categoryId = panel.category || null

  const channel = await interaction.guild.channels.create({
    name:`ticket-${ticketNumber}`,
    type:ChannelType.GuildText,
    parent: categoryId || undefined,
    permissionOverwrites:[
      {
        id:interaction.guild.id,
        deny:[PermissionsBitField.Flags.ViewChannel]
      },
      {
        id:userId,
        allow:[
          PermissionsBitField.Flags.ViewChannel,
          PermissionsBitField.Flags.SendMessages
        ]
      },
      {
        id:supportRole,
        allow:[
          PermissionsBitField.Flags.ViewChannel,
          PermissionsBitField.Flags.SendMessages
        ]
      }
    ]
  })

  userTickets[guildId][userId]++

  /* 🔥 SAVE ACTIVE TICKET */
  if(!data[guildId].active) data[guildId].active = []

  data[guildId].active.push({
    channelId: channel.id,
    userId,
    type: selected?.value || "unknown",
    status: "open",
    claimedBy: null,
    created: Date.now()
  })

  saveTickets(data)

  await logTicket(client,guildId,{
    title:"🎫 Ticket Opened",
    description:`User: ${interaction.user}\nChannel: ${channel.name}`
  })

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("ticket_close")
      .setLabel("🔒 Close")
      .setStyle(ButtonStyle.Danger),

    new ButtonBuilder()
      .setCustomId("ticket_claim")
      .setLabel("📌 Claim")
      .setStyle(ButtonStyle.Secondary)
  )

  const embed = new EmbedBuilder()
    .setColor("Green")
    .setTitle(`🎫 ${selected?.name || "Ticket"}`)
    .setDescription(panel.description || "Support will help soon.")
    .addFields(
      { name:"Status", value:"🟢 Open", inline:true },
      { name:"Type", value: selected?.name, inline:true }
    )

  await channel.send({
    content:`<@${userId}> <@&${panel.role}>`,
    embeds:[embed],
    components:[row]
  })

  await interaction.reply({
    content:`✅ Ticket created: ${channel}`,
    ephemeral:true
  })

  startInactivityTimer(channel, interaction)
}

/* ===================== */
/* CLAIM */
/* ===================== */

async function claimTicket(interaction){

  const data = loadTickets()
  const guildId = interaction.guild.id

  const ticket = data[guildId]?.active?.find(t => t.channelId === interaction.channel.id)
  if(!ticket) return

  ticket.status = "claimed"
  ticket.claimedBy = interaction.user.id
  saveTickets(data)

  const embed = new EmbedBuilder()
    .setColor("Blue")
    .setTitle("📌 Ticket Claimed")
    .setDescription(`👮 Claimed by ${interaction.user}`)

  await interaction.reply({ embeds:[embed] })
}

/* ===================== */
/* CLOSE */
/* ===================== */

async function closeTicket(interaction){

  const data = loadTickets()
  const guildId = interaction.guild.id

  const ticket = data[guildId]?.active?.find(t => t.channelId === interaction.channel.id)

  if(ticket){

  /* törlés az active listából */
  data[guildId].active = data[guildId].active.filter(
    t => t.channelId !== interaction.channel.id
  )

  saveTickets(data)
}


  await interaction.reply("📄 Generating transcript...")

  try{
    const attachment = await transcript.createTranscript(interaction.channel,{
      returnType:"attachment"
    })

    await interaction.channel.send({
      content:"📄 Transcript",
      files:[attachment]
    })

  }catch(err){
    console.error(err)
  }

  setTimeout(()=>interaction.channel.delete().catch(()=>{}),3000)
}

/* ===================== */
/* AUTO CLOSE */
/* ===================== */

function startInactivityTimer(channel, interaction){

  const id = channel.id

  if(inactivityTimers[id]){
    clearTimeout(inactivityTimers[id])
  }

  setTimeout(()=>{
    channel.send("⚠️ Inactive ticket warning").catch(()=>{})
  }, WARNING_TIME)

  inactivityTimers[id] = setTimeout(()=>{
    channel.send("🔒 Auto closed").catch(()=>{})
    channel.delete().catch(()=>{})
  }, AUTO_CLOSE_TIME)
}

/* ===================== */

function resetInactivity(channel, interaction) {
  // Megállítjuk a régit és indítunk egy újat
  if (inactivityTimers[channel.id]) {
    clearTimeout(inactivityTimers[channel.id]);
  }
  startInactivityTimer(channel, interaction);
}

module.exports = {
  init,
  openTicket,
  closeTicket,
  claimTicket,
  resetInactivity: resetInactivity
}

