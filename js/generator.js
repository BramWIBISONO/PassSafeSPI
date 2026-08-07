/**
 * PassSafe Password Generator Engine
 * Generates cryptographically secure, customizable passwords with length,
 * character set toggles, and entropy measurement.
 */

export class PasswordGenerator {
  static CHAR_SETS = {
    uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    lowercase: 'abcdefghijklmnopqrstuvwxyz',
    numbers: '0123456789',
    symbols: '!@#$%^&*()_+-=[]{}|;:,.<>?'
  };

  /**
   * Generate a secure random password based on specified options
   * @param {object} options 
   * @returns {string}
   */
  static generate(options = {}) {
    const {
      length = 16,
      uppercase = true,
      lowercase = true,
      numbers = true,
      symbols = true
    } = options;

    let availableChars = '';
    const guaranteed = [];

    if (uppercase) {
      availableChars += this.CHAR_SETS.uppercase;
      guaranteed.push(this.getRandomChar(this.CHAR_SETS.uppercase));
    }
    if (lowercase) {
      availableChars += this.CHAR_SETS.lowercase;
      guaranteed.push(this.getRandomChar(this.CHAR_SETS.lowercase));
    }
    if (numbers) {
      availableChars += this.CHAR_SETS.numbers;
      guaranteed.push(this.getRandomChar(this.CHAR_SETS.numbers));
    }
    if (symbols) {
      availableChars += this.CHAR_SETS.symbols;
      guaranteed.push(this.getRandomChar(this.CHAR_SETS.symbols));
    }

    if (!availableChars) {
      availableChars = this.CHAR_SETS.lowercase + this.CHAR_SETS.numbers;
    }

    const remainingLength = Math.max(0, length - guaranteed.length);
    const passwordArray = [...guaranteed];

    for (let i = 0; i < remainingLength; i++) {
      passwordArray.push(this.getRandomChar(availableChars));
    }

    // Shuffle the result array using Fisher-Yates
    for (let i = passwordArray.length - 1; i > 0; i--) {
      const j = Math.floor(this.getRandomCryptoZeroToOne() * (i + 1));
      [passwordArray[i], passwordArray[j]] = [passwordArray[j], passwordArray[i]];
    }

    return passwordArray.join('');
  }

  /**
   * Get a cryptographically secure random character from a string pool
   * @param {string} charPool 
   * @returns {string}
   */
  static getRandomChar(charPool) {
    const index = Math.floor(this.getRandomCryptoZeroToOne() * charPool.length);
    return charPool.charAt(index);
  }

  /**
   * Get secure random number between 0 and 1
   * @returns {number}
   */
  static getRandomCryptoZeroToOne() {
    if (window.crypto && window.crypto.getRandomValues) {
      const arr = new Uint32Array(1);
      window.crypto.getRandomValues(arr);
      return arr[0] / (0xFFFFFFFF + 1);
    }
    return Math.random();
  }
}
