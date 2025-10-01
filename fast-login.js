const puppeteer = require("puppeteer");
const Utils = require("./utils");

class FastBrowserAutomation {
  constructor() {
    this.browser = null;
    this.page = null;
  }

  async init() {
    try {
      Utils.showInfo("🚀 Launching browser in fast mode...");
      this.browser = await puppeteer.launch({
        headless: false,
        defaultViewport: null,
        args: ["--start-maximized", "--no-sandbox", "--disable-setuid-sandbox"],
      });

      this.page = await this.browser.newPage();
      await this.page.setUserAgent(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
      );
    } catch (error) {
      Utils.showError(`Failed to initialize browser: ${error.message}`);
      throw error;
    }
  }

  async navigateToSite(url) {
    try {
      Utils.showInfo(`🌐 Navigating to ${url}...`);
      await this.page.goto(url, {
        waitUntil: "domcontentloaded", // Faster than networkidle2
        timeout: 15000,
      });
      Utils.showSuccess("✅ Page loaded successfully!");
      return true;
    } catch (error) {
      Utils.showError(`Navigation failed: ${error.message}`);
      return false;
    }
  }

  async ultraFastLogin(username, password) {
    const spinner = Utils.createSpinner("🔐 Performing ultra-fast login...");
    spinner.start();

    try {
      // Ultra-fast field filling using direct value assignment
      const filled = await this.fillCredentialsInstantly(username, password);

      if (!filled) {
        spinner.fail("Could not find login fields");
        return false;
      }

      // Instant form submission
      await this.instantSubmit();

      // Quick navigation check
      await this.quickNavigationCheck();

      spinner.succeed("⚡ Ultra-fast login completed!");
      return true;
    } catch (error) {
      spinner.fail("Ultra-fast login failed");
      Utils.showError(`Login error: ${error.message}`);
      return false;
    }
  }

  async fillCredentialsInstantly(username, password) {
    // Common selectors for username/email fields
    const usernameSelectors = [
      'input[type="email"]',
      'input[type="text"]',
      'input[name*="username" i]',
      'input[name*="email" i]',
      'input[name*="login" i]',
      'input[id*="username" i]',
      'input[id*="email" i]',
      'input[id*="login" i]',
      "#username",
      "#email",
      "#user",
      ".username",
      ".email",
    ];

    const passwordSelectors = [
      'input[type="password"]',
      'input[name="password"]',
      'input[id="password"]',
      "#password",
      ".password",
    ];

    // Instantly fill username field
    let usernameFilled = false;
    for (const selector of usernameSelectors) {
      try {
        const field = await this.page.$(selector);
        if (field) {
          // Direct value assignment - no typing delay
          await field.evaluate((el, value) => {
            el.value = value;
            el.dispatchEvent(new Event("input", { bubbles: true }));
            el.dispatchEvent(new Event("change", { bubbles: true }));
          }, username);
          usernameFilled = true;
          break;
        }
      } catch (e) {
        continue;
      }
    }

    // Instantly fill password field
    let passwordFilled = false;
    for (const selector of passwordSelectors) {
      try {
        const field = await this.page.$(selector);
        if (field) {
          // Direct value assignment - no typing delay
          await field.evaluate((el, value) => {
            el.value = value;
            el.dispatchEvent(new Event("input", { bubbles: true }));
            el.dispatchEvent(new Event("change", { bubbles: true }));
          }, password);
          passwordFilled = true;
          break;
        }
      } catch (e) {
        continue;
      }
    }

    return usernameFilled && passwordFilled;
  }

  async instantSubmit() {
    // Try multiple instant submission methods
    const methods = [
      () => this.clickSubmitButton(),
      () => this.submitForm(),
      () => this.pressEnter(),
    ];

    for (const method of methods) {
      try {
        const success = await method();
        if (success) return true;
      } catch (e) {
        continue;
      }
    }

    return false;
  }

  async clickSubmitButton() {
    const selectors = [
      'button[type="submit"]',
      'input[type="submit"]',
      'button[name*="login" i]',
      'button[id*="login" i]',
      ".login-button",
      ".btn-login",
      "#login-button",
      "#submit",
    ];

    for (const selector of selectors) {
      try {
        const button = await this.page.$(selector);
        if (button) {
          await button.click();
          return true;
        }
      } catch (e) {
        continue;
      }
    }
    return false;
  }

  async submitForm() {
    try {
      const forms = await this.page.$$("form");
      for (const form of forms) {
        const hasPassword = await form.$('input[type="password"]');
        if (hasPassword) {
          await form.evaluate((form) => form.submit());
          return true;
        }
      }
    } catch (e) {
      // Continue
    }
    return false;
  }

  async pressEnter() {
    try {
      const passwordField = await this.page.$('input[type="password"]');
      if (passwordField) {
        await passwordField.focus();
        await this.page.keyboard.press("Enter");
        return true;
      }
    } catch (e) {
      // Continue
    }
    return false;
  }

  async quickNavigationCheck() {
    try {
      await this.page.waitForNavigation({
        waitUntil: "domcontentloaded", // Faster than networkidle2
        timeout: 3000, // Very short timeout
      });
      Utils.showSuccess("🎉 Login successful - page changed!");
    } catch (e) {
      Utils.showInfo("ℹ️ Login may be successful - check manually");
    }
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      this.page = null;
    }
  }

  async keepAlive() {
    Utils.showInfo(
      "Browser will remain open. Press Ctrl+C to close the application and browser."
    );

    process.on("SIGINT", async () => {
      await this.close();
      process.exit(0);
    });
  }
}

module.exports = FastBrowserAutomation;
