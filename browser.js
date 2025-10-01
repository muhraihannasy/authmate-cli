const puppeteer = require("puppeteer");
const Utils = require("./utils");

class BrowserAutomation {
  constructor() {
    this.browser = null;
    this.page = null;
  }

  async init() {
    const spinner = Utils.showLoadingSpinner("Launching browser...");

    try {
      this.browser = await puppeteer.launch({
        headless: false,
        defaultViewport: null,
        args: ["--start-maximized", "--no-sandbox", "--disable-setuid-sandbox"],
      });

      this.page = await this.browser.newPage();
      await this.page.setUserAgent(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
      );

      spinner.succeed("Browser launched successfully!");
      return true;
    } catch (error) {
      spinner.fail("Failed to launch browser");
      Utils.showError(`Browser error: ${error.message}`);
      return false;
    }
  }

  async navigateToSite(url) {
    if (!this.page) {
      Utils.showError("Browser not initialized");
      return false;
    }

    const spinner = Utils.showLoadingSpinner(`Navigating to ${url}...`);

    try {
      await this.page.goto(url, {
        waitUntil: "networkidle2",
        timeout: 30000,
      });

      spinner.succeed(`Successfully navigated to ${url}`);
      return true;
    } catch (error) {
      spinner.fail("Failed to navigate to site");
      Utils.showError(`Navigation error: ${error.message}`);
      return false;
    }
  }

  async attemptLogin(username, password) {
    if (!this.page) {
      Utils.showError("Browser not initialized");
      return false;
    }

    const spinner = Utils.showLoadingSpinner("Attempting to login...");

    try {
      // Wait a bit for the page to fully load
      await Utils.delay(2000);

      // Common selectors for username/email fields
      const usernameSelectors = [
        'input[type="email"]',
        'input[type="text"][name*="user"]',
        'input[type="text"][name*="email"]',
        'input[name="username"]',
        'input[name="email"]',
        'input[id*="user"]',
        'input[id*="email"]',
        'input[placeholder*="email" i]',
        'input[placeholder*="username" i]',
        "#username",
        "#email",
        "#user",
        ".username",
        ".email",
      ];

      // Common selectors for password fields
      const passwordSelectors = [
        'input[type="password"]',
        'input[name="password"]',
        'input[id="password"]',
        "#password",
        ".password",
      ];

      // Try to find and fill username field
      let usernameField = null;
      for (const selector of usernameSelectors) {
        try {
          usernameField = await this.page.$(selector);
          if (usernameField) {
            await usernameField.click();
            // Clear field first, then type fast
            await usernameField.evaluate((el) => (el.value = ""));
            await usernameField.type(username, { delay: 10 }); // Much faster typing
            break;
          }
        } catch (e) {
          continue;
        }
      }

      if (!usernameField) {
        spinner.fail("Could not find username/email field");
        Utils.showWarning("Please manually enter your credentials");
        return false;
      }

      // Try to find and fill password field
      let passwordField = null;
      for (const selector of passwordSelectors) {
        try {
          passwordField = await this.page.$(selector);
          if (passwordField) {
            await passwordField.click();
            // Clear field first, then type fast
            await passwordField.evaluate((el) => (el.value = ""));
            await passwordField.type(password, { delay: 10 }); // Much faster typing
            break;
          }
        } catch (e) {
          continue;
        }
      }

      if (!passwordField) {
        spinner.fail("Could not find password field");
        Utils.showWarning("Please manually enter your password");
        return false;
      }

      // Enhanced auto-submit functionality
      await this.autoSubmitForm();

      // Wait for login completion
      await this.waitForLoginCompletion();

      spinner.succeed("Login attempt completed!");
      return true;
    } catch (error) {
      spinner.fail("Login attempt failed");
      Utils.showError(`Login error: ${error.message}`);
      return false;
    }
  }

  async autoSubmitForm() {
    Utils.showInfo("🚀 Starting auto-submit process...");

    // Wait for page to be ready
    await Utils.delay(1500);

    const success = await this.tryMultipleSubmissionMethods();

    if (success) {
      Utils.showInfo("✅ Auto-submit successful!");
      await Utils.delay(1000); // Wait after successful submission
    } else {
      Utils.showWarning("❌ All auto-submit methods failed");
    }

    return success;
  }

