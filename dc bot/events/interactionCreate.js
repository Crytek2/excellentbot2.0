const ticketManager = require("../../shared/ticketManager");

module.exports = { 
  name: 'interactionCreate',

  async execute(interaction, client) {

    

    /* ===================== */
    /* SLASH COMMANDS */
    /* ===================== */

    if (interaction.isChatInputCommand()) {

      const command = client.commands.get(interaction.commandName);

      if (!command) {
        return interaction.reply({
          content: '⛔ Ez a parancs nem található.',
          ephemeral: true
        });
      }

      try {
        await command.execute(interaction);
        console.log(`✅ Slash parancs lefutott: /${interaction.commandName}`);
      } catch (error) {
        console.error(`❌ Hiba a parancs futtatásakor: /${interaction.commandName}`, error);

        if (!interaction.replied) {
          await interaction.reply({
            content: 'Hiba történt!',
            ephemeral: true
          });
        }
      }

      return;
    }

    /* ===================== */
    /* 🔥 DROPDOWN (SELECT MENU) */
    /* ===================== */

    if (interaction.isStringSelectMenu()) {

  if (interaction.customId === "ticket_select") {

    const member = interaction.member

    // 🔥 OWNER CHECK
    if (interaction.guild.ownerId !== interaction.user.id) {

      // 🔥 ROLE CHECK (cseréld ki saját dev role ID-re)
      const devRoleId = "1295763427121434636"

      if (!member.roles.cache.has(devRoleId)) {
        return interaction.reply({
          content: "⛔ Nincs jogosultságod ticket típust választani!",
          ephemeral: true
        })
      }
    }

    const type = interaction.values[0]
    return ticketManager.openTicket(interaction, type)
  }




    }

    /* ===================== */
    /* BUTTON INTERACTIONS */
    /* ===================== */

    if (interaction.isButton()) {

      if (interaction.customId === "ticket_create") {
        return ticketManager.openTicket(interaction)
      }

      if (interaction.customId === "ticket_close") {
        return ticketManager.closeTicket(interaction)
      }

      if (interaction.customId === "ticket_claim") {
        return ticketManager.claimTicket(interaction)
      }

      if (interaction.customId === "ticket_add") {
        return interaction.reply({
          content:"Use /ticket-add command",
          ephemeral:true
        })
      }

      if (interaction.customId === "ticket_remove") {
        return interaction.reply({
          content:"Use /ticket-remove command",
          ephemeral:true
        })
      }

      if (interaction.customId === "ticket_rename") {

        return interaction.showModal({
          customId: "ticket_rename_modal",
          title: "Rename Ticket",
          components: [{
            type:1,
            components:[{
              type:4,
              custom_id:"name",
              label:"New name",
              style:1,
              required:true
            }]
          }]
        })

      }

    }

    /* ===================== */
    /* MODAL SUBMIT */
    /* ===================== */

    if (interaction.isModalSubmit()) {

      if (interaction.customId === "ticket_rename_modal") {

        const name = interaction.fields.getTextInputValue("name")

        await interaction.channel.setName(`ticket-${name}`)

        return interaction.reply({
          content:`✏️ Renamed to ticket-${name}`
        })

      }

    }

  },

};


