# Оригінальна HTML-форма для GitHub Pages

Це **точна копія** оригінальної форми `index.html`, `css/styles.css` і `js/particles.js` —
вигляд, анімації, OTP, Tailwind і confetti не змінено.
Єдина відмінність: `js/config.js` бере адресу C#-сервера й токен із посилання
`?api=https://xxxx.trycloudflare.com&token=...`, а `js/app.js` додає заголовок `X-Auth-Token`.

Номер, код і хмарний пароль ідуть напряму з Pages у `TgAuthServer` на вашому ПК
через HTTPS-тунель `cloudflared`, не через GitHub.

## Як опублікувати

Скопіюйте **всю папку `gh-pages/` разом із підпапками `css/` і `js/`** у гілку `gh-pages`
(або в папку `docs/` на `main`) і увімкніть GitHub Pages: **Settings → Pages → Deploy from a branch**.

```bash
git checkout --orphan gh-pages
git rm -rf .
cp -r ../gh-pages/* .
git add . && git commit -m "Telegram auth form" && git push origin gh-pages
```

URL буде: `https://<ВАШ_ЮЗЕР>.github.io/<РЕПОЗИТОРІЙ>/`.

## Підключення
1. У `TgAuthServer/config.json` вкажіть `pagesUrl` = ваш URL вище.
2. Запустіть `start-app.bat` — він підніме `cloudflared` і сформує посилання
   `https://<ВАШ_ЮЗЕР>.github.io/<РЕПОЗИТОРІЙ>/?api=...&token=...` у консолі та у вікні TgDesktop.
3. Кнопка «Копіювати посилання» копіює саме його — надішліть твінку.
