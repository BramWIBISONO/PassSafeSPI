/**
 * PassSafe Real-Time Search Engine
 * Provides fast, client-side fuzzy searching across website titles, URLs, usernames, notes, and emails.
 */

import { Utils } from './utils.js';

export class SearchManager {
  /**
   * Filter vault items based on query string
   * @param {Array<object>} items 
   * @param {string} query 
   * @returns {Array<object>}
   */
  static filterItems(items = [], query = '') {
    if (!query || !query.trim()) return items;

    const term = query.trim().toLowerCase();

    return items.filter(item => {
      const website = (item.website || '').toLowerCase();
      const url = (item.url || '').toLowerCase();
      const username = (item.username || '').toLowerCase();
      const email = (item.email || '').toLowerCase();
      const notes = (item.notes || '').toLowerCase();
      const category = (item.category || '').toLowerCase();

      return (
        website.includes(term) ||
        url.includes(term) ||
        username.includes(term) ||
        email.includes(term) ||
        notes.includes(term) ||
        category.includes(term)
      );
    });
  }

  /**
   * Attach search listener to input field
   * @param {HTMLInputElement} searchInput 
   * @param {Function} onSearchCallback 
   */
  static attachListener(searchInput, onSearchCallback) {
    if (!searchInput) return;

    const debouncedHandler = Utils.debounce((e) => {
      onSearchCallback(e.target.value);
    }, 150);

    searchInput.addEventListener('input', debouncedHandler);
  }
}
