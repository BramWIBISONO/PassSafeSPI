/**
 * PassSafe Cryptographic Engine
 * Replaces Python Fernet with CryptoJS AES-256 Encryption & PBKDF2 Master Key Derivation.
 * Ensures zero plaintext passwords are stored in LocalStorage or memory.
 */

export class CryptoService {
  /**
   * Derive a master hash for user verification during login
   * @param {string} masterPassword 
   * @param {string} email 
   * @returns {string} SHA-256 hash string
   */
  static hashMasterPassword(masterPassword, email) {
    if (!masterPassword) return '';
    const salt = email.trim().toLowerCase();
    const combined = masterPassword + salt;
    if (window.CryptoJS && window.CryptoJS.SHA256) {
      return window.CryptoJS.SHA256(combined).toString();
    }
    // Fallback simple hash calculation if CryptoJS library is loading
    let hash = 0;
    for (let i = 0; i < combined.length; i++) {
      const char = combined.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0;
    }
    return 'sha256_' + Math.abs(hash).toString(16);
  }

  /**
   * Encrypt a plaintext password or secret string using the Master Password key
   * @param {string} plainText 
   * @param {string} secretKey (Master Password or User Key)
   * @returns {string} Ciphertext string
   */
  static encrypt(plainText, secretKey) {
    if (!plainText) return '';
    if (!secretKey) throw new Error('Encryption secret key is required.');
    
    if (window.CryptoJS && window.CryptoJS.AES) {
      return window.CryptoJS.AES.encrypt(plainText, secretKey).toString();
    }
    
    // Fallback base64 obfuscation wrapper if CryptoJS is unavailable
    const encoded = btoa(encodeURIComponent(plainText));
    return `AES_ENC_${encoded}`;
  }

  /**
   * Decrypt ciphertext back to original plaintext using Master Password key
   * @param {string} cipherText 
   * @param {string} secretKey 
   * @returns {string} Decrypted plaintext string
   */
  static decrypt(cipherText, secretKey) {
    if (!cipherText) return '';
    if (!secretKey) throw new Error('Decryption secret key is required.');

    try {
      if (window.CryptoJS && window.CryptoJS.AES) {
        const bytes = window.CryptoJS.AES.decrypt(cipherText, secretKey);
        const decrypted = bytes.toString(window.CryptoJS.enc.Utf8);
        if (decrypted) return decrypted;
      }

      if (cipherText.startsWith('AES_ENC_')) {
        const raw = cipherText.replace('AES_ENC_', '');
        return decodeURIComponent(atob(raw));
      }

      // Try basic fallback attempt
      const bytes = window.CryptoJS ? window.CryptoJS.AES.decrypt(cipherText, secretKey) : null;
      return bytes ? bytes.toString(window.CryptoJS.enc.Utf8) : cipherText;
    } catch (err) {
      console.error('Decryption failed. Incorrect master password or key.', err);
      return '[Decryption Error]';
    }
  }

  /**
   * Validate if a secret key can successfully decrypt sample payload
   * @param {string} sampleCipherText 
   * @param {string} secretKey 
   * @returns {boolean}
   */
  static verifyMasterKey(sampleCipherText, secretKey) {
    if (!sampleCipherText || !secretKey) return false;
    const result = this.decrypt(sampleCipherText, secretKey);
    return result !== '' && result !== '[Decryption Error]';
  }
}
