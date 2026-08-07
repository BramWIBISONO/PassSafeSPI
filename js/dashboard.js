/**
 * PassSafe Dashboard Controller
 * Core UI rendering engine for vault item lists, category pills, search filtering,
 * modal dialogs, copy operations, generator, settings, and dark mode integration.
 */

import { AuthManager } from './auth.js';
import { StorageAdapter } from './storage.js';
import { CryptoService } from './crypto.js';
import { PasswordGenerator } from './generator.js';
import { SearchManager } from './search.js';
import { CategoryManager } from './category.js';
import { FavoriteManager } from './favorite.js';
import { BackupManager } from './backup.js';
import { SettingsManager } from './settings.js';
import { ModalManager } from './modal.js';
import { ToastManager } from './toast.js';
import { Validator } from './validator.js';
import { Utils } from './utils.js';

export class DashboardController {
  constructor() {
    this.currentUser = null;
    this.masterKey = '';
    this.vaultItems = [];
    this.filteredItems = [];
    this.activeFilter = 'all'; // 'all', 'favorites', 'generator', 'settings'
    this.activeCategory = 'All';
    this.searchQuery = '';
    this.unmaskedMap = new Set(); // item IDs with visible passwords
    this.editingItemId = null;
  }

  async init() {
    this.currentUser = AuthManager.checkAuth();
    if (!this.currentUser) return;

    this.masterKey = StorageAdapter.getSessionMasterKey();
    ModalManager.init();

    this.setupUserProfileUI();
    this.setupNavigation();
    this.setupHeaderControls();
    this.setupModalForms();
    this.setupGeneratorControls();
    this.setupSettingsUI();

    await this.loadVaultData();
    AuthManager.initAutoLock(15);
  }

  setupUserProfileUI() {
    const avatarEl = Utils.$('#user-avatar-display');
    const nameEl = Utils.$('#user-name-display');
    const emailEl = Utils.$('#user-email-display');

    if (avatarEl) {
      avatarEl.textContent = (this.currentUser.name || 'U').charAt(0).toUpperCase();
    }
    if (nameEl) {
      nameEl.textContent = this.currentUser.name;
    }
    if (emailEl) {
      emailEl.textContent = this.currentUser.email;
    }

    const logoutBtn = Utils.$('#btn-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => AuthManager.logout());
    }

    const lockBtn = Utils.$('#btn-lock-vault');
    if (lockBtn) {
      lockBtn.addEventListener('click', () => AuthManager.logout());
    }
  }

