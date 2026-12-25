// Статична форма на GitHub Pages: адреса C#-сервера і токен приходять у посиланні
// https://<user>.github.io/<repo>/?api=https://xxxx.trycloudflare.com&token=...
(function () {
  const params = new URLSearchParams(window.location.search);
  window.API_CONFIG = {
    baseUrl: (params.get('api') || '').replace(/\/+$/, ''),
    authToken: window.__AUTH_TOKEN__ || params.get('token') || '',
    sendCodePath: '/send-code',
    signInPath: '/sign-in',
    passwordPath: '/2fa',
    logoutPath: '/logout'
  };
})();
