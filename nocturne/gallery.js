(() => {
  "use strict";
  // Локальные файлы берём из того же автоматически создаваемого списка, что и фон.
  const photos = [...new Set((Array.isArray(window.NOCTURNE_PHOTOS) ? window.NOCTURNE_PHOTOS : [])
    .filter(name => typeof name === "string" && name.length > 0 && !/[\\/]/.test(name)))];
  const favorites = new Set();
  const unavailable = new Set();
  const el = id => document.getElementById(id);
  const landing = el("landing"), catalog = el("catalog"), grid = el("photoGrid");
  const allButton = el("allPhotos"), favoritesButton = el("favoritePhotos");
  const viewer = el("photoDialog"), large = el("largePhoto");
  let filter = "all", current = null;
  const imageUrl = name => `./assets/photos/${encodeURIComponent(name)}`;
  const available = () => photos.filter(name => !unavailable.has(name));
  const visible = () => available().filter(name => filter === "all" || favorites.has(name));
  const labelFor = name => `Фото ${String(photos.indexOf(name) + 1).padStart(2, "0")}`;

  function updateFavoriteButton(button, name, longLabel = false) {
    const selected = favorites.has(name);
    button.setAttribute("aria-pressed", String(selected));
    button.setAttribute("aria-label", `${selected ? "Убрать из избранного" : "Добавить в избранное"}: ${labelFor(name)}`);
    button.textContent = longLabel ? (selected ? "♥ В избранном" : "♡ В избранное") : (selected ? "♥" : "♡");
    button.classList.toggle("is-favorite", selected);
  }

  function updateViewer() {
    const list = visible();
    if (!viewer.open) return;
    if (!list.length) { viewer.close(); current = null; return; }
    if (!list.includes(current)) current = list[0];
    const index = list.indexOf(current);
    large.src = imageUrl(current); large.alt = labelFor(current);
    el("photoDialogTitle").textContent = labelFor(current);
    el("photoPosition").textContent = `${index + 1} / ${list.length}`;
    el("previousPhoto").disabled = el("nextPhoto").disabled = list.length < 2;
    updateFavoriteButton(el("favoriteCurrent"), current, true);
  }

  function render() {
    const list = visible();
    el("photoCount").textContent = String(available().length);
    el("favoriteCount").textContent = String(available().filter(name => favorites.has(name)).length);
    allButton.classList.toggle("is-active", filter === "all");
    favoritesButton.classList.toggle("is-active", filter === "favorites");
    allButton.setAttribute("aria-pressed", String(filter === "all"));
    favoritesButton.setAttribute("aria-pressed", String(filter === "favorites"));
    el("galleryStatus").textContent = `${filter === "all" ? "Все фотографии" : "Избранное"}: ${list.length}`;
    grid.replaceChildren();
    el("galleryEmpty").hidden = list.length !== 0;
    if (!list.length) {
      el("galleryEmptyTitle").textContent = filter === "favorites" ? "Здесь пока пусто" : "Фотографий пока нет";
      el("galleryEmptyText").textContent = filter === "favorites" ? "Нажмите на сердечко у фотографии, чтобы добавить её сюда." : "Добавьте изображения в папку assets/photos и заново откройте сайт.";
    }
    list.forEach(name => {
      const card = document.createElement("article"); card.className = "photo-card";
      const open = document.createElement("button"); open.type = "button"; open.className = "photo-card__image";
      open.setAttribute("aria-label", `Открыть ${labelFor(name)}`);
      const image = document.createElement("img"); image.alt = ""; image.loading = "lazy"; image.decoding = "async";
      image.addEventListener("error", () => { if (!unavailable.has(name)) { unavailable.add(name); render(); updateViewer(); } }, { once: true });
      image.src = imageUrl(name);
      const overlay = document.createElement("span"); overlay.className = "photo-card__open"; overlay.textContent = "СМОТРЕТЬ ↗";
      open.append(image, overlay);
      open.addEventListener("click", () => { current = name; viewer.showModal(); updateViewer(); });
      const info = document.createElement("div"); info.className = "photo-card__info";
      const caption = document.createElement("div");
      const title = document.createElement("strong"); title.textContent = labelFor(name);
      const sub = document.createElement("span"); sub.textContent = "ЛИЧНАЯ КОЛЛЕКЦИЯ";
      caption.append(title, sub);
      const heart = document.createElement("button"); heart.type = "button"; heart.className = "photo-card__favorite";
      updateFavoriteButton(heart, name);
      heart.addEventListener("click", () => { toggleFavorite(name); if (filter === "all") { const buttons = grid.querySelectorAll(".photo-card__favorite"); const index = visible().indexOf(name); if (index >= 0) buttons[index]?.focus(); } else favoritesButton.focus(); });
      info.append(caption, heart); card.append(open, info); grid.append(card);
    });
  }

  function toggleFavorite(name) {
    if (favorites.has(name)) favorites.delete(name); else favorites.add(name);
    render(); updateViewer();
  }
  function changeFilter(next) { filter = next; render(); }
  function move(delta) {
    const list = visible(); if (!list.length) return;
    const index = list.indexOf(current); current = list[(index + delta + list.length) % list.length]; updateViewer();
  }

  el("openGallery").addEventListener("click", () => {
    // Галерея доступна только после прохождения демонстрационного сценария на странице.
    if (el("successView").hidden) return;
    landing.hidden = true; catalog.hidden = false; el("leaveGallery").hidden = false;
    filter = "all"; render(); allButton.focus(); window.scrollTo(0, 0);
  });
  el("leaveGallery").addEventListener("click", () => {
    if (viewer.open) viewer.close(); current = null; favorites.clear(); filter = "all";
    catalog.hidden = true; landing.hidden = false; el("leaveGallery").hidden = true;
    el("resetForm").click(); window.scrollTo(0, 0);
  });
  allButton.addEventListener("click", () => changeFilter("all"));
  favoritesButton.addEventListener("click", () => changeFilter("favorites"));
  el("closePhoto").addEventListener("click", () => viewer.close());
  el("previousPhoto").addEventListener("click", () => move(-1));
  el("nextPhoto").addEventListener("click", () => move(1));
  el("favoriteCurrent").addEventListener("click", () => { if (current !== null) toggleFavorite(current); });
  viewer.addEventListener("close", () => { current = null; large.removeAttribute("src"); });
  large.addEventListener("error", () => { if (current !== null && !unavailable.has(current)) { unavailable.add(current); render(); updateViewer(); } });
  document.addEventListener("keydown", event => {
    if (!viewer.open) return;
    if (event.key === "ArrowLeft") { event.preventDefault(); move(-1); }
    if (event.key === "ArrowRight") { event.preventDefault(); move(1); }
  });
})();
