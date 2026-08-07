/**
 * PassSafe Application Main Entrypoint
 * Bootstraps themes, authentication listeners, and controller initializations.
 */

import { ThemeManager } from './theme.js';
import { AuthManager } from './auth.js';
import { DashboardController } from './dashboard.js';
import { Validator } from './validator.js';
import { ToastManager } from './toast.js';
import { Utils } from './utils.js';

document.addEventListener('DOMContentLoaded', async () => {
  // Initialize light/dark theme
  await ThemeManager.init();

  // Login Page Initialization
  const loginForm = Utils.$('#form-login');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = Utils.$('#login-email')?.value || '';
      const password = Utils.$('#login-password')?.value || '';

      if (!Validator.isValidEmail(email)) {
        Validator.showError(Utils.$('#login-email'), 'Please enter a valid email address.');
        return;
      }
      Validator.clearError(Utils.$('#login-email'));

      const success = await AuthManager.login(email, password);
      if (success) {
        window.location.href = 'dashboard.html';
      }
    });

    // Password visibility toggle on login
    const toggleLoginPw = Utils.$('#btn-toggle-login-password');
    if (toggleLoginPw) {
      toggleLoginPw.addEventListener('click', () => {
        const input = Utils.$('#login-password');
        if (input) {
          const isPw = input.type === 'password';
          input.type = isPw ? 'text' : 'password';
          toggleLoginPw.innerHTML = isPw
            ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`
            : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
        }
      });
    }
  }

  // Signup Page Initialization
  const signupForm = Utils.$('#form-signup');
  if (signupForm) {
    const pwInput = Utils.$('#signup-password');
    const meterFill = Utils.$('#strength-bar-fill');
    const meterLabel = Utils.$('#strength-label');

    if (pwInput) {
      pwInput.addEventListener('input', () => {
        const evalResult = Validator.evaluatePasswordStrength(pwInput.value);
        if (meterFill) {
          meterFill.style.width = `${evalResult.percentage}%`;
          meterFill.style.backgroundColor = evalResult.color;
        }
        if (meterLabel) {
          meterLabel.textContent = `Strength: ${evalResult.label}`;
          meterLabel.style.color = evalResult.color;
        }
      });
    }

    signupForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = Utils.$('#signup-name')?.value || '';
      const email = Utils.$('#signup-email')?.value || '';
      const password = Utils.$('#signup-password')?.value || '';
      const confirmPw = Utils.$('#signup-confirm-password')?.value || '';

      if (!name) {
        Validator.showError(Utils.$('#signup-name'), 'Name is required.');
        return;
      }
      Validator.clearError(Utils.$('#signup-name'));

      if (!Validator.isValidEmail(email)) {
        Validator.showError(Utils.$('#signup-email'), 'Please enter a valid email address.');
        return;
      }
      Validator.clearError(Utils.$('#signup-email'));

      if (password.length < 8) {
        Validator.showError(Utils.$('#signup-password'), 'Master Password must be at least 8 characters.');
        return;
      }
      Validator.clearError(Utils.$('#signup-password'));

      if (password !== confirmPw) {
        Validator.showError(Utils.$('#signup-confirm-password'), 'Passwords do not match.');
        return;
      }
      Validator.clearError(Utils.$('#signup-confirm-password'));

      const success = await AuthManager.register(name, email, password);
      if (success) {
        setTimeout(() => {
          window.location.href = 'index.html';
        }, 1200);
      }
    });
  }

  // Dashboard Initialization
  if (document.body.classList.contains('page-dashboard')) {
    const dashboard = new DashboardController();
    await dashboard.init();
  }
});
