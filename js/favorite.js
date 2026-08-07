/**
 * PassSafe Favorite Items Manager
 * Controls toggling favorite status on vault items and filtering favorite entries.
 */

import { StorageAdapter } from './storage.js';
import { ToastManager } from './toast.js';

export class FavoriteManager {
  /**
   * Filter vault items for favorites
   * @param {Array<object>} items 
   * @returns {Array<object>}
   */
  static filterFavorites(items = []) {
    return items.filter(item => item.favorite === true);
  }

  /**
   * Toggle favorite status of a vault item
   * @param {string} itemId 
   * @param {string} userId 
   * @returns {Promise<boolean>}
   */
  static async toggleFavorite(itemId, userId) {
    const allVaults = await StorageAdapter.loadVault();
    const itemIndex = allVaults.findIndex(i => i.id === itemId && i.userId === userId);

    if (itemIndex === -1) return false;

    allVaults[itemIndex].favorite = !allVaults[itemIndex].favorite;
    allVaults[itemIndex].updatedAt = new Date().toISOString();

    await StorageAdapter.saveVault(allVaults);

    const isFav = allVaults[itemIndex].favorite;
    ToastManager.info(isFav ? 'Added to Favorites' : 'Removed from Favorites');
    return isFav;
  }
}
