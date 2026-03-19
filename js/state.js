// TERMINAL_CORE - State Management
// Estado global compartido con sistema de eventos

const State = {
  _data: {},
  _listeners: {},

  // Inicializa el estado desde localStorage
  init() {
    Storage.initWithMockData();
    this._data = {
      balances: Storage.load('balances', {}),
      budgets: Storage.load('budgets', {}),
      transactions: Storage.load('transactions', []),
      cards: Storage.load('cards', []),
      exchange_log: Storage.load('exchange_log', []),
      chat_history: Storage.load('chat_history', []),
      exchange_rates: {
        blue: { buy: 1215, sell: 1235 },
        oficial: { buy: 922.50, sell: 962.50 },
        cripto: { buy: 1244.12, sell: 1248.88 },
        lastUpdate: null
      }
    };
  },

  // Obtiene un valor del estado
  get(key) {
    return this._data[key];
  },

  // Actualiza un valor y notifica listeners
  set(key, value) {
    this._data[key] = value;
    Storage.save(key, value);
    this._notify(key, value);
  },

  // Suscribe un listener a cambios de una clave
  on(key, callback) {
    if (!this._listeners[key]) this._listeners[key] = [];
    this._listeners[key].push(callback);
  },

  // Desuscribe un listener
  off(key, callback) {
    if (!this._listeners[key]) return;
    this._listeners[key] = this._listeners[key].filter(cb => cb !== callback);
  },

  _notify(key, value) {
    if (this._listeners[key]) {
      this._listeners[key].forEach(cb => cb(value));
    }
    // Notificar también el wildcard '*'
    if (this._listeners['*']) {
      this._listeners['*'].forEach(cb => cb(key, value));
    }
  },

  // === Helpers de dominio ===

  addTransaction(tx) {
    const txs = this.get('transactions') || [];
    const newTx = {
      id: 'tx' + Date.now(),
      date: new Date().toISOString(),
      status: 'completed',
      card_id: null,
      ...tx
    };
    const updated = [newTx, ...txs];
    this.set('transactions', updated);
    this._updateBalanceFromTransaction(newTx);
    return newTx;
  },

  _updateBalanceFromTransaction(tx) {
    const balances = { ...this.get('balances') };
    const currency = (tx.currency || 'USD').toLowerCase();
    if (currency === 'usd') balances.usd += tx.amount;
    else if (currency === 'ars') balances.ars += tx.amount;
    else if (currency === 'usdt') balances.usdt += tx.amount;
    this.set('balances', balances);
  },

  getNetWorth(rates) {
    const balances = this.get('balances');
    const r = rates || this.get('exchange_rates');
    const blueRate = r?.blue?.sell || 1235;
    // Net worth en USD
    const usd = balances.usd || 0;
    const arsInUsd = (balances.ars || 0) / blueRate;
    const usdt = balances.usdt || 0;
    return usd + arsInUsd + usdt;
  },

  getMonthlyStats() {
    const txs = this.get('transactions') || [];
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const thisMonth = txs.filter(tx => new Date(tx.date) >= monthStart);
    const income = thisMonth.filter(tx => tx.amount > 0).reduce((s, tx) => s + tx.amount, 0);
    const expenses = thisMonth.filter(tx => tx.amount < 0).reduce((s, tx) => s + Math.abs(tx.amount), 0);

    return { income, expenses, net: income - expenses };
  },

  getExpensesByCategory() {
    const txs = this.get('transactions') || [];
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const thisMonth = txs.filter(tx => new Date(tx.date) >= monthStart && tx.amount < 0);

    const byCategory = {};
    thisMonth.forEach(tx => {
      const cat = tx.category || 'other';
      byCategory[cat] = (byCategory[cat] || 0) + Math.abs(tx.amount);
    });
    return byCategory;
  },

  addCard(card) {
    const cards = [...(this.get('cards') || [])];
    const newCard = { id: 'card' + Date.now(), installments: [], status: 'active', ...card };
    cards.push(newCard);
    this.set('cards', cards);
    return newCard;
  },

  addExchangeLog(entry) {
    const log = [...(this.get('exchange_log') || [])];
    const newEntry = { id: 'ex' + Date.now(), date: new Date().toISOString(), tx_id: Math.random().toString(36).substr(2,8).toUpperCase(), ...entry };
    log.unshift(newEntry);
    this.set('exchange_log', log);
    return newEntry;
  },

  addChatMessage(message) {
    const history = [...(this.get('chat_history') || [])];
    const msg = { timestamp: new Date().toISOString(), ...message };
    history.push(msg);
    this.set('chat_history', history);
    return msg;
  }
};
