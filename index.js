#!/usr/bin/env node

const { Command } = require("commander");
const inquirer = require("inquirer");
const Database = require("./database");
const Utils = require("./utils");
const BrowserAutomation = require("./browser");
const FastBrowserAutomation = require("./fast-login");

class AuthMate {
  constructor() {
    this.db = new Database();
    this.browser = new BrowserAutomation();
    this.program = new Command();
  }

  async init() {
    try {
      await this.db.init();
      this.setupCommands();
    } catch (error) {
      Utils.showError(`Failed to initialize database: ${error.message}`);
      process.exit(1);
    }
  }

  setupCommands() {
    this.program
      .name("authmate")
      .description("🔐 Beautiful CLI tool for automatic login management")
      .version("1.0.0");

    this.program
      .command("start")
      .description("Start the interactive AuthMate CLI")
      .action(() => this.startInteractiveMode());

    this.program
      .command("add")
      .description("Add a new credential")
      .action(() => this.addCredential());

    this.program
      .command("list")
      .description("List all credentials")
      .action(() => this.listCredentials());

    this.program
      .command("login <name>")
      .description("Login to a platform by name")
      .action((name) => this.loginToPlatform(name));

    this.program
      .command("backup [file]")
      .description("Backup credentials to a file")
      .action((file) => this.backupCredentials(file));

    this.program
      .command("restore <file>")
      .description("Restore credentials from a backup file")
      .action((file) => this.restoreCredentials(file));

    // If no command is provided, start interactive mode
    if (process.argv.length <= 2) {
      this.startInteractiveMode();
    } else {
      this.program.parse();
    }
  }

  async startInteractiveMode() {
    Utils.showBanner();

    while (true) {
      try {
        const { action } = await inquirer.prompt([
          {
            type: "list",
            name: "action",
            message: "🚀 What would you like to do?",
            choices: [
              { name: "🔐 Add New Credential", value: "add" },
              { name: "🚀 Login to Platform", value: "login" },
              { name: "⚡ Fast Login (Ultra Speed)", value: "fastlogin" },
              { name: "📋 List All Credentials", value: "list" },
              { name: "✏️  Edit Credential", value: "edit" },
              { name: "🗑️  Delete Credential", value: "delete" },
              { name: "💾 Backup Credentials", value: "backup" },
              { name: "📥 Restore Credentials", value: "restore" },
              { name: "❌ Exit", value: "exit" },
            ],
            pageSize: 10,
          },
        ]);

        switch (action) {
          case "add":
            await this.addCredential();
            break;
          case "login":
            await this.selectAndLogin();
            break;
          case "fastlogin":
            await this.selectAndFastLogin();
            break;
          case "list":
            await this.listCredentials();
            break;
          case "edit":
            await this.editCredential();
            break;
          case "delete":
            await this.deleteCredential();
            break;
          case "backup":
            await this.backupCredentials();
            break;
          case "restore":
            await this.restoreCredentials();
            break;
          case "exit":
            Utils.showInfo("Thanks for using AuthMate! 👋");
            process.exit(0);
            break;
        }

        // Wait a bit before showing menu again
        await Utils.delay(1500);
      } catch (error) {
        if (error.isTtyError) {
          Utils.showError("Interactive mode not supported in this environment");
          process.exit(1);
        } else {
          Utils.showError(`An error occurred: ${error.message}`);
        }
      }
    }
  }

