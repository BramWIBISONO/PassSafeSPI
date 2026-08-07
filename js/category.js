/**
 * PassSafe Category Manager
 * Handles vault item category filtering and category list management.
 */

import { StorageAdapter } from './storage.js';

export class CategoryManager {
  /**
   * Get default categories list
   * @returns {Promise<Array<object>>}
   */
  static async getCategories() {
    return await StorageAdapter.loadCategories();
  }

  /**
   * Filter vault items by selected category name
   * @param {Array<object>} items 
   * @param {string} categoryName ('All' or specific category name)
   * @returns {Array<object>}
   */
  static filterByCategory(items = [], categoryName = 'All') {
    if (!categoryName || categoryName === 'All') return items;
    return items.filter(item => (item.category || '').toLowerCase() === categoryName.toLowerCase());
  }

  /**
   * Populate category select dropdowns
   * @param {HTMLSelectElement} selectEl 
   * @param {string} selectedValue 
   */
  static async populateSelect(selectEl, selectedValue = 'Personal') {
    if (!selectEl) return;
    const categories = await this.getCategories();
    selectEl.innerHTML = categories.map(cat => `
      <option value="${cat.name}" ${cat.name === selectedValue ? 'selected' : ''}>
        ${cat.name}
      </option>
    `).join('');
  }
}