  async tryMultipleSubmissionMethods() {
    const methods = [
      {
        name: "Submit Button Click",
        fn: () => this.findAndClickSubmitButton(),
      },
      { name: "Text-based Button Click", fn: () => this.findAndClickByText() },
      { name: "Enter Key Press", fn: () => this.submitByEnterKey() },
      { name: "Form Direct Submit", fn: () => this.submitByForm() },
    ];

    for (const method of methods) {
      try {
        Utils.showInfo(`🔄 Trying: ${method.name}...`);
        const success = await method.fn();
        if (success) {
          Utils.showSuccess(`✅ Success with: ${method.name}`);
          return true;
        } else {
          Utils.showWarning(`❌ Failed: ${method.name}`);
        }
      } catch (error) {
        Utils.showWarning(`❌ Error in ${method.name}: ${error.message}`);
        continue;
      }
    }

    return false;
  }

  async findAndClickSubmitButton() {
    const submitSelectors = [
      'button[type="submit"]',
      'input[type="submit"]',
      'button[name*="login" i]',
      'button[id*="login" i]',
      'button[name*="signin" i]',
      'button[id*="signin" i]',
      'button[name*="submit" i]',
      'button[id*="submit" i]',
      ".login-button",
      ".btn-login",
      ".signin-button",
      ".btn-signin",
      ".submit-button",
      ".btn-submit",
      "#login-button",
      "#signin-button",
      "#submit-button",
      "#submit",
      '[data-testid*="login"]',
      '[data-testid*="signin"]',
      '[data-testid*="submit"]',
    ];

    Utils.showInfo(
      `🔍 Searching for submit buttons with ${submitSelectors.length} selectors...`
    );

    for (const selector of submitSelectors) {
      try {
        const buttons = await this.page.$$(selector);
        Utils.showInfo(
          `🔍 Found ${buttons.length} elements for selector: ${selector}`
        );

        for (const button of buttons) {
          try {
            const isVisible = await button.isIntersectingViewport();
            const isEnabled = await button.evaluate((el) => !el.disabled);

            if (isVisible && isEnabled) {
              Utils.showInfo(
                `✅ Clicking visible and enabled button: ${selector}`
              );
              await button.click();
              await Utils.delay(500); // Wait after click
              return true;
            } else {
              Utils.showInfo(
                `⚠️ Button found but not clickable (visible: ${isVisible}, enabled: ${isEnabled}): ${selector}`
              );
            }
          } catch (e) {
            Utils.showWarning(
              `❌ Error clicking button ${selector}: ${e.message}`
            );
            continue;
          }
        }
      } catch (e) {
        continue;
      }
    }

    Utils.showWarning("❌ No clickable submit buttons found");
    return false;
  }

  async findAndClickByText() {
    const buttonTexts = [
      "log in",
      "login",
      "sign in",
      "signin",
      "submit",
      "continue",
      "next",
      "enter",
      "go",
      "proceed",
      "authenticate",
      "access",
    ];

    Utils.showInfo(`🔍 Searching for buttons by text content...`);

    try {
      // Get all clickable elements
      const clickableElements = await this.page.$$(
        'button, input[type="submit"], input[type="button"], a, div[role="button"]'
      );
      Utils.showInfo(
        `🔍 Found ${clickableElements.length} clickable elements to check`
      );

      for (const element of clickableElements) {
        try {
          const text = await element.evaluate(
            (el) => el.textContent?.toLowerCase().trim() || ""
          );
          const value = await element.evaluate(
            (el) => el.value?.toLowerCase().trim() || ""
          );
          const ariaLabel = await element.evaluate(
            (el) => el.getAttribute("aria-label")?.toLowerCase().trim() || ""
          );

          const allText = `${text} ${value} ${ariaLabel}`;

          for (const buttonText of buttonTexts) {
            if (allText.includes(buttonText)) {
              const isVisible = await element.isIntersectingViewport();
              const isEnabled = await element.evaluate((el) => !el.disabled);

              if (isVisible && isEnabled) {
                Utils.showInfo(
                  `✅ Clicking button with text "${
                    text || value
                  }" containing "${buttonText}"`
                );
                await element.click();
                await Utils.delay(500); // Wait after click
                return true;
              } else {
                Utils.showInfo(
                  `⚠️ Found button "${
                    text || value
                  }" but not clickable (visible: ${isVisible}, enabled: ${isEnabled})`
                );
              }
            }
          }
        } catch (e) {
          continue;
        }
      }
    } catch (error) {
      Utils.showWarning(
        `❌ Error in text-based button search: ${error.message}`
      );
    }

    Utils.showWarning("❌ No clickable text-based buttons found");
    return false;
  }