  async addCredential() {
    console.log("\n" + "=".repeat(50));
    console.log("🔐 Add New Credential");
    console.log("=".repeat(50));

    try {
      // First ask if user wants to continue or cancel
      const { action } = await inquirer.prompt([
        {
          type: "list",
          name: "action",
          message: "🔐 Add New Credential",
          choices: [
            { name: "➕ Continue adding credential", value: "continue" },
            { name: "🔙 Back to main menu", value: "cancel" },
          ],
        },
      ]);

      if (action === "cancel") {
        Utils.showInfo(
          "🔐 Add credential cancelled. Returning to main menu..."
        );
        return;
      }

      const answers = await inquirer.prompt([
        {
          type: "input",
          name: "name",
          message: "📝 Platform name (e.g., Gmail, GitHub, Facebook):",
          validate: (input) => {
            if (!input.trim()) {
              return "Platform name is required!";
            }
            return true;
          },
        },
        {
          type: "input",
          name: "url",
          message: "🌐 Login URL:",
          validate: (input) => {
            if (!input.trim()) {
              return "URL is required!";
            }
            const formattedUrl = Utils.formatUrl(input.trim());
            if (!Utils.validateUrl(formattedUrl)) {
              return "Please enter a valid URL!";
            }
            return true;
          },
          filter: (input) => Utils.formatUrl(input.trim()),
        },
        {
          type: "input",
          name: "username",
          message: "👤 Username/Email:",
          validate: (input) => {
            if (!input.trim()) {
              return "Username/Email is required!";
            }
            return true;
          },
        },
        {
          type: "password",
          name: "password",
          message: "🔒 Password:",
          mask: "*",
          validate: (input) => {
            if (!input) {
              return "Password is required!";
            }
            if (input.length < 3) {
              return "Password must be at least 3 characters long!";
            }
            return true;
          },
        },
      ]);

      // Check if credential with this name already exists
      const existing = await this.db.getCredentialByName(answers.name);
      if (existing) {
        const { overwrite } = await inquirer.prompt([
          {
            type: "confirm",
            name: "overwrite",
            message: `⚠️  Credential '${answers.name}' already exists. Overwrite?`,
            default: false,
          },
        ]);

        if (!overwrite) {
          Utils.showInfo("Operation cancelled.");
          return;
        }

        await this.db.updateCredential(
          existing.id,
          answers.name,
          answers.url,
          answers.username,
          answers.password
        );
        Utils.showSuccess(
          `✅ Credential '${answers.name}' updated successfully!`
        );
      } else {
        await this.db.addCredential(
          answers.name,
          answers.url,
          answers.username,
          answers.password
        );
        Utils.showSuccess(
          `✅ Credential '${answers.name}' added successfully!`
        );
      }
    } catch (error) {
      Utils.showError(`Failed to add credential: ${error.message}`);
    }
  }

  async listCredentials() {
    console.log("\n" + "=".repeat(50));
    console.log("📋 Your Saved Credentials");
    console.log("=".repeat(50));

    try {
      const credentials = await this.db.getAllCredentials();

      if (credentials.length === 0) {
        Utils.showBox(
          "No Credentials Found",
          'You haven\'t added any credentials yet.\nUse the "Add New Credential" option to get started!',
          { borderColor: "yellow" }
        );
        return;
      }

      const formattedList = Utils.formatCredentialsList(credentials);
      Utils.showBox(`Found ${credentials.length} credential(s)`, formattedList);
    } catch (error) {
      Utils.showError(`Failed to list credentials: ${error.message}`);
    }
  }

  async selectAndFastLogin() {
    try {
      const credentials = await this.db.getAllCredentials();

      if (credentials.length === 0) {
        Utils.showWarning("No credentials found. Please add some first!");
        return;
      }

      const choices = credentials.map((cred) => ({
        name: `⚡ ${cred.name} (${cred.username})`,
        value: cred.name,
      }));

      // Add cancel option to the choices
      choices.push({
        name: "🔙 Back to main menu",
        value: "cancel",
      });

      const { selectedPlatform } = await inquirer.prompt([
        {
          type: "list",
          name: "selectedPlatform",
          message: "⚡ Select platform for ultra-fast login:",
          choices: choices,
          pageSize: 10,
        },
      ]);

      if (selectedPlatform === "cancel") {
        Utils.showInfo("⚡ Fast login cancelled. Returning to main menu...");
        return;
      }

      await this.fastLoginToPlatform(selectedPlatform);
    } catch (error) {
      Utils.showError(`Failed to select platform: ${error.message}`);
    }
  }

