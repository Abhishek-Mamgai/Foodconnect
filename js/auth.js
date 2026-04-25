/* =============================================
   FoodConnect — Authentication Page Logic
   Login/signup toggle, role selector, password strength
   Now with real backend API integration
   ============================================= */

document.addEventListener('DOMContentLoaded', () => {

  const loginTab = document.getElementById('loginTab');
  const signupTab = document.getElementById('signupTab');
  const authTitle = document.getElementById('authTitle');
  const authSubtitle = document.getElementById('authSubtitle');
  const roleGroup = document.getElementById('roleGroup');
  const nameGroup = document.getElementById('nameGroup');
  const loginOptions = document.getElementById('loginOptions');
  const authSubmitBtn = document.getElementById('authSubmitBtn');
  const authFooter = document.getElementById('authFooter');
  const switchToSignup = document.getElementById('switchToSignup');
  const passwordInput = document.getElementById('password');
  const passwordStrength = document.getElementById('passwordStrength');
  const loginForm = document.getElementById('loginForm');

  let isLoginMode = true;

  function setMode(login) {
    isLoginMode = login;

    if (login) {
      if (loginTab) loginTab.classList.add('active');
      if (signupTab) signupTab.classList.remove('active');
      if (authTitle) authTitle.textContent = 'Welcome Back';
      if (authSubtitle) authSubtitle.textContent = 'Sign in to continue your impact';
      if (roleGroup) roleGroup.style.display = 'none';
      if (nameGroup) nameGroup.style.display = 'none';
      if (loginOptions) loginOptions.style.display = 'flex';
      if (passwordStrength) passwordStrength.style.display = 'none';
      
      if (authSubmitBtn) {
        const userType = loginForm ? loginForm.getAttribute('data-user-type') : null;
        if (userType === 'donor') authSubmitBtn.textContent = 'Sign In to Donor Portal';
        else if (userType === 'ngo') authSubmitBtn.textContent = 'Sign In to NGO Portal';
        else if (userType === 'volunteer') authSubmitBtn.textContent = 'Sign In to Volunteer Portal';
        else authSubmitBtn.textContent = 'Sign In';
      }

      const loginMsg = document.querySelector('.login-msg');
      const signupMsg = document.querySelector('.signup-msg');
      if (loginMsg) loginMsg.style.display = 'inline';
      if (signupMsg) signupMsg.style.display = 'none';
      if (passwordInput) passwordInput.setAttribute('autocomplete', 'current-password');
    } else {
      if (signupTab) signupTab.classList.add('active');
      if (loginTab) loginTab.classList.remove('active');
      if (authTitle) authTitle.textContent = 'Create Account';
      if (authSubtitle) authSubtitle.textContent = 'Choose your role and join the movement';
      if (roleGroup) roleGroup.style.display = 'block';
      if (nameGroup) nameGroup.style.display = 'block';
      if (loginOptions) loginOptions.style.display = 'none';
      if (passwordStrength) passwordStrength.style.display = 'flex';
      if (authSubmitBtn) authSubmitBtn.textContent = 'Create Account';
      
      const loginMsg = document.querySelector('.login-msg');
      const signupMsg = document.querySelector('.signup-msg');
      if (loginMsg) loginMsg.style.display = 'none';
      if (signupMsg) signupMsg.style.display = 'inline';
      if (passwordInput) passwordInput.setAttribute('autocomplete', 'new-password');
    }

    // Clear any error messages
    hideError();

    // Re-bind switch links
    bindSwitchLinks();
  }

  function bindSwitchLinks() {
    const toSignup = document.getElementById('switchToSignup');
    const toLogin = document.getElementById('switchToLogin');
    if (toSignup) toSignup.addEventListener('click', (e) => { e.preventDefault(); setMode(false); });
    if (toLogin) toLogin.addEventListener('click', (e) => { e.preventDefault(); setMode(true); });
  }

  // Tab clicks
  if (loginTab) loginTab.addEventListener('click', () => setMode(true));
  if (signupTab) signupTab.addEventListener('click', () => setMode(false));

  // Initial bind
  bindSwitchLinks();

  /* ---------- Error display helpers ---------- */
  function showError(message) {
    let errorEl = document.getElementById('authError');
    if (!errorEl) {
      errorEl = document.createElement('div');
      errorEl.id = 'authError';
      errorEl.style.cssText = `
        background: linear-gradient(135deg, #fef2f2, #fee2e2);
        border: 1px solid #fecaca;
        color: #dc2626;
        padding: 12px 16px;
        border-radius: 12px;
        font-size: 14px;
        margin-bottom: 16px;
        display: flex;
        align-items: center;
        gap: 8px;
        animation: fadeIn 0.3s ease;
      `;
      const form = loginForm || document.querySelector('form');
      if (form) form.insertBefore(errorEl, form.firstChild);
    }
    errorEl.innerHTML = `⚠️ ${message}`;
    errorEl.style.display = 'flex';
  }

  function hideError() {
    const errorEl = document.getElementById('authError');
    if (errorEl) errorEl.style.display = 'none';
  }

  function showSuccess(message) {
    let successEl = document.getElementById('authSuccess');
    if (!successEl) {
      successEl = document.createElement('div');
      successEl.id = 'authSuccess';
      successEl.style.cssText = `
        background: linear-gradient(135deg, #f0fdf4, #dcfce7);
        border: 1px solid #bbf7d0;
        color: #16a34a;
        padding: 12px 16px;
        border-radius: 12px;
        font-size: 14px;
        margin-bottom: 16px;
        display: flex;
        align-items: center;
        gap: 8px;
        animation: fadeIn 0.3s ease;
      `;
      const form = loginForm || document.querySelector('form');
      if (form) form.insertBefore(successEl, form.firstChild);
    }
    successEl.innerHTML = `✅ ${message}`;
    successEl.style.display = 'flex';
  }

  /* ---------- Role selector ---------- */
  const roleOptions = document.querySelectorAll('.role-option');
  roleOptions.forEach(option => {
    option.addEventListener('click', () => {
      roleOptions.forEach(o => o.classList.remove('selected'));
      option.classList.add('selected');
      option.querySelector('input').checked = true;
    });
  });

  /* ---------- Password strength meter ---------- */
  if (passwordInput) {
    passwordInput.addEventListener('input', () => {
      if (isLoginMode) return;

      const val = passwordInput.value;
      let strength = 0;
      if (val.length >= 6) strength++;
      if (val.length >= 10) strength++;
      if (/[A-Z]/.test(val) && /[a-z]/.test(val)) strength++;
      if (/[0-9!@#$%^&*]/.test(val)) strength++;

      const bars = passwordStrength.querySelectorAll('.strength-bar');
      const levels = ['weak', 'weak', 'medium', 'strong'];

      bars.forEach((bar, i) => {
        bar.classList.remove('active', 'weak', 'medium', 'strong');
        if (i < strength) {
          bar.classList.add('active', levels[Math.min(strength - 1, 3)]);
        }
      });
    });
  }

  /* ---------- Form submission (REAL API) ---------- */
  if (loginForm) {
    const contextUserType = loginForm.getAttribute('data-user-type'); // 'donor', 'ngo', 'volunteer'

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      hideError();

      const btn = authSubmitBtn;
      const originalText = btn.textContent;
      btn.textContent = isLoginMode ? 'Signing in...' : 'Creating account...';
      btn.style.opacity = '0.7';
      btn.disabled = true;

      try {
        if (isLoginMode) {
          /* ===== LOGIN ===== */
          const email = document.getElementById('email').value.trim();
          const password = document.getElementById('password').value;

          if (!email || !password) {
            throw { error: 'Please enter your email and password.' };
          }

          // Use the API client
          const data = await Auth.login(email, password, contextUserType || null);

          showSuccess(`Welcome back, ${data.user.name}!`);

          setTimeout(() => {
            window.location.href = 'dashboard.html';
          }, 800);

        } else {
          /* ===== REGISTER ===== */
          const name = document.getElementById('name') ? document.getElementById('name').value.trim() : '';
          const email = document.getElementById('email').value.trim();
          const password = document.getElementById('password').value;

          // Determine role from context page or role selector
          let role = contextUserType;
          if (!role) {
            const selectedRole = document.querySelector('.role-option.selected input');
            if (selectedRole) {
              role = selectedRole.value;
            }
          }

          if (!name) throw { error: 'Please enter your full name.' };
          if (!email) throw { error: 'Please enter your email.' };
          if (!password || password.length < 6) throw { error: 'Password must be at least 6 characters.' };
          if (!role) throw { error: 'Please select a role.' };

          const data = await Auth.register(name, email, password, role);

          showSuccess(`Account created! Welcome, ${data.user.name}!`);

          setTimeout(() => {
            window.location.href = 'dashboard.html';
          }, 800);
        }
      } catch (err) {
        const message = err.error || err.message || 'Something went wrong. Please try again.';
        showError(message);
        btn.textContent = originalText;
        btn.style.opacity = '1';
        btn.disabled = false;
      }
    });
  }

  /* ---------- Google button (simulated — no real OAuth) ---------- */
  const googleBtn = document.getElementById('googleBtn');
  if (googleBtn) {
    googleBtn.addEventListener('click', () => {
      showError('Google Sign-In requires OAuth setup. Please use email/password login.');
    });
  }

  /* ---------- Separate Volunteer Portal Simulation ---------- */
  const volunteerPortalBtn = document.getElementById('volunteerPortalBtn');
  if (volunteerPortalBtn) {
    volunteerPortalBtn.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.href = 'login-volunteer.html';
    });
  }

});
