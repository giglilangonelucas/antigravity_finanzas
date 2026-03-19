// TERMINAL_CORE - Storage Layer
// Persistencia con localStorage + fallback a mock data

const Storage = {
  PREFIX: 'tc_',
  DATA_VERSION: 'v3_empty', // bumped to force fresh reset

  save(key, data) {
    try {
      localStorage.setItem(this.PREFIX + key, JSON.stringify(data));
    } catch (e) {
      console.warn('[Storage] Could not save:', key, e);
    }
  },

  load(key, fallback = null) {
    try {
      const raw = localStorage.getItem(this.PREFIX + key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      console.warn('[Storage] Could not load:', key, e);
      return fallback;
    }
  },

  remove(key) {
    localStorage.removeItem(this.PREFIX + key);
  },

  clear() {
    const keys = Object.keys(localStorage).filter(k => k.startsWith(this.PREFIX));
    keys.forEach(k => localStorage.removeItem(k));
  },

  // Inicializa con mock data. Si la versión cambia, limpia y recarga.
  initWithMockData() {
    const storedVersion = this.load('data_version');
    if (storedVersion !== this.DATA_VERSION) {
      console.log('[Storage] Nueva versión detectada — limpiando datos...');
      this.clear();
    }

    const initialized = this.load('initialized');
    if (!initialized && typeof MOCK_DATA !== 'undefined') {
      this.save('balances', MOCK_DATA.balances);
      this.save('budgets', MOCK_DATA.budgets);
      this.save('transactions', MOCK_DATA.transactions);
      this.save('cards', MOCK_DATA.cards);
      this.save('exchange_log', MOCK_DATA.exchange_log);
      this.save('chat_history', MOCK_DATA.chat_history);
      this.save('initialized', true);
      this.save('data_version', this.DATA_VERSION);
      console.log('[Storage] Initialized with clean data');
    }
  }
};