  async selectAndLogin() {
    try {
      const credentials = await this.db.getAllCredentials();

      if (credentials.length === 0) {
        Utils.showWarning("No credentials found. Please add some first!");
        return;
      }

      const choices = credentials.map((cred) => ({
        name: `🔐 ${cred.name} (${cred.username})`,
        value: cred.name,
      }));

      // Add cancel option to the choices
      choices.push({
        name: "🔙 Back to main menu",
        value: "cancel",
      });

      const { selectedPlatform } = await inquirer.prompt([
        {
          type: "list",
          name: "selectedPlatform",
          message: "🚀 Select platform to login:",
          choices: choices,
          pageSize: 10,
        },
      ]);

      if (selectedPlatform === "cancel") {
        Utils.showInfo("🚀 Login cancelled. Returning to main menu...");
        return;
      }

      await this.loginToPlatform(selectedPlatform);
    } catch (error) {
      Utils.showError(`Failed to select platform: ${error.message}`);
    }
  }

  async fastLoginToPlatform(name) {
    try {
      const credential = await this.db.getCredentialByName(name);

      if (!credential) {
        Utils.showError(`Credential '${name}' not found!`);
        return;
      }

      console.log("\n" + "=".repeat(50));
      console.log(`⚡ Ultra-Fast Login to ${credential.name}`);
      console.log("=".repeat(50));

      Utils.showInfo(`Platform: ${credential.name}`);
      Utils.showInfo(`URL: ${credential.url}`);
      Utils.showInfo(`Username: ${credential.username}`);
      Utils.showWarning("⚡ Fast mode: Minimal delays, instant submission!");

      const { confirm } = await inquirer.prompt([
        {
          type: "confirm",
          name: "confirm",
          message: "⚡ Proceed with ultra-fast login?",
          default: true,
        },
      ]);

      if (!confirm) {
        Utils.showInfo("Fast login cancelled.");
        return;
      }

      // Initialize fast browser
      const fastBrowser = new FastBrowserAutomation();
      const browserReady = await fastBrowser.init();
      if (!browserReady) {
        return;
      }

      // Navigate to the site
      const navigated = await fastBrowser.navigateToSite(credential.url);
      if (!navigated) {
        await fastBrowser.close();
        return;
      }

      // Attempt ultra-fast login
      const loginSuccess = await fastBrowser.ultraFastLogin(
        credential.username,
        credential.password
      );

      if (loginSuccess) {
        Utils.showSuccess(
          `⚡ Ultra-fast login completed for ${credential.name}!`
        );
        Utils.showInfo(
          "Browser will remain open for you to verify and continue using the platform."
        );

        // Keep browser alive
        await fastBrowser.keepAlive();
      } else {
        Utils.showWarning(
          "Ultra-fast login may have failed. Please check the browser and login manually if needed."
        );
        await fastBrowser.keepAlive();
      }
    } catch (error) {
      Utils.showError(`Fast login failed: ${error.message}`);
      // Close browser if it exists
      try {
        const fastBrowser = new FastBrowserAutomation();
        await fastBrowser.close();
      } catch (e) {
        // Ignore cleanup errors
      }
    }
  }