  setupNavigation() {
    Utils.$$('.nav-item').forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        Utils.$$('.nav-item').forEach(nav => nav.classList.remove('active'));
        item.classList.add('active');

        const view = item.dataset.view;
        this.activeFilter = view;
        this.activeCategory = 'All';

        if (view === 'generator') {
          ModalManager.openModal('modal-generator');
        } else if (view === 'settings') {
          this.renderSettingsView();
        } else {
          this.applyFiltersAndRender();
        }
      });
    });

    // Mobile navigation sidebar toggle
    const mobileToggleBtn = Utils.$('#btn-mobile-sidebar');
    const sidebar = Utils.$('.sidebar');
    const overlay = Utils.$('#sidebar-overlay');

    if (mobileToggleBtn && sidebar && overlay) {
      mobileToggleBtn.addEventListener('click', () => {
        sidebar.classList.toggle('mobile-open');
        overlay.classList.toggle('active');
      });

      overlay.addEventListener('click', () => {
        sidebar.classList.remove('mobile-open');
        overlay.classList.remove('active');
      });
    }
  }

  setupHeaderControls() {
    const searchInput = Utils.$('#search-input');
    if (searchInput) {
      SearchManager.attachListener(searchInput, (query) => {
        this.searchQuery = query;
        this.applyFiltersAndRender();
      });
    }

    const addBtn = Utils.$('#btn-add-password');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        this.editingItemId = null;
        Utils.$('#modal-password-title').textContent = 'Add New Password';
        Utils.$('#form-password').reset();
        CategoryManager.populateSelect(Utils.$('#input-category'), 'Personal');
        ModalManager.openModal('modal-password');
      });
    }
  }

  async loadVaultData() {
    this.vaultItems = await StorageAdapter.loadVault(this.currentUser.id);
    await this.renderCategoryPills();
    this.applyFiltersAndRender();
    this.updateVaultStats();
  }

  async renderCategoryPills() {
    const container = Utils.$('#category-pills-container');
    if (!container) return;

    const categories = await CategoryManager.getCategories();

    let html = `
      <div class="pill-item ${this.activeCategory === 'All' ? 'active' : ''}" data-category="All">
        All Items
      </div>
    `;

    categories.forEach(cat => {
      html += `
        <div class="pill-item ${this.activeCategory === cat.name ? 'active' : ''}" data-category="${cat.name}">
          ${cat.name}
        </div>
      `;
    });

    container.innerHTML = html;

    container.querySelectorAll('.pill-item').forEach(pill => {
      pill.addEventListener('click', () => {
        this.activeCategory = pill.dataset.category;
        container.querySelectorAll('.pill-item').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        this.applyFiltersAndRender();
      });
    });
  }

  applyFiltersAndRender() {
    let items = [...this.vaultItems];

    if (this.activeFilter === 'favorites') {
      items = FavoriteManager.filterFavorites(items);
      Utils.$('#view-title').textContent = 'Favorites';
    } else if (this.activeFilter === 'settings') {
      this.renderSettingsView();
      return;
    } else {
      Utils.$('#view-title').textContent = 'All Items';
    }

    if (this.activeCategory !== 'All') {
      items = CategoryManager.filterByCategory(items, this.activeCategory);
    }

    if (this.searchQuery) {
      items = SearchManager.filterItems(items, this.searchQuery);
    }

    this.filteredItems = items;
    this.renderPasswordList();
    this.updateVaultStats();
  }

  renderPasswordList() {
    const container = Utils.$('#password-list-container');
    const settingsView = Utils.$('#settings-view-container');

    if (settingsView) settingsView.style.display = 'none';
    if (container) container.style.display = 'flex';

    if (!container) return;

    if (this.filteredItems.length === 0) {
      container.innerHTML = `
        <div class="empty-state animate-fade-in">
          <div class="empty-icon">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
          </div>
          <div class="empty-title">No passwords found</div>
          <div class="empty-desc">Your vault is clean. Click "+ Add Password" above to create your first encrypted record.</div>
        </div>
      `;
      return;
    }

    let html = '';

    this.filteredItems.forEach(item => {
      const isUnmasked = this.unmaskedMap.has(item.id);
      let displayPassword = '••••••••••••';

      if (isUnmasked) {
        displayPassword = CryptoService.decrypt(item.encryptedPassword, this.masterKey);
      }

      const isFav = item.favorite === true;
      const initial = (item.website || 'W').charAt(0).toUpperCase();
      const faviconUrl = Utils.getFaviconUrl(item.website, item.url);

      html += `
        <div class="password-card animate-fade-in" data-id="${item.id}">
          <div class="card-left">
            <div class="website-avatar">
              ${faviconUrl ? `<img src="${faviconUrl}" alt="${item.website}" onerror="this.outerHTML='${initial}'" />` : initial}
            </div>
            <div class="card-info">
              <div class="card-website-name">
                ${Utils.escapeHTML(item.website)}
                <span class="nav-badge" style="font-size:10px; margin-left:4px;">${Utils.escapeHTML(item.category || 'Personal')}</span>
              </div>
              <div class="card-username">${Utils.escapeHTML(item.username || item.email || 'No Username')}</div>
            </div>
          </div>

          <div class="card-center">
            <div class="password-display-mask ${isUnmasked ? 'unmasked' : ''}">
              ${Utils.escapeHTML(displayPassword)}
            </div>
          </div>

          <div class="card-actions">
            <button class="action-btn toggle-visibility-btn" title="Toggle Show/Hide" data-id="${item.id}">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                ${isUnmasked 
                  ? '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>'
                  : '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>'}
              </svg>
            </button>

            <button class="action-btn copy-pw-btn" title="Copy Password" data-id="${item.id}">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
            </button>

            <button class="action-btn edit-btn" title="Edit Item" data-id="${item.id}">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </button>

            <button class="action-btn favorite-btn ${isFav ? 'is-favorite' : ''}" title="Toggle Favorite" data-id="${item.id}">
              <svg width="18" height="18" fill="${isFav ? '#F59E0B' : 'none'}" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
            </button>

            <button class="action-btn delete-btn" title="Delete Item" data-id="${item.id}">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
            </button>
          </div>
        </div>
      `;
    });

    container.innerHTML = html;
    this.attachCardActionListeners(container);
  }

  attachCardActionListeners(container) {
    // Visibility toggle
    container.querySelectorAll('.toggle-visibility-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        if (this.unmaskedMap.has(id)) {
          this.unmaskedMap.delete(id);
        } else {
          this.unmaskedMap.add(id);
        }
        this.renderPasswordList();
      });
    });

    // Copy Password
    container.querySelectorAll('.copy-pw-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const item = this.vaultItems.find(i => i.id === id);
        if (item) {
          const decrypted = CryptoService.decrypt(item.encryptedPassword, this.masterKey);
          const success = await Utils.copyToClipboard(decrypted);
          if (success) {
            ToastManager.success('Password copied to clipboard!');
          }
        }
      });
    });

    // Edit Item
    container.querySelectorAll('.edit-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const item = this.vaultItems.find(i => i.id === id);
        if (item) {
          this.editingItemId = id;
          Utils.$('#modal-password-title').textContent = 'Edit Password';
          Utils.$('#input-website').value = item.website || '';
          Utils.$('#input-url').value = item.url || '';
          Utils.$('#input-username').value = item.username || '';
          Utils.$('#input-email').value = item.email || '';
          Utils.$('#input-password').value = CryptoService.decrypt(item.encryptedPassword, this.masterKey);
          Utils.$('#input-notes').value = item.notes || '';
          await CategoryManager.populateSelect(Utils.$('#input-category'), item.category || 'Personal');
          ModalManager.openModal('modal-password');
        }
      });
    });

    // Favorite Toggle
    container.querySelectorAll('.favorite-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        await FavoriteManager.toggleFavorite(id, this.currentUser.id);
        await this.loadVaultData();
      });
    });

    // Delete Item
    container.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        const item = this.vaultItems.find(i => i.id === id);
        if (item) {
          Utils.$('#delete-item-name').textContent = item.website;
          const confirmBtn = Utils.$('#btn-confirm-delete');
          confirmBtn.onclick = async () => {
            const allVaults = await StorageAdapter.loadVault();
            const updated = allVaults.filter(i => i.id !== id);
            await StorageAdapter.saveVault(updated);
            ModalManager.closeModal('modal-delete-confirm');
            ToastManager.success('Password item deleted.');
            await this.loadVaultData();
          };
          ModalManager.openModal('modal-delete-confirm');
        }
      });
    });
  }

  setupModalForms() {
    // Add/Edit Password Form
    const pwForm = Utils.$('#form-password');
    if (pwForm) {
      pwForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const website = Utils.$('#input-website').value.trim();
        const url = Utils.$('#input-url').value.trim();
        const username = Utils.$('#input-username').value.trim();
        const email = Utils.$('#input-email').value.trim();
        const rawPassword = Utils.$('#input-password').value;
        const notes = Utils.$('#input-notes').value.trim();
        const category = Utils.$('#input-category').value;

        if (!website || !rawPassword) {
          ToastManager.error('Website and Password are required.');
          return;
        }

        const encryptedPassword = CryptoService.encrypt(rawPassword, this.masterKey);
        const allVaults = await StorageAdapter.loadVault();

        if (this.editingItemId) {
          const index = allVaults.findIndex(i => i.id === this.editingItemId && i.userId === this.currentUser.id);
          if (index !== -1) {
            allVaults[index] = {
              ...allVaults[index],
              website,
              url,
              username,
              email,
              encryptedPassword,
              notes,
              category,
              updatedAt: new Date().toISOString()
            };
          }
          ToastManager.success('Password updated successfully.');
        } else {
          const newItem = {
            id: 'item_' + Date.now(),
            userId: this.currentUser.id,
            website,
            url,
            username,
            email,
            encryptedPassword,
            notes,
            category,
            favorite: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          };
          allVaults.push(newItem);
          ToastManager.success('New password saved to vault.');
        }

        await StorageAdapter.saveVault(allVaults);
        ModalManager.closeModal('modal-password');
        await this.loadVaultData();
      });
    }

    // Modal password generate button
    const generateBtn = Utils.$('#btn-modal-generate-pw');
    if (generateBtn) {
      generateBtn.addEventListener('click', () => {
        const generated = PasswordGenerator.generate({ length: 16 });
        Utils.$('#input-password').value = generated;
        ToastManager.info('Generated strong 16-char password.');
      });
    }
  }

  setupGeneratorControls() {
    const slider = Utils.$('#gen-length-slider');
    const lengthVal = Utils.$('#gen-length-value');
    const outputBox = Utils.$('#gen-output-text');
    const copyBtn = Utils.$('#btn-gen-copy');
    const refreshBtn = Utils.$('#btn-gen-refresh');

    const updateGenerator = () => {
      if (!slider || !outputBox) return;
      const length = parseInt(slider.value, 10);
      if (lengthVal) lengthVal.textContent = length;

      const password = PasswordGenerator.generate({
        length,
        uppercase: Utils.$('#gen-opt-upper')?.checked ?? true,
        lowercase: Utils.$('#gen-opt-lower')?.checked ?? true,
        numbers: Utils.$('#gen-opt-numbers')?.checked ?? true,
        symbols: Utils.$('#gen-opt-symbols')?.checked ?? true
      });

      outputBox.textContent = password;
    };

    if (slider) slider.addEventListener('input', updateGenerator);
    ['gen-opt-upper', 'gen-opt-lower', 'gen-opt-numbers', 'gen-opt-symbols'].forEach(id => {
      const el = Utils.$('#' + id);
      if (el) el.addEventListener('change', updateGenerator);
    });

    if (refreshBtn) refreshBtn.addEventListener('click', updateGenerator);

    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        const pw = outputBox?.textContent;
        if (pw) {
          await Utils.copyToClipboard(pw);
          ToastManager.success('Generated password copied!');
        }
      });
    }

    updateGenerator();
  }

  renderSettingsView() {
    const listContainer = Utils.$('#password-list-container');
    const settingsView = Utils.$('#settings-view-container');

    if (listContainer) listContainer.style.display = 'none';
    if (settingsView) settingsView.style.display = 'block';

    Utils.$('#view-title').textContent = 'Vault Settings';
  }

  setupSettingsUI() {
    // Export Vault
    const exportBtn = Utils.$('#btn-settings-export');
    if (exportBtn) {
      exportBtn.addEventListener('click', () => BackupManager.exportVault(this.currentUser.id));
    }

    // Import Vault
    const importInput = Utils.$('#input-import-json');
    if (importInput) {
      importInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (event) => {
          const success = await BackupManager.importVault(this.currentUser.id, event.target.result);
          if (success) {
            await this.loadVaultData();
          }
        };
        reader.readAsText(file);
      });
    }

    // Change Master Password Form
    const changePwForm = Utils.$('#form-change-master-password');
    if (changePwForm) {
      changePwForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const oldPw = Utils.$('#input-old-master-pw').value;
        const newPw = Utils.$('#input-new-master-pw').value;
        const confirmPw = Utils.$('#input-confirm-new-master-pw').value;

        if (newPw !== confirmPw) {
          ToastManager.error('New master passwords do not match.');
          return;
        }

        const success = await SettingsManager.changeMasterPassword(this.currentUser.id, oldPw, newPw);
        if (success) {
          changePwForm.reset();
          this.masterKey = newPw;
        }
      });
    }

    // Clear Vault Button
    const clearBtn = Utils.$('#btn-settings-clear-vault');
    if (clearBtn) {
      clearBtn.addEventListener('click', async () => {
        if (confirm('Are you sure you want to delete ALL passwords in your vault? This action cannot be undone.')) {
          await SettingsManager.clearVault(this.currentUser.id);
          await this.loadVaultData();
        }
      });
    }
  }

  updateVaultStats() {
    const countEl = Utils.$('#vault-count-badge');
    const subtitleEl = Utils.$('#view-subtitle');
    const totalCount = this.vaultItems.length;

    if (countEl) countEl.textContent = totalCount;
    if (subtitleEl) {
      subtitleEl.textContent = `Managing ${totalCount} securely encrypted records`;
    }
  }
}
