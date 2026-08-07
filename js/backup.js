/**
 * PassSafe Backup & Restore Manager
 * Handles exporting encrypted vaults to JSON files and importing/restoring backups.
 */

import { StorageAdapter } from './storage.js';
import { Utils } from './utils.js';
import { ToastManager } from './toast.js';

export class BackupManager {
  /**
   * Export user's vault items into an encrypted JSON file download
   * @param {string} userId 
   */
  static async exportVault(userId) {
    const vaultItems = await StorageAdapter.loadVault(userId);
    const exportData = {
      app: 'PassSafe',
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      userId,
      itemCount: vaultItems.length,
      items: vaultItems
    };

    const dateStr = new Date().toISOString().split('T')[0];
    Utils.downloadJSON(exportData, `passsafe_backup_${dateStr}.json`);

    await StorageAdapter.addLog(userId, 'VAULT_EXPORTED', { count: vaultItems.length });
    ToastManager.success(`Exported ${vaultItems.length} items successfully!`);
  }

  /**
   * Import vault items from a JSON file content
   * @param {string} userId 
   * @param {string} jsonString 
   * @returns {Promise<boolean>}
   */
  static async importVault(userId, jsonString) {
    try {
      const data = JSON.parse(jsonString);
      const itemsToImport = data.items || (Array.isArray(data) ? data : []);

      if (!itemsToImport.length) {
        ToastManager.error('No valid vault items found in JSON file.');
        return false;
      }

      const currentVault = await StorageAdapter.loadVault();
      let importedCount = 0;

      for (const item of itemsToImport) {
        if (!item.website || !item.encryptedPassword) continue;

        const newItem = {
          id: item.id || 'item_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
          userId,
          website: item.website,
          url: item.url || '',
          username: item.username || '',
          email: item.email || '',
          encryptedPassword: item.encryptedPassword,
          notes: item.notes || '',
          category: item.category || 'Personal',
          favorite: item.favorite === true,
          createdAt: item.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };

        currentVault.push(newItem);
        importedCount++;
      }

      await StorageAdapter.saveVault(currentVault);
      await StorageAdapter.addLog(userId, 'VAULT_IMPORTED', { count: importedCount });

      ToastManager.success(`Imported ${importedCount} items into your vault!`);
      return true;
    } catch (err) {
      console.error('Import error:', err);
      ToastManager.error('Invalid JSON file structure.');
      return false;
    }
  }
}