  async submitByForm() {
    Utils.showInfo("🔍 Trying direct form submission...");

    try {
      // Find forms and try to submit them
      const forms = await this.page.$$("form");
      Utils.showInfo(`🔍 Found ${forms.length} forms on the page`);

      for (let i = 0; i < forms.length; i++) {
        const form = forms[i];
        try {
          // Check if form contains password field (likely login form)
          const hasPassword = await form.$('input[type="password"]');
          const isVisible = await form.isIntersectingViewport();

          if (hasPassword && isVisible) {
            Utils.showInfo(
              `✅ Submitting form ${i + 1} (has password field and is visible)`
            );
            await form.evaluate((form) => form.submit());
            await Utils.delay(500); // Wait after submission
            return true;
          } else {
            Utils.showInfo(
              `⚠️ Form ${
                i + 1
              } skipped (has password: ${!!hasPassword}, visible: ${isVisible})`
            );
          }
        } catch (e) {
          Utils.showInfo(`⚠️ Error with form ${i + 1}: ${e.message}`);
          continue;
        }
      }
    } catch (error) {
      Utils.showWarning(`❌ Error in form submission: ${error.message}`);
    }

    Utils.showWarning("❌ No suitable forms found for submission");
    return false;
  }

  async submitByEnterKey() {
    Utils.showInfo("🔍 Trying Enter key submission...");

    try {
      // Focus on password field and press Enter
      const passwordField = await this.page.$('input[type="password"]');
      if (passwordField) {
        const isVisible = await passwordField.isIntersectingViewport();
        if (isVisible) {
          Utils.showInfo(
            "✅ Found password field, focusing and pressing Enter"
          );
          await passwordField.focus();
          await this.page.keyboard.press("Enter");
          await Utils.delay(500); // Wait after Enter
          return true;
        } else {
          Utils.showInfo("⚠️ Password field found but not visible");
        }
      } else {
        Utils.showInfo("⚠️ No password field found");
      }

      // If no password field, try on any input field
      const inputField = await this.page.$(
        'input[type="text"], input[type="email"]'
      );
      if (inputField) {
        const isVisible = await inputField.isIntersectingViewport();
        if (isVisible) {
          Utils.showInfo("✅ Found input field, focusing and pressing Enter");
          await inputField.focus();
          await this.page.keyboard.press("Enter");
          await Utils.delay(500); // Wait after Enter
          return true;
        } else {
          Utils.showInfo("⚠️ Input field found but not visible");
        }
      } else {
        Utils.showInfo("⚠️ No input fields found");
      }
    } catch (error) {
      Utils.showWarning(`❌ Error in Enter key submission: ${error.message}`);
    }

    Utils.showWarning("❌ Enter key submission failed");
    return false;
  }

  async waitForLoginCompletion() {
    // Wait for navigation or login completion with shorter timeout
    try {
      await this.page.waitForNavigation({
        waitUntil: "networkidle2",
        timeout: 5000, // Reduced from 10000ms to 5000ms
      });
      Utils.showSuccess(
        "🎉 Page navigation detected - login likely successful!"
      );
    } catch (e) {
      // Navigation might not happen, that's okay
      Utils.showInfo(
        "ℹ️ No navigation detected, but login may still be successful"
      );
    }

    Utils.showInfo(
      "Please check if login was successful. Browser will remain open for you to verify."
    );
    return true;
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

    // Keep the process alive
    process.on("SIGINT", async () => {
      Utils.showInfo("\nClosing browser and exiting...");
      await this.close();
      process.exit(0);
    });
  }
}

module.exports = BrowserAutomation;
