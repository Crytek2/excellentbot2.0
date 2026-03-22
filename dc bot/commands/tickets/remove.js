const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js")

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ticket-remove")
    .setDescription("Remove user from ticket")
    .addUserOption(opt =>
      opt.setName("user")
        .setDescription("User to remove")
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  async execute(interaction) {

    const user = interaction.options.getUser("user")

    if (!interaction.channel.name.startsWith("ticket-")) {
      return interaction.reply({ content: "❌ Not a ticket channel", ephemeral: true })
    }

    await interaction.channel.permissionOverwrites.delete(user.id)

    await interaction.reply({
      content: `❌ ${user} removed from ticket`
    })

  }
}
