/**
 * PassSafe Modal Manager
 * Manages modal display, backdrop blurring, keyboard ESC closing, and form data population.
 */

export class ModalManager {
  static activeModal = null;

  static init() {
    // Close modal on escape key press
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.activeModal) {
        this.closeModal(this.activeModal);
      }
    });

    // Close on backdrop click
    document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) {
          this.closeModal(backdrop.id);
        }
      });
    });

    // Close buttons
    document.querySelectorAll('.modal-close-btn, .btn-modal-cancel').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const backdrop = e.target.closest('.modal-backdrop');
        if (backdrop) {
          this.closeModal(backdrop.id);
        }
      });
    });
  }

  /**
   * Open modal by ID
   * @param {string} modalId 
   */
  static openModal(modalId) {
    const backdrop = document.getElementById(modalId);
    if (backdrop) {
      backdrop.classList.add('active');
      this.activeModal = modalId;
      const firstInput = backdrop.querySelector('input:not([type="hidden"]), select, textarea');
      if (firstInput) {
        setTimeout(() => firstInput.focus(), 100);
      }
    }
  }

  /**
   * Close modal by ID
   * @param {string} modalId 
   */
  static closeModal(modalId) {
    const backdrop = document.getElementById(modalId);
    if (backdrop) {
      backdrop.classList.remove('active');
      this.activeModal = null;
      const form = backdrop.querySelector('form');
      if (form) form.reset();
    }
  }
}
