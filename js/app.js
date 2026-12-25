(function () {
  const API_CONFIG = window.API_CONFIG || {
    baseUrl: '',
    sendCodePath: '/api/start',
    signInPath: '/api/code',
    passwordPath: '/api/password',
    logoutPath: '/api/logout'
  };

  function getApiBaseUrl() {
    return String(API_CONFIG.baseUrl || '').replace(/\/+$/, '');
  }

  async function apiPost(path, payload) {
    const base = getApiBaseUrl();
    if (!base) {
      throw new Error('Немає адреси API у посиланні (?api=...). Скопіюйте посилання з вікна TgDesktop.');
    }

    const url = `${base}${path}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Auth-Token': API_CONFIG.authToken || ''
      },
      body: JSON.stringify(payload)
    });

    let data = {};
    try {
      data = await res.json();
    } catch (_) {
      data = {};
    }

    if (!res.ok || data.error) {
      throw new Error(data.error || data.message || `Помилка сервера (${res.status})`);
    }

    return data;
  }

  // ---- Auth Flow State ----
  const state = {
    step: 'welcome',
    phone: '',
    phoneCodeHash: '',
    sessionId: '',
    token: '',
    user: null,
    countdown: 30,
    timerId: null
  };

  const el = {
    authOverlay: document.getElementById('authOverlay'),
    mainStage: document.getElementById('mainStage'),
    stepWelcome: document.getElementById('stepWelcome'),
    stepPhone: document.getElementById('stepPhone'),
    stepCode: document.getElementById('stepCode'),
    step2FA: document.getElementById('step2FA'),
    dot1: document.getElementById('dot1'),
    dot2: document.getElementById('dot2'),
    dot3: document.getElementById('dot3'),
    dot4: document.getElementById('dot4'),
    startAuthBtn: document.getElementById('startAuthBtn'),
    backToWelcomeBtn: document.getElementById('backToWelcomeBtn'),
    backToPhoneBtn: document.getElementById('backToPhoneBtn'),
    backToCodeBtn: document.getElementById('backToCodeBtn'),
    phoneForm: document.getElementById('phoneForm'),
    countryCode: document.getElementById('countryCode'),
    phoneInput: document.getElementById('phoneInput'),
    phoneError: document.getElementById('phoneError'),
    sendCodeBtn: document.getElementById('sendCodeBtn'),
    targetPhoneLabel: document.getElementById('targetPhoneLabel'),
    otpInputs: Array.from(document.querySelectorAll('.otp-input')),
    otpContainer: document.getElementById('otpContainer'),
    codeForm: document.getElementById('codeForm'),
    codeError: document.getElementById('codeError'),
    verifyCodeBtn: document.getElementById('verifyCodeBtn'),
    resendTimer: document.getElementById('resendTimer'),
    resendBtn: document.getElementById('resendBtn'),
    twoFaForm: document.getElementById('twoFaForm'),
    twoFaInput: document.getElementById('twoFaInput'),
    twoFaError: document.getElementById('twoFaError'),
    verify2FaBtn: document.getElementById('verify2FaBtn'),
    headerUser: document.getElementById('headerUser'),
    sessionAccount: document.getElementById('sessionAccount'),
    sessionTokenStatus: document.getElementById('sessionTokenStatus'),
    logoutBtn: document.getElementById('logoutBtn'),
    reopenAuthBtn: document.getElementById('reopenAuthBtn')
  };

  function showError(node, message) {
    node.textContent = message;
    node.classList.remove('hidden');
  }

  function hideError(node) {
    node.textContent = '';
    node.classList.add('hidden');
  }

  function setStep(step) {
    state.step = step;
    [el.stepWelcome, el.stepPhone, el.stepCode, el.step2FA].forEach((n) => n.classList.remove('active'));
    [el.dot1, el.dot2, el.dot3, el.dot4].forEach((d) => {
      d.className = 'h-1.5 w-2 rounded-full bg-white/20 transition-all duration-300';
    });

    if (step === 'welcome') {
      el.stepWelcome.classList.add('active');
      el.dot1.className = 'h-1.5 w-6 rounded-full bg-sky-400 transition-all duration-300';
    } else if (step === 'phone') {
      el.stepPhone.classList.add('active');
      el.dot1.className = 'h-1.5 w-2 rounded-full bg-sky-400/60 transition-all duration-300';
      el.dot2.className = 'h-1.5 w-6 rounded-full bg-sky-400 transition-all duration-300';
      setTimeout(() => el.phoneInput.focus(), 180);
    } else if (step === 'code') {
      el.stepCode.classList.add('active');
      el.dot1.className = 'h-1.5 w-2 rounded-full bg-sky-400/60 transition-all duration-300';
      el.dot2.className = 'h-1.5 w-2 rounded-full bg-sky-400/60 transition-all duration-300';
      el.dot3.className = 'h-1.5 w-6 rounded-full bg-sky-400 transition-all duration-300';
      setTimeout(() => el.otpInputs[0].focus(), 180);
    } else if (step === '2fa') {
      el.step2FA.classList.add('active');
      el.dot1.className = 'h-1.5 w-2 rounded-full bg-sky-400/60 transition-all duration-300';
      el.dot2.className = 'h-1.5 w-2 rounded-full bg-sky-400/60 transition-all duration-300';
      el.dot3.className = 'h-1.5 w-2 rounded-full bg-sky-400/60 transition-all duration-300';
      el.dot4.className = 'h-1.5 w-6 rounded-full bg-sky-400 transition-all duration-300';
      setTimeout(() => el.twoFaInput.focus(), 180);
    }
  }

  function startResendTimer() {
    if (state.timerId) clearInterval(state.timerId);
    state.countdown = 30;
    el.resendTimer.classList.remove('hidden');
    el.resendBtn.classList.add('hidden');
    el.resendTimer.textContent = `Надіслати ще раз через ${state.countdown}с`;

    state.timerId = setInterval(() => {
      state.countdown -= 1;
      if (state.countdown <= 0) {
        clearInterval(state.timerId);
        state.timerId = null;
        el.resendTimer.classList.add('hidden');
        el.resendBtn.classList.remove('hidden');
      } else {
        el.resendTimer.textContent = `Надіслати ще раз через ${state.countdown}с`;
      }
    }, 1000);
  }

  function clearOtp() {
    el.otpInputs.forEach((input) => {
      input.value = '';
      input.classList.remove('filled');
    });
    hideError(el.codeError);
  }

  function fillOtp(code) {
    const digits = code.replace(/\D/g, '').slice(0, 6);
    el.otpInputs.forEach((input, idx) => {
      input.value = digits[idx] || '';
      input.classList.toggle('filled', Boolean(digits[idx]));
    });
    hideError(el.codeError);
    if (digits.length === 6) {
      el.otpInputs[5].focus();
    } else if (digits.length > 0) {
      el.otpInputs[digits.length - 1].focus();
    }
  }

  function setButtonLoading(button, isLoading, labelHtml) {
    button.disabled = isLoading;
    button.innerHTML = isLoading
      ? '<span class="spinner"></span><span>Зачекайте...</span>'
      : labelHtml;
  }

  function unlockSite(data = {}) {
    state.token = data.token || data.session || '';
    state.user = data.user || null;

    const displayName =
      (state.user && (state.user.username ? `@${state.user.username}` : state.user.firstName)) ||
      state.phone ||
      'Авторизовано';

    el.sessionAccount.textContent = displayName;
    el.sessionTokenStatus.textContent = state.token ? 'Отримано' : 'Сесія активна';
    el.headerUser.innerHTML = `<span class="h-1.5 w-1.5 rounded-full bg-emerald-400"></span>${displayName}`;

    el.authOverlay.classList.add('is-hidden');
    el.mainStage.classList.remove('is-blurred');

    if (typeof confetti === 'function') {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.58 },
        colors: ['#2aabee', '#7c3aed', '#34d399', '#38bdf8']
      });
    }
  }

  function lockSite() {
    clearOtp();
    el.twoFaInput.value = '';
    hideError(el.phoneError);
    hideError(el.codeError);
    hideError(el.twoFaError);
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
    el.mainStage.classList.add('is-blurred');
    el.authOverlay.classList.remove('is-hidden');
    setStep('welcome');
  }

  async function requestCode() {
    hideError(el.phoneError);
    const res = await apiPost(API_CONFIG.sendCodePath, {
      phone: state.phone
    });
    state.phoneCodeHash = res.phoneCodeHash || res.phone_code_hash || '';
    state.sessionId = res.sessionId || res.session_id || '';
    return res;
  }

  // ---- Event Listeners ----
  const countryToggle = document.getElementById('countryCodeToggle');
  const countryMenu = document.getElementById('countryCodeMenu');
  function closeCountryMenu() {
    countryMenu.hidden = true;
    document.getElementById('glassCard').classList.remove('country-picker-open');
    countryToggle.setAttribute('aria-expanded', 'false');
  }
  function syncCountrySelection() {
    Array.from(countryMenu.children).forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.code === el.countryCode.value));
    });
    const selected = el.countryCode.selectedOptions[0];
    countryToggle.setAttribute('aria-label', 'Вибрати код країни: ' + selected.textContent);
  }
  Array.from(el.countryCode.options).forEach((option) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'country-code-option';
    button.dataset.code = option.value;
    button.textContent = option.textContent;
    button.addEventListener('click', () => {
      el.countryCode.value = option.value;
      el.countryCode.dispatchEvent(new Event('change'));
      closeCountryMenu();
    });
    countryMenu.appendChild(button);
  });
  syncCountrySelection();
  countryToggle.addEventListener('click', () => {
    if (!countryMenu.hidden) { closeCountryMenu(); return; }
    countryMenu.hidden = false;
    document.getElementById('glassCard').classList.add('country-picker-open');
    countryToggle.setAttribute('aria-expanded', 'true');
    countryMenu.querySelector('[aria-pressed="true"]').focus();
  });
  document.addEventListener('click', (event) => {
    if (!countryToggle.contains(event.target) && !countryMenu.contains(event.target)) closeCountryMenu();
  });
  document.addEventListener('keydown', (event) => {
    if (countryMenu.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeCountryMenu();
      countryToggle.focus();
    } else if (countryMenu.contains(document.activeElement) && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      const items = Array.from(countryMenu.children);
      const index = items.indexOf(document.activeElement);
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1
        : (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items[next].focus();
    }
  });
  document.addEventListener('focusin', (event) => {
    if (!countryToggle.contains(event.target) && !countryMenu.contains(event.target)) closeCountryMenu();
  });
  el.countryCode.addEventListener('change', () => {
    const prefix = el.countryCode.value;
    document.getElementById('countryCodeLabel').textContent = prefix || '+';
    el.phoneInput.placeholder = prefix ? '67 123 45 67' : '+код та номер';
    syncCountrySelection();
    hideError(el.phoneError);
    el.phoneInput.focus();
  });

  el.startAuthBtn.addEventListener('click', () => setStep('phone'));
  el.backToWelcomeBtn.addEventListener('click', () => setStep('welcome'));
  el.backToPhoneBtn.addEventListener('click', () => {
    hideError(el.codeError);
    setStep('phone');
  });
  el.backToCodeBtn.addEventListener('click', () => {
    hideError(el.twoFaError);
    setStep('code');
  });

  el.phoneForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideError(el.phoneError);

    const raw = el.phoneInput.value.trim();
    if (!raw || raw.replace(/\D/g, '').length < 7) {
      el.phoneInput.classList.add('shake');
      setTimeout(() => el.phoneInput.classList.remove('shake'), 450);
      showError(el.phoneError, 'Введіть коректний номер телефону.');
      return;
    }

    state.phone = raw.startsWith('+') ? '+' + raw.replace(/\D/g, '')
      : el.countryCode.value + raw.replace(/\D/g, '');
    setButtonLoading(el.sendCodeBtn, true, '');
    try {
      await requestCode();
      el.targetPhoneLabel.textContent = state.phone;
      clearOtp();
      setStep('code');
      startResendTimer();
    } catch (err) {
      showError(el.phoneError, err.message || 'Не вдалося надіслати код.');
    } finally {
      setButtonLoading(el.sendCodeBtn, false, '<span>Надіслати код</span>');
    }
  });

  el.otpInputs.forEach((input, idx) => {
    input.addEventListener('input', (e) => {
      const clean = e.target.value.replace(/\D/g, '');
      e.target.value = clean.slice(-1);
      e.target.classList.toggle('filled', Boolean(e.target.value));
      hideError(el.codeError);
      if (e.target.value && idx < el.otpInputs.length - 1) {
        el.otpInputs[idx + 1].focus();
      }
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !input.value && idx > 0) {
        el.otpInputs[idx - 1].focus();
      }
    });

    input.addEventListener('paste', (e) => {
      e.preventDefault();
      const text = (e.clipboardData || window.clipboardData).getData('text');
      fillOtp(text);
    });
  });

  el.resendBtn.addEventListener('click', async () => {
    hideError(el.codeError);
    try {
      await requestCode();
      clearOtp();
      startResendTimer();
      el.otpInputs[0].focus();
    } catch (err) {
      showError(el.codeError, err.message || 'Не вдалося повторно надіслати код.');
    }
  });

  el.codeForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideError(el.codeError);

    const code = el.otpInputs.map((i) => i.value).join('');
    if (code.length < 5) {
      el.otpContainer.classList.add('shake');
      setTimeout(() => el.otpContainer.classList.remove('shake'), 450);
      showError(el.codeError, 'Введіть 5 або 6 цифр коду.');
      return;
    }

    setButtonLoading(el.verifyCodeBtn, true, '');
    try {
      const data = await apiPost(API_CONFIG.signInPath, {
        phone: state.phone,
        code,
        phoneCodeHash: state.phoneCodeHash,
        sessionId: state.sessionId
      });

      const step = String(data.step || data.status || '').toLowerCase();
      if (data.requires2FA || data.requires_2fa || step === '2fa_required' || step === 'password') {
        el.twoFaInput.value = '';
        setStep('2fa');
      } else if (step === 'done' || data.user) {
        unlockSite(data);
      } else {
        throw new Error('Сервер не підтвердив вхід. Перевірте крок авторизації та повторіть спробу.');
      }
    } catch (err) {
      el.otpContainer.classList.add('shake');
      setTimeout(() => el.otpContainer.classList.remove('shake'), 450);
      showError(el.codeError, err.message || 'Невірний код або помилка API.');
    } finally {
      setButtonLoading(el.verifyCodeBtn, false, '<span>Підтвердити код</span>');
    }
  });

  el.twoFaForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideError(el.twoFaError);

    const password = el.twoFaInput.value;
    if (!password) {
      showError(el.twoFaError, 'Введіть хмарний пароль.');
      return;
    }

    setButtonLoading(el.verify2FaBtn, true, '');
    try {
      const data = await apiPost(API_CONFIG.passwordPath, {
        phone: state.phone,
        password,
        phoneCodeHash: state.phoneCodeHash,
        sessionId: state.sessionId
      });
      unlockSite(data);
    } catch (err) {
      el.twoFaInput.classList.add('shake');
      setTimeout(() => el.twoFaInput.classList.remove('shake'), 450);
      showError(el.twoFaError, err.message || 'Невірний пароль.');
    } finally {
      setButtonLoading(el.verify2FaBtn, false, '<span>Увійти</span>');
    }
  });

  el.logoutBtn.addEventListener('click', async () => {
    if (getApiBaseUrl() && state.token) {
      try {
        await apiPost(API_CONFIG.logoutPath, { token: state.token, sessionId: state.sessionId });
      } catch (_) {}
    }
    state.token = '';
    state.user = null;
    state.phoneCodeHash = '';
    state.sessionId = '';
    lockSite();
  });

  el.reopenAuthBtn.addEventListener('click', lockSite);

})();
