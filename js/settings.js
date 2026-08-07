/**
 * PassSafe User Settings Manager
 * Manages user profile settings, master password updates, clear vault actions, and auto-lock preferences.
 */

import { StorageAdapter } from './storage.js';
import { CryptoService } from './crypto.js';
import { ToastManager } from './toast.js';

export class SettingsManager {
  /**
   * Load user settings
   * @returns {Promise<object>}
   */
  static async getSettings() {
    return await StorageAdapter.loadSettings();
  }

  /**
   * Save user settings
   * @param {object} newSettings 
   */
  static async saveSettings(newSettings) {
    const current = await this.getSettings();
    const updated = { ...current, ...newSettings };
    await StorageAdapter.saveSettings(updated);
    ToastManager.success('Settings updated.');
  }

  /**
   * Change user Master Password and re-encrypt all vault items with new key
   * @param {string} userId 
   * @param {string} oldMasterPassword 
   * @param {string} newMasterPassword 
   * @returns {Promise<boolean>}
   */
  static async changeMasterPassword(userId, oldMasterPassword, newMasterPassword) {
    const users = await StorageAdapter.loadUsers();
    const userIndex = users.findIndex(u => u.id === userId);

    if (userIndex === -1) {
      ToastManager.error('User not found.');
      return false;
    }

    const user = users[userIndex];
    const oldHash = CryptoService.hashMasterPassword(oldMasterPassword, user.email);

    if (user.passwordHash !== oldHash) {
      ToastManager.error('Current Master Password is incorrect.');
      return false;
    }

    // Load user vault items and re-encrypt with new Master Password
    const allVaults = await StorageAdapter.loadVault();
    const userVaults = allVaults.filter(i => i.userId === userId);

    for (const item of userVaults) {
      const decrypted = CryptoService.decrypt(item.encryptedPassword, oldMasterPassword);
      if (decrypted && decrypted !== '[Decryption Error]') {
        item.encryptedPassword = CryptoService.encrypt(decrypted, newMasterPassword);
      }
    }

    // Update user password hash
    user.passwordHash = CryptoService.hashMasterPassword(newMasterPassword, user.email);
    users[userIndex] = user;

    await StorageAdapter.saveUsers(users);
    await StorageAdapter.saveVault(allVaults);

    // Update active session key
    StorageAdapter.setSessionMasterKey(newMasterPassword);
    await StorageAdapter.addLog(userId, 'MASTER_PASSWORD_CHANGED', {});

    ToastManager.success('Master Password updated and vault re-encrypted successfully!');
    return true;
  }

  /**
   * Clear all items in user vault
   * @param {string} userId 
   * @returns {Promise<boolean>}
   */
  static async clearVault(userId) {
    const allVaults = await StorageAdapter.loadVault();
    const remainingVaults = allVaults.filter(i => i.userId !== userId);

    await StorageAdapter.saveVault(remainingVaults);
    await StorageAdapter.addLog(userId, 'VAULT_CLEARED', {});

    ToastManager.success('Vault cleared successfully.');
    return true;
  }
}