  async loginToPlatform(name) {
    try {
      const credential = await this.db.getCredentialByName(name);

      if (!credential) {
        Utils.showError(`Credential '${name}' not found!`);
        return;
      }

      console.log("\n" + "=".repeat(50));
      console.log(`🚀 Logging into ${credential.name}`);
      console.log("=".repeat(50));

      Utils.showInfo(`Platform: ${credential.name}`);
      Utils.showInfo(`URL: ${credential.url}`);
      Utils.showInfo(`Username: ${credential.username}`);

      const { confirm } = await inquirer.prompt([
        {
          type: "confirm",
          name: "confirm",
          message: "🚀 Proceed with automatic login?",
          default: true,
        },
      ]);

      if (!confirm) {
        Utils.showInfo("Login cancelled.");
        return;
      }

      // Initialize browser
      const browserReady = await this.browser.init();
      if (!browserReady) {
        return;
      }

      // Navigate to the site
      const navigated = await this.browser.navigateToSite(credential.url);
      if (!navigated) {
        await this.browser.close();
        return;
      }

      // Attempt login
      const loginSuccess = await this.browser.attemptLogin(
        credential.username,
        credential.password
      );

      if (loginSuccess) {
        Utils.showSuccess(`🎉 Login process completed for ${credential.name}!`);
        Utils.showInfo(
          "Browser will remain open for you to verify and continue using the platform."
        );

        // Keep browser alive
        await this.browser.keepAlive();
      } else {
        Utils.showWarning(
          "Automatic login may have failed. Please check the browser and login manually if needed."
        );
        await this.browser.keepAlive();
      }
    } catch (error) {
      Utils.showError(`Login failed: ${error.message}`);
      await this.browser.close();
    }
  }

  async editCredential() {
    try {
      const credentials = await this.db.getAllCredentials();

      if (credentials.length === 0) {
        Utils.showWarning("No credentials found to edit!");
        return;
      }

      const choices = credentials.map((cred) => ({
        name: `${cred.name} (${cred.username})`,
        value: cred,
      }));

      // Add cancel option to the choices
      choices.push({
        name: "🔙 Back to main menu",
        value: "cancel",
      });

      const { selectedCred } = await inquirer.prompt([
        {
          type: "list",
          name: "selectedCred",
          message: "✏️  Select credential to edit:",
          choices: choices,
        },
      ]);

      if (selectedCred === "cancel") {
        Utils.showInfo(
          "✏️ Edit credential cancelled. Returning to main menu..."
        );
        return;
      }

      const answers = await inquirer.prompt([
        {
          type: "input",
          name: "name",
          message: "Platform name:",
          default: selectedCred.name,
          validate: (input) =>
            input.trim() ? true : "Platform name is required!",
        },
        {
          type: "input",
          name: "url",
          message: "Login URL:",
          default: selectedCred.url,
          validate: (input) => {
            const formattedUrl = Utils.formatUrl(input.trim());
            return Utils.validateUrl(formattedUrl)
              ? true
              : "Please enter a valid URL!";
          },
          filter: (input) => Utils.formatUrl(input.trim()),
        },
        {
          type: "input",
          name: "username",
          message: "Username/Email:",
          default: selectedCred.username,
          validate: (input) =>
            input.trim() ? true : "Username/Email is required!",
        },
        {
          type: "password",
          name: "password",
          message: "Password (leave empty to keep current):",
          mask: "*",
        },
      ]);

      const password = answers.password || selectedCred.password;

      await this.db.updateCredential(
        selectedCred.id,
        answers.name,
        answers.url,
        answers.username,
        password
      );
      Utils.showSuccess(
        `✅ Credential '${answers.name}' updated successfully!`
      );
    } catch (error) {
      Utils.showError(`Failed to edit credential: ${error.message}`);
    }
  }

