// TERMINAL_CORE - API Layer
// Cotizaciones y servicios externos

const API = {
  BLUELYTICS_URL: 'https://api.bluelytics.com.ar/v2/latest',
  _lastFetch: null,
  _cacheDuration: 5 * 60 * 1000, // 5 minutos

  async fetchExchangeRates() {
    const now = Date.now();
    // Usar caché si es reciente
    if (this._lastFetch && (now - this._lastFetch) < this._cacheDuration) {
      return State.get('exchange_rates');
    }

    try {
      const res = await fetch(this.BLUELYTICS_URL);
      if (!res.ok) throw new Error('API error: ' + res.status);
      const data = await res.json();

      const rates = {
        blue: {
          buy: data.blue?.value_buy || 1215,
          sell: data.blue?.value_sell || 1235
        },
        oficial: {
          buy: data.oficial?.value_buy || 922.50,
          sell: data.oficial?.value_sell || 962.50
        },
        cripto: {
          // Bluelytics no tiene cripto, estimado como blue + 1%
          buy: (data.blue?.value_buy || 1215) * 1.024,
          sell: (data.blue?.value_sell || 1235) * 1.011
        },
        lastUpdate: new Date().toISOString()
      };

      State.set('exchange_rates', rates);
      this._lastFetch = now;
      return rates;

    } catch (err) {
      console.warn('[API] Could not fetch rates, using cached/default:', err.message);
      return State.get('exchange_rates');
    }
  },

  convert(amount, from, to, rates) {
    const r = rates || State.get('exchange_rates');
    const blueRate = r?.blue?.sell || 1235;
    const oficialRate = r?.oficial?.sell || 962.50;
    const criptoRate = r?.cripto?.sell || 1248.88;

    // Normalizar a USD primero
    let inUsd;
    switch(from.toUpperCase()) {
      case 'USD':  inUsd = amount; break;
      case 'ARS':  inUsd = amount / blueRate; break;
      case 'USDT': inUsd = amount; break;
      case 'ARS_OFICIAL': inUsd = amount / oficialRate; break;
      default: inUsd = amount;
    }

    // Convertir a destino
    switch(to.toUpperCase()) {
      case 'USD':  return inUsd;
      case 'ARS':  return inUsd * blueRate;
      case 'USDT': return inUsd;
      case 'ARS_OFICIAL': return inUsd * oficialRate;
      default: return inUsd;
    }
  }
};
