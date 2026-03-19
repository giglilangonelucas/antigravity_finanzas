// TERMINAL_CORE - Mock Data
// Datos limpios para empezar desde cero

const MOCK_DATA = {
  balances: {
    usd: 0,
    ars: 0,
    usdt: 0
  },

  budgets: {
    monthly_limit: 0,
    spent_this_month: 0,
    categories: {
      food:      { limit: 0, spent: 0, color: '#0033FF' },
      tech:      { limit: 0, spent: 0, color: '#BCC3FF' },
      lifestyle: { limit: 0, spent: 0, color: '#1DFF38' },
      services:  { limit: 0, spent: 0, color: '#FF3333' },
      fixed:     { limit: 0, spent: 0, color: '#FFB4AC' },
      income:    { limit: 0, spent: 0, color: '#00E62D' }
    }
  },

  transactions: [],

  cards: [],

  exchange_log: [],

  chat_history: [
    {
      role: 'assistant',
      text: 'TERMINAL_CORE ONLINE. Sistema listo. Podés decirme cosas como:\n• "Gasté 1000 ARS en comida"\n• "Cobré 80000 de sueldo"\n• "¿Cuánto gasté este mes?"\n• "Convertí 100 USD a pesos"\n• "Log 3 cuotas de 5000 por notebook"',
      timestamp: new Date().toISOString()
    }
  ]
};

if (typeof module !== 'undefined') {
  module.exports = MOCK_DATA;
}