  async deleteCredential() {
    try {
      const credentials = await this.db.getAllCredentials();

      if (credentials.length === 0) {
        Utils.showWarning("No credentials found to delete!");
        return;
      }

      const choices = credentials.map((cred) => ({
        name: `${cred.name} (${cred.username})`,
        value: cred,
      }));

      // Add cancel option to the choices
      choices.push({
        name: "🔙 Back to main menu",
        value: "cancel",
      });

      const { selectedCred } = await inquirer.prompt([
        {
          type: "list",
          name: "selectedCred",
          message: "🗑️  Select credential to delete:",
          choices: choices,
        },
      ]);

      if (selectedCred === "cancel") {
        Utils.showInfo(
          "🗑️ Delete credential cancelled. Returning to main menu..."
        );
        return;
      }

      const { confirm } = await inquirer.prompt([
        {
          type: "confirm",
          name: "confirm",
          message: `⚠️  Are you sure you want to delete '${selectedCred.name}'?`,
          default: false,
        },
      ]);

      if (confirm) {
        await this.db.deleteCredential(selectedCred.id);
        Utils.showSuccess(
          `✅ Credential '${selectedCred.name}' deleted successfully!`
        );
      } else {
        Utils.showInfo("Deletion cancelled.");
      }
    } catch (error) {
      Utils.showError(`Failed to delete credential: ${error.message}`);
    }
  }

  async backupCredentials(file) {
    try {
      const fs = require("fs");
      const path = require("path");

      // If no file specified, create a default filename with timestamp
      if (!file) {
        const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
        file = `authmate-backup-${timestamp}.json`;
      }

      // Ensure .json extension
      if (!file.endsWith(".json")) {
        file += ".json";
      }

      Utils.showInfo("📦 Creating backup...");

      // Get all credentials from database (without passwords for security)
      const credentialsList = await this.db.getAllCredentials();

      if (credentialsList.length === 0) {
        Utils.showWarning("⚠️ No credentials found to backup.");
        return;
      }

      // Fetch complete credentials with passwords for backup
      const credentials = [];
      for (const cred of credentialsList) {
        const fullCredential = await this.db.getCredentialByName(cred.name);
        credentials.push(fullCredential);
      }

      // Create backup object with metadata
      const backup = {
        version: "1.0.0",
        created: new Date().toISOString(),
        count: credentials.length,
        credentials: credentials.map((cred) => ({
          name: cred.name,
          url: cred.url,
          username: cred.username,
          password: cred.password,
          notes: cred.notes || "",
        })),
      };

      // Write to file
      const backupPath = path.resolve(file);
      fs.writeFileSync(backupPath, JSON.stringify(backup, null, 2));

      Utils.showSuccess(`✅ Backup created successfully!`);
      Utils.showInfo(`📁 File: ${backupPath}`);
      Utils.showInfo(`📊 Credentials backed up: ${credentials.length}`);
    } catch (error) {
      Utils.showError(`❌ Backup failed: ${error.message}`);
    }
  }

