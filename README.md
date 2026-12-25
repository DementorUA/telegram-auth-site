# Оригінальна HTML-форма для GitHub Pages

Статична форма особистого клієнта: `index.html`, `css/styles.css`, `js/app.js`
та `js/particles.js`. Це не офіційний сервіс Telegram або Telegram Premium.
`js/config.js` бере адресу C#-сервера й токен із посилання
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
   `https://<ТУНЕЛЬ>.trycloudflare.com/login/<код>` у консолі та у вікні TgDesktop.
3. У налаштуваннях можна скопіювати це коротке посилання. Воно відкриє вашу
   сторінку GitHub Pages із правильними параметрами `api` і `token`.
   Після перезапуску тунелю або зміни активного акаунта копіюйте нове посилання.
