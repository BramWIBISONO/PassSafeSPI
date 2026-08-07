/**
 * PassSafe Storage Layer
 * Abstract Storage Adapter designed to mirror JSON database endpoints.
 * Currently uses LocalStorage with async promises, allowing easy replacement
 * with a REST / GraphQL API or backend database without modifying UI code.
 */

export class StorageAdapter {
  static STORAGE_KEYS = {
    USERS: 'passsafe_users',
    VAULTS: 'passsafe_vaults',
    SETTINGS: 'passsafe_settings',
    CATEGORIES: 'passsafe_categories',
    LOGS: 'passsafe_logs',
    BACKUPS: 'passsafe_backups',
    CURRENT_USER: 'passsafe_current_user',
    MASTER_KEY_SESSION: 'passsafe_session_key',
    THEME: 'passsafe_theme'
  };

  /**
   * Initialize LocalStorage with seed JSON files if empty
   */
  static async initializeDefaults() {
    try {
      if (!localStorage.getItem(this.STORAGE_KEYS.USERS)) {
        const res = await fetch('/database/users.json').catch(() => null);
        const data = res ? await res.json() : [];
        localStorage.setItem(this.STORAGE_KEYS.USERS, JSON.stringify(data));
      }

      if (!localStorage.getItem(this.STORAGE_KEYS.VAULTS)) {
        const res = await fetch('/database/vaults.json').catch(() => null);
        const data = res ? await res.json() : [];
        localStorage.setItem(this.STORAGE_KEYS.VAULTS, JSON.stringify(data));
      }

      if (!localStorage.getItem(this.STORAGE_KEYS.SETTINGS)) {
        const res = await fetch('/database/settings.json').catch(() => null);
        const data = res ? await res.json() : { theme: 'light', autoLockMinutes: 15 };
        localStorage.setItem(this.STORAGE_KEYS.SETTINGS, JSON.stringify(data));
      }

      if (!localStorage.getItem(this.STORAGE_KEYS.CATEGORIES)) {
        const res = await fetch('/database/categories.json').catch(() => null);
        const data = res ? await res.json() : [];
        localStorage.setItem(this.STORAGE_KEYS.CATEGORIES, JSON.stringify(data));
      }

      if (!localStorage.getItem(this.STORAGE_KEYS.LOGS)) {
        const res = await fetch('/database/logs.json').catch(() => null);
        const data = res ? await res.json() : [];
        localStorage.setItem(this.STORAGE_KEYS.LOGS, JSON.stringify(data));
      }

      if (!localStorage.getItem(this.STORAGE_KEYS.BACKUPS)) {
        const res = await fetch('/database/backups.json').catch(() => null);
        const data = res ? await res.json() : [];
        localStorage.setItem(this.STORAGE_KEYS.BACKUPS, JSON.stringify(data));
      }
    } catch (err) {
      console.warn('LocalStorage initialization fallback initialized.', err);
    }
  }

  /* ---------------- USERS ---------------- */
  static async loadUsers() {
    await this.initializeDefaults();
    const raw = localStorage.getItem(this.STORAGE_KEYS.USERS);
    return raw ? JSON.parse(raw) : [];
  }

  static async saveUsers(users) {
    localStorage.setItem(this.STORAGE_KEYS.USERS, JSON.stringify(users));
    return true;
  }

  /* ---------------- VAULTS ---------------- */
  static async loadVault(userId = null) {
    await this.initializeDefaults();
    const raw = localStorage.getItem(this.STORAGE_KEYS.VAULTS);
    const allItems = raw ? JSON.parse(raw) : [];
    if (userId) {
      return allItems.filter(item => item.userId === userId);
    }
    return allItems;
  }

  static async saveVault(vaultItems) {
    localStorage.setItem(this.STORAGE_KEYS.VAULTS, JSON.stringify(vaultItems));
    return true;
  }

  /* ---------------- SETTINGS ---------------- */
  static async loadSettings() {
    await this.initializeDefaults();
    const raw = localStorage.getItem(this.STORAGE_KEYS.SETTINGS);
    return raw ? JSON.parse(raw) : { theme: 'light', autoLockMinutes: 15 };
  }

  static async saveSettings(settings) {
    localStorage.setItem(this.STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    return true;
  }

  /* ---------------- CATEGORIES ---------------- */
  static async loadCategories() {
    await this.initializeDefaults();
    const raw = localStorage.getItem(this.STORAGE_KEYS.CATEGORIES);
    return raw ? JSON.parse(raw) : [];
  }

  static async saveCategories(categories) {
    localStorage.setItem(this.STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
    return true;
  }

  /* ---------------- LOGS ---------------- */
  static async loadLogs() {
    await this.initializeDefaults();
    const raw = localStorage.getItem(this.STORAGE_KEYS.LOGS);
    return raw ? JSON.parse(raw) : [];
  }

  static async saveLogs(logs) {
    localStorage.setItem(this.STORAGE_KEYS.LOGS, JSON.stringify(logs));
    return true;
  }

  static async addLog(userId, action, details = {}) {
    const logs = await this.loadLogs();
    const newLog = {
      id: 'log_' + Date.now(),
      userId,
      action,
      details,
      timestamp: new Date().toISOString()
    };
    logs.unshift(newLog);
    await this.saveLogs(logs);
  }

  /* ---------------- BACKUPS ---------------- */
  static async loadBackups() {
    await this.initializeDefaults();
    const raw = localStorage.getItem(this.STORAGE_KEYS.BACKUPS);
    return raw ? JSON.parse(raw) : [];
  }

  static async saveBackups(backups) {
    localStorage.setItem(this.STORAGE_KEYS.BACKUPS, JSON.stringify(backups));
    return true;
  }

  /* ---------------- SESSION MANAGEMENT ---------------- */
  static getCurrentUser() {
    const raw = localStorage.getItem(this.STORAGE_KEYS.CURRENT_USER);
    return raw ? JSON.parse(raw) : null;
  }

  static setCurrentUser(user) {
    if (user) {
      localStorage.setItem(this.STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(this.STORAGE_KEYS.CURRENT_USER);
      sessionStorage.removeItem(this.STORAGE_KEYS.MASTER_KEY_SESSION);
    }
  }

  static getSessionMasterKey() {
    return sessionStorage.getItem(this.STORAGE_KEYS.MASTER_KEY_SESSION) || '';
  }

  static setSessionMasterKey(key) {
    sessionStorage.setItem(this.STORAGE_KEYS.MASTER_KEY_SESSION, key);
  }
}
