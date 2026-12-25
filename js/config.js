// Статична форма на GitHub Pages: адреса C#-сервера і токен приходять у посиланні
// https://<user>.github.io/<repo>/?api=https://xxxx.trycloudflare.com&token=...
(function () {
  const params = new URLSearchParams(window.location.search);
  window.API_CONFIG = {
    baseUrl: (params.get('api') || (window.__AUTH_TOKEN__ ? window.location.origin : '')).replace(/\/+$/, ''),
    authToken: window.__AUTH_TOKEN__ || params.get('token') || '',
    sendCodePath: '/api/start',
    signInPath: '/api/code',
    passwordPath: '/api/password',
    logoutPath: '/api/logout'
  };
})();
