// TERMINAL_CORE - Router
// Hash-based SPA router

const Router = {
  routes: {},
  currentRoute: null,

  define(routes) {
    this.routes = routes;
  },

  init() {
    window.addEventListener('hashchange', () => this._handleRoute());
    window.addEventListener('load', () => this._handleRoute());
  },

  navigate(path) {
    window.location.hash = path;
  },

  _handleRoute() {
    const hash = window.location.hash.replace('#', '') || 'dashboard';
    const route = this.routes[hash];

    if (!route) {
      this._handleRoute('dashboard');
      return;
    }

    // Ocultar chat input si no estamos en chat
    if (hash !== 'chat') {
      const bar = document.getElementById('chat-input-bar');
      if (bar) bar.style.display = 'none';
    }

    // Actualizar nav activo
    document.querySelectorAll('.nav-item').forEach(el => {
      el.classList.toggle('active', el.dataset.route === hash);
    });

    // Cargar la vista
    const container = document.getElementById('app-view');
    if (container && route.template) {
      container.innerHTML = route.template();
      if (route.onMount) route.onMount();
    }

    this.currentRoute = hash;
  }
};
