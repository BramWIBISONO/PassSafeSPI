/**
 * PassSafe Utilities Module
 * Provides common helper functions for DOM manipulation, string formatting,
 * favicon generation, clipboard operations, and JSON file downloads.
 */

export class Utils {
  /**
   * Safely query a DOM element
   * @param {string} selector 
   * @param {HTMLElement} parent 
   * @returns {HTMLElement|null}
   */
  static $(selector, parent = document) {
    return parent.querySelector(selector);
  }

  /**
   * Query all matching DOM elements
   * @param {string} selector 
   * @param {HTMLElement} parent 
   * @returns {NodeListOf<HTMLElement>}
   */
  static $$(selector, parent = document) {
    return parent.querySelectorAll(selector);
  }

  /**
   * Sanitize HTML text to prevent XSS attacks
   * @param {string} str 
   * @returns {string}
   */
  static escapeHTML(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  /**
   * Generate a unique ID (UUID v4 style)
   * @returns {string}
   */
  static generateUUID() {
    return 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 9);
  }

  /**
   * Extract domain from URL or website name
   * @param {string} urlOrWebsite 
   * @returns {string}
   */
  static extractDomain(urlOrWebsite) {
    if (!urlOrWebsite) return 'example.com';
    let clean = urlOrWebsite.trim().toLowerCase();
    if (!clean.startsWith('http://') && !clean.startsWith('https://')) {
      if (clean.includes('.')) {
        clean = 'https://' + clean;
      } else {
        return clean;
      }
    }
    try {
      const parsed = new URL(clean);
      return parsed.hostname.replace('www.', '');
    } catch {
      return urlOrWebsite.toLowerCase().replace(/[^a-z0-9.]/g, '');
    }
  }

  /**
   * Get favicon image URL or fallback
   * @param {string} website 
   * @param {string} url 
   * @returns {string}
   */
  static getFaviconUrl(website, url) {
    const domain = this.extractDomain(url || website);
    if (domain.includes('.')) {
      return `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;
    }
    return '';
  }

  /**
   * Format ISO date string into readable relative or absolute date
   * @param {string} isoString 
   * @returns {string}
   */
  static formatDate(isoString) {
    if (!isoString) return 'Just now';
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }

  /**
   * Copy text to system clipboard
   * @param {string} text 
   * @returns {Promise<boolean>}
   */
  static async copyToClipboard(text) {
    if (!text) return false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        const success = document.execCommand('copy');
        document.body.removeChild(textarea);
        return success;
      }
    } catch (err) {
      console.error('Copy failed:', err);
      return false;
    }
  }

  /**
   * Download a JavaScript object as a JSON file
   * @param {object} data 
   * @param {string} filename 
   */
  static downloadJSON(data, filename = 'passsafe_vault.json') {
    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /**
   * Debounce execution of a function
   * @param {Function} func 
   * @param {number} delay 
   * @returns {Function}
   */
  static debounce(func, delay = 200) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => func.apply(this, args), delay);
    };
  }
}
