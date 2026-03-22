const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js")

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ticket-add")
    .setDescription("Add user to ticket")
    .addUserOption(opt =>
      opt.setName("user")
        .setDescription("User to add")
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  async execute(interaction) {

    const user = interaction.options.getUser("user")

    if (!interaction.channel.name.startsWith("ticket-")) {
      return interaction.reply({ content: "❌ Not a ticket channel", ephemeral: true })
    }

    await interaction.channel.permissionOverwrites.edit(user.id, {
      ViewChannel: true,
      SendMessages: true
    })

    await interaction.reply({
      content: `✅ ${user} added to ticket`
    })

  }
}
