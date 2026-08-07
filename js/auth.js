/**
 * PassSafe Authentication & Session Manager
 * Handles login, registration, session persistence, master key derivation verification,
 * and idle auto-lock timers.
 */

import { StorageAdapter } from './storage.js';
import { CryptoService } from './crypto.js';
import { ToastManager } from './toast.js';

export class AuthManager {
  static autoLockTimer = null;

  /**
   * Register a new user
   * @param {string} name 
   * @param {string} email 
   * @param {string} masterPassword 
   * @returns {Promise<boolean>}
   */
  static async register(name, email, masterPassword) {
    const users = await StorageAdapter.loadUsers();
    const cleanEmail = email.trim().toLowerCase();

    const existing = users.find(u => u.email.toLowerCase() === cleanEmail);
    if (existing) {
      ToastManager.error('An account with this email address already exists.');
      return false;
    }

    const passwordHash = CryptoService.hashMasterPassword(masterPassword, cleanEmail);

    const newUser = {
      id: 'usr_' + Date.now(),
      name: name.trim(),
      email: cleanEmail,
      passwordHash,
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    await StorageAdapter.saveUsers(users);
    await StorageAdapter.addLog(newUser.id, 'USER_REGISTERED', { email: cleanEmail });

    ToastManager.success('Account created successfully! You can now sign in.');
    return true;
  }

  /**
   * Authenticate a user with email and Master Password
   * @param {string} email 
   * @param {string} masterPassword 
   * @returns {Promise<boolean>}
   */
  static async login(email, masterPassword) {
    const users = await StorageAdapter.loadUsers();
    const cleanEmail = email.trim().toLowerCase();

    const user = users.find(u => u.email.toLowerCase() === cleanEmail);
    if (!user) {
      ToastManager.error('Invalid email address or master password.');
      return false;
    }

    const computedHash = CryptoService.hashMasterPassword(masterPassword, cleanEmail);
    if (user.passwordHash !== computedHash) {
      ToastManager.error('Invalid email address or master password.');
      await StorageAdapter.addLog(user.id, 'LOGIN_FAILED', { email: cleanEmail });
      return false;
    }

    // Set current session
    StorageAdapter.setCurrentUser(user);
    StorageAdapter.setSessionMasterKey(masterPassword);
    await StorageAdapter.addLog(user.id, 'LOGIN_SUCCESS', { email: cleanEmail });

    ToastManager.success(`Welcome back, ${user.name}!`);
    return true;
  }

  /**
   * Logout user and purge session secrets
   */
  static async logout() {
    const user = StorageAdapter.getCurrentUser();
    if (user) {
      await StorageAdapter.addLog(user.id, 'LOGOUT', {});
    }
    StorageAdapter.setCurrentUser(null);
    ToastManager.info('Logged out securely.');
    window.location.href = 'index.html';
  }

  /**
   * Enforce session lock check for protected pages
   * Redirects to index.html if user is unauthenticated or session is missing
   */
  static checkAuth() {
    const user = StorageAdapter.getCurrentUser();
    const masterKey = StorageAdapter.getSessionMasterKey();

    if (!user || !masterKey) {
      StorageAdapter.setCurrentUser(null);
      window.location.href = 'index.html';
      return null;
    }
    return user;
  }

  /**
   * Setup idle session auto-lock
   * @param {number} minutes 
   */
  static initAutoLock(minutes = 15) {
    if (this.autoLockTimer) clearInterval(this.autoLockTimer);
    let lastActivity = Date.now();

    const resetActivity = () => {
      lastActivity = Date.now();
    };

    window.addEventListener('mousemove', resetActivity);
    window.addEventListener('keydown', resetActivity);
    window.addEventListener('click', resetActivity);

    this.autoLockTimer = setInterval(() => {
      const elapsedMinutes = (Date.now() - lastActivity) / (1000 * 60);
      if (elapsedMinutes >= minutes) {
        ToastManager.info('Vault locked due to inactivity.');
        this.logout();
      }
    }, 30000); // Check every 30s
  }
}
