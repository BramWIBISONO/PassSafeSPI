/**
 * PassSafe Input Validation & Password Entropy Engine
 * Validates form inputs, email formatting, master password rules, and password strength scores.
 */

export class Validator {
  /**
   * Check if email is valid
   * @param {string} email 
   * @returns {boolean}
   */
  static isValidEmail(email) {
    if (!email) return false;
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email.trim());
  }

  /**
   * Calculate password strength score and label
   * @param {string} password 
   * @returns {{ score: number, label: string, color: string, percentage: number }}
   */
  static evaluatePasswordStrength(password) {
    if (!password) {
      return { score: 0, label: 'Very Weak', color: '#EF4444', percentage: 0 };
    }

    let score = 0;
    const len = password.length;

    if (len >= 8) score += 20;
    if (len >= 12) score += 20;
    if (len >= 16) score += 10;

    if (/[a-z]/.test(password)) score += 10;
    if (/[A-Z]/.test(password)) score += 15;
    if (/[0-9]/.test(password)) score += 10;
    if (/[^A-Za-z0-9]/.test(password)) score += 15;

    let label = 'Very Weak';
    let color = '#EF4444'; // Red

    if (score >= 80) {
      label = 'Strong';
      color = '#22C55E'; // Green
    } else if (score >= 60) {
      label = 'Good';
      color = '#3B82F6'; // Blue
    } else if (score >= 40) {
      label = 'Medium';
      color = '#F59E0B'; // Amber
    } else if (score >= 20) {
      label = 'Weak';
      color = '#F97316'; // Orange
    }

    return {
      score,
      label,
      color,
      percentage: Math.min(score, 100)
    };
  }

  /**
   * Show error message under form field
   * @param {HTMLElement} inputEl 
   * @param {string} message 
   */
  static showError(inputEl, message) {
    if (!inputEl) return;
    inputEl.style.borderColor = '#EF4444';
    const group = inputEl.closest('.form-group');
    if (group) {
      let errEl = group.querySelector('.form-error-msg');
      if (!errEl) {
        errEl = document.createElement('div');
        errEl.className = 'form-error-msg';
        group.appendChild(errEl);
      }
      errEl.textContent = message;
      errEl.classList.add('visible');
    }
  }

  /**
   * Clear error message on form field
   * @param {HTMLElement} inputEl 
   */
  static clearError(inputEl) {
    if (!inputEl) return;
    inputEl.style.borderColor = '';
    const group = inputEl.closest('.form-group');
    if (group) {
      const errEl = group.querySelector('.form-error-msg');
      if (errEl) {
        errEl.classList.remove('visible');
      }
    }
  }
}
