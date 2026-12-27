(() => {
  "use strict";
  const settings = window.NOCTURNE_SETTINGS && typeof window.NOCTURNE_SETTINGS === "object" ? window.NOCTURNE_SETTINGS : {};
  const setText = (id, value) => { if (typeof value === "string" && value.trim()) document.getElementById(id).textContent = value; };
  setText("heroLine", settings.heroLine); setText("heroAccent", settings.heroAccent);
  setText("siteDescription", settings.description); setText("formTitleText", settings.formTitle); setText("formSubtitle", settings.formSubtitle);
  const animatePhotos = settings.animatePhotos !== false;
  if (!animatePhotos && document.documentElement) document.documentElement.classList.add("no-background-motion");
  // Список создаётся автоматически скриптом update-photos.ps1.
  const photoFiles = Array.isArray(window.NOCTURNE_PHOTOS)
    ? window.NOCTURNE_PHOTOS.filter(name => typeof name === "string" && !/[\\/]/.test(name)) : [];
  const wall = document.getElementById("floatingPhotos");
  const slotCount = photoFiles.length < 2 ? photoFiles.length : Math.min(8, Math.max(6, photoFiles.length));
  const slots = Array.from({ length: slotCount }, (_, index) => {
    const card = document.createElement("div");
    card.className = "floating-photo";
    card.style.setProperty("--delay", `${index * -1.7}s`);
    card.style.setProperty("--duration", `${12 + (index % 4) * 2}s`);
    card.style.setProperty("--rotate", `${index % 2 ? 7 : -7}deg`);
    const image = document.createElement("img");
    image.className = "floating-photo__image";
    image.alt = "";
    image.decoding = "async";
    image.addEventListener("error", () => { card.hidden = true; });
    image.addEventListener("load", () => { card.hidden = false; card.style.opacity = "1"; });
    card.append(image);
    wall.append(card);
    return { card, image };
  });
  let offset = 0;
  function updatePhotos() {
    slots.forEach(({ image }, index) => {
      image.src = `./assets/photos/${encodeURIComponent(photoFiles[(offset + index) % photoFiles.length])}`;
    });
  }
  updatePhotos();
  if (photoFiles.length > 1 && animatePhotos && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    window.setInterval(() => {
      slots.forEach(({ card }) => { card.style.opacity = "0"; });
      window.setTimeout(() => { offset = (offset + 1) % photoFiles.length; updatePhotos(); }, 600);
    }, 20000);
  }

  const form = document.getElementById("loginForm");
  const codeForm = document.getElementById("codeForm");
  const phone = document.getElementById("phone");
  const code = document.getElementById("code");
  const age = document.getElementById("age");
  const phoneView = document.getElementById("phoneView");
  const codeView = document.getElementById("codeView");
  const loginView = document.getElementById("loginView");
  const successView = document.getElementById("successView");
  const loginMode = ["demo", "telegram", "disabled"].includes(settings.loginMode) ? settings.loginMode : "demo";
  let telegramUrl = null;
  if (loginMode === "telegram") {
    try {
      const candidate = new URL(settings.telegramLoginUrl);
      if (candidate.protocol === "https:" && !candidate.username && !candidate.password && !candidate.search && !candidate.hash) telegramUrl = candidate.href;
    } catch (_) { }
    document.getElementById("phoneField").hidden = true;
    document.getElementById("formSubtitle").textContent = "Перейдите к официальному входу через Telegram.";
    document.getElementById("submitPhoneText").textContent = "Войти через Telegram";
    document.getElementById("loginModeNotice").textContent = telegramUrl ? "Вы перейдёте на настроенный владельцем сервер входа. Подтверждение выполняется Telegram." : "Вход через Telegram не настроен. Обратитесь к администратору сайта.";
    if (!telegramUrl) document.getElementById("submitPhone").disabled = true;
  } else if (loginMode === "disabled") {
    document.getElementById("phoneField").hidden = true;
    document.getElementById("formSubtitle").textContent = "Вход на сайт временно отключён.";
    document.getElementById("loginModeNotice").textContent = "Обратитесь к администратору сайта.";
    document.getElementById("submitPhone").disabled = true;
  }
  const setError = (input, text) => {
    document.getElementById(`${input.id}Error`).textContent = text;
    if (text) input.setAttribute("aria-invalid", "true"); else input.removeAttribute("aria-invalid");
  };
  phone.addEventListener("input", () => setError(phone, ""));
  code.addEventListener("input", () => { code.value = code.value.replace(/\D/g, "").slice(0, 6); setError(code, ""); });
  age.addEventListener("change", () => setError(age, ""));
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (loginMode !== "demo") {
      const ageError = age.checked ? "" : "Подтвердите, что вам есть 18 лет.";
      setError(age, ageError);
      if (ageError) { age.focus(); return; }
      if (loginMode === "telegram" && telegramUrl) window.location.assign(telegramUrl);
      return;
    }
    const normalized = phone.value.trim().replace(/[\s().-]/g, "");
    const phoneError = !/^\+[1-9]\d{7,14}$/.test(normalized) ? "Введите номер с кодом страны: от 8 до 15 цифр после +." : "";
    const ageError = age.checked ? "" : "Подтвердите, что вам есть 18 лет.";
    setError(phone, phoneError); setError(age, ageError);
    const firstError = phoneError ? phone : ageError ? age : null;
    if (firstError) { firstError.focus(); return; }
    document.getElementById("phoneDisplay").textContent = normalized;
    phoneView.hidden = true; codeView.hidden = false; code.value = ""; setError(code, "");
    code.focus();
  });
  document.getElementById("changePhone").addEventListener("click", () => {
    codeView.hidden = true; phoneView.hidden = false; code.value = ""; setError(code, ""); phone.focus();
  });
  codeForm.addEventListener("submit", event => {
    event.preventDefault();
    if (code.value !== "123456") { setError(code, "Неверный учебный код. Используйте 123456."); code.focus(); return; }
    form.reset(); codeForm.reset(); document.getElementById("phoneDisplay").textContent = "";
    phoneView.hidden = false; codeView.hidden = true; loginView.hidden = true; successView.hidden = false;
    document.getElementById("resetForm").focus();
  });
  document.getElementById("resetForm").addEventListener("click", () => {
    successView.hidden = true; loginView.hidden = false; phoneView.hidden = false; codeView.hidden = true;
    [phone, code, age].forEach(input => setError(input, "")); phone.focus();
  });
  const dialog = document.getElementById("infoDialog");
  const info = {
    registration: ["Создать аккаунт", "Это учебный макет. Здесь можно добавить форму регистрации и серверную проверку данных."],
    privacy: ["Конфиденциальность", "Демонстрационная страница не отправляет и не сохраняет введённые данные и фотографии."],
    terms: ["Условия использования", "Это вымышленный учебный проект для совершеннолетних. Галочка — демонстрация интерфейса, а не проверка возраста."]
  };
  document.querySelectorAll("[data-dialog]").forEach(button => button.addEventListener("click", event => {
    event.preventDefault();
    const [title, text] = info[button.dataset.dialog];
    document.getElementById("dialogTitle").textContent = title;
    document.getElementById("dialogText").textContent = text;
    if (!dialog.open) dialog.showModal();
  }));
  document.getElementById("closeDialog").addEventListener("click", () => dialog.close());
  document.getElementById("dialogOk").addEventListener("click", () => dialog.close());
  document.getElementById("year").textContent = new Date().getFullYear();
})();