  async restoreCredentials(file) {
    try {
      const fs = require("fs");
      const path = require("path");

      if (!file) {
        // Interactive file selection with cancel option
        const { action } = await inquirer.prompt([
          {
            type: "list",
            name: "action",
            message: "📥 Restore Credentials",
            choices: [
              { name: "📁 Enter backup file path", value: "enter" },
              { name: "🔙 Back to main menu", value: "cancel" },
            ],
          },
        ]);

        if (action === "cancel") {
          Utils.showInfo("📥 Restore cancelled. Returning to main menu...");
          return;
        }

        const { filename } = await inquirer.prompt([
          {
            type: "input",
            name: "filename",
            message: "📁 Enter backup file path (e.g., backup.json):",
            validate: (input) => {
              if (!input.trim()) return "Please enter a file path";

              const fullPath = path.resolve(input.trim());

              if (!fs.existsSync(fullPath)) {
                return "File does not exist. Please check the path and try again.";
              }

              const stats = fs.statSync(fullPath);
              if (stats.isDirectory()) {
                return "This is a directory, not a file. Please specify a .json backup file.";
              }

              if (!fullPath.toLowerCase().endsWith(".json")) {
                return "Please specify a .json backup file.";
              }

              return true;
            },
          },
        ]);
        file = filename;
      }

      const backupPath = path.resolve(file);

      if (!fs.existsSync(backupPath)) {
        Utils.showError(`❌ Backup file not found: ${backupPath}`);
        return;
      }

      // Check if it's a directory
      const stats = fs.statSync(backupPath);
      if (stats.isDirectory()) {
        Utils.showError(
          `❌ Error: "${backupPath}" is a directory, not a file. Please specify a .json backup file.`
        );
        return;
      }

      // Check if it's a JSON file
      if (!backupPath.toLowerCase().endsWith(".json")) {
        Utils.showError(`❌ Error: Please specify a .json backup file.`);
        return;
      }

      Utils.showInfo("📥 Reading backup file...");

      // Read and parse backup file
      const backupData = JSON.parse(fs.readFileSync(backupPath, "utf8"));

      if (!backupData.credentials || !Array.isArray(backupData.credentials)) {
        Utils.showError("❌ Invalid backup file format");
        return;
      }

      // Show backup info
      Utils.showInfo(
        `📊 Backup contains ${backupData.credentials.length} credentials`
      );
      Utils.showInfo(`📅 Created: ${backupData.created || "Unknown"}`);

      // Confirm restore
      const { confirm } = await inquirer.prompt([
        {
          type: "confirm",
          name: "confirm",
          message: "⚠️ This will add all credentials from backup. Continue?",
          default: false,
        },
      ]);

      if (!confirm) {
        Utils.showInfo("Restore cancelled.");
        return;
      }

      // Restore credentials
      let imported = 0;
      let skipped = 0;

      for (const cred of backupData.credentials) {
        try {
          // Validate required fields
          if (!cred.name || !cred.url || !cred.username) {
            Utils.showWarning(
              `⚠️ Skipping '${
                cred.name || "Unknown"
              }': Missing required fields (name, url, username)`
            );
            skipped++;
            continue;
          }

          // Handle missing password - prompt user or use empty string
          let password = cred.password;
          if (!password) {
            Utils.showWarning(
              `⚠️ Credential '${cred.name}' has no password in backup file.`
            );

            const { action } = await inquirer.prompt([
              {
                type: "list",
                name: "action",
                message: `What would you like to do for '${cred.name}'?`,
                choices: [
                  { name: "Enter password now", value: "enter" },
                  { name: "Skip this credential", value: "skip" },
                  { name: "Import with empty password", value: "empty" },
                ],
              },
            ]);

            if (action === "skip") {
              skipped++;
              continue;
            } else if (action === "enter") {
              const { newPassword } = await inquirer.prompt([
                {
                  type: "password",
                  name: "newPassword",
                  message: `Enter password for '${cred.name}':`,
                  mask: "*",
                },
              ]);
              password = newPassword;
            } else {
              password = ""; // Empty password
            }
          }

          // Check if credential already exists
          const existing = await this.db.getCredentialByName(cred.name);

          if (existing) {
            const { overwrite } = await inquirer.prompt([
              {
                type: "confirm",
                name: "overwrite",
                message: `Credential '${cred.name}' already exists. Overwrite?`,
                default: false,
              },
            ]);

            if (overwrite) {
              await this.db.updateCredential(
                existing.id,
                cred.name,
                cred.url,
                cred.username,
                password,
                cred.notes || ""
              );
              imported++;
            } else {
              skipped++;
            }
          } else {
            await this.db.addCredential(
              cred.name,
              cred.url,
              cred.username,
              password,
              cred.notes || ""
            );
            imported++;
          }
        } catch (error) {
          Utils.showWarning(
            `⚠️ Failed to import '${cred.name}': ${error.message}`
          );
          skipped++;
        }
      }

      Utils.showSuccess(`✅ Restore completed!`);
      Utils.showInfo(`📊 Imported: ${imported}, Skipped: ${skipped}`);
    } catch (error) {
      Utils.showError(`❌ Restore failed: ${error.message}`);
    }
  }
}

// Handle graceful shutdown
process.on("SIGINT", () => {
  Utils.showInfo("\n👋 Thanks for using AuthMate!");
  process.exit(0);
});

// Start the application
const authMate = new AuthMate();
authMate.init();
