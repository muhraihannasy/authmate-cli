const chalk = require("chalk");
const figlet = require("figlet");
const boxen = require("boxen");

class Utils {
  static showBanner() {
    console.clear();
    const banner = figlet.textSync("AuthMate", {
      font: "ANSI Shadow",
      horizontalLayout: "default",
      verticalLayout: "default",
    });

    console.log(chalk.cyan(banner));
    console.log(chalk.gray("🔐 Your Beautiful CLI Login Manager\n"));
  }

  static showSuccess(message) {
    console.log(chalk.green("✅ " + message));
  }

  static showError(message) {
    console.log(chalk.red("❌ " + message));
  }

  static showInfo(message) {
    console.log(chalk.blue("ℹ️  " + message));
  }

  static showWarning(message) {
    console.log(chalk.yellow("⚠️  " + message));
  }

  static showBox(title, content, options = {}) {
    const boxOptions = {
      padding: 1,
      margin: 1,
      borderStyle: "round",
      borderColor: "cyan",
      title: title,
      titleAlignment: "center",
      ...options,
    };

    console.log(boxen(content, boxOptions));
  }

  static formatCredentialsList(credentials) {
    if (credentials.length === 0) {
      return chalk.gray("No credentials found. Add some first!");
    }

    let output = "";
    credentials.forEach((cred, index) => {
      const number = chalk.cyan(`${index + 1}.`);
      const name = chalk.bold.white(cred.name);
      const url = chalk.gray(cred.url);
      const username = chalk.green(cred.username);

      output += `${number} ${name}\n`;
      output += `   ${chalk.gray("URL:")} ${url}\n`;
      output += `   ${chalk.gray("Username:")} ${username}\n`;
      if (index < credentials.length - 1) {
        output += "\n";
      }
    });

    return output;
  }

  static validateUrl(url) {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  static validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  static formatUrl(url) {
    if (!url.startsWith("http://") && !url.startsWith("https://")) {
      return "https://" + url;
    }
    return url;
  }

  static showLoadingSpinner(message) {
    const ora = require("ora");
    return ora({
      text: message,
      spinner: "dots",
      color: "cyan",
    }).start();
  }

  static async delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  static showMenu() {
    const menuItems = [
      "🔐 Add New Credential",
      "🚀 Login to Platform",
      "📋 List All Credentials",
      "✏️  Edit Credential",
      "🗑️  Delete Credential",
      "❌ Exit",
    ];

    console.log(chalk.bold.cyan("\n📋 Main Menu:"));
    menuItems.forEach((item, index) => {
      console.log(`  ${chalk.cyan(index + 1)}. ${item}`);
    });
    console.log();
  }
}

module.exports = Utils;
