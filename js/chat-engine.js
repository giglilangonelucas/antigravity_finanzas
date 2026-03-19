// TERMINAL_CORE - Chat Engine
// Parser de lenguaje natural para comandos financieros

const ChatEngine = {
  // Patrones para parsear comandos
  patterns: [
    // Gastos: "gasté/gaste/pagué X moneda en categoría"
    {
      regex: /gast[eé]\s+([\d.,]+)\s*(ars|pesos?|usd|d[oó]lares?|usdt)?\s*(?:en\s+(.+))?/i,
      handler: (m) => ({ action: 'expense', amount: parseFloat(m[1].replace(',','.')), currency: parseCurrency(m[2]), category: parseCategory(m[3]) })
    },
    // Pagué: "pagué X por algo"
    {
      regex: /pagu[eé]\s+([\d.,]+)\s*(ars|pesos?|usd|d[oó]lares?|usdt)?\s*(?:(?:por|en)\s+(.+))?/i,
      handler: (m) => ({ action: 'expense', amount: parseFloat(m[1].replace(',','.')), currency: parseCurrency(m[2]), category: parseCategory(m[3]) })
    },
    // Cobré / Ingresos: "cobré/recibí/ingresé X"
    {
      regex: /(?:cobr[eé]|recib[ií]|ingres[eé]|deposit[eé])\s+([\d.,]+)\s*(ars|pesos?|usd|d[oó]lares?|usdt)?(?:\s+(?:de\s+)?(.+))?/i,
      handler: (m) => ({ action: 'income', amount: parseFloat(m[1].replace(',','.')), currency: parseCurrency(m[2]), description: m[3] || 'Ingreso' })
    },
    // Cuotas: "log X cuotas de Y por algo"
    {
      regex: /(?:log\s+)?(\d+)\s*cuotas?\s+(?:de\s+)?([\d.,]+)\s*(ars|pesos?|usd)?\s*(?:(?:por|para)\s+(.+))?/i,
      handler: (m) => ({ action: 'installment', count: parseInt(m[1]), amount: parseFloat(m[2].replace(',','.')), currency: parseCurrency(m[3]), description: m[4] || 'Cuota' })
    },
    // Consulta de saldo
    {
      regex: /(?:cu[aá]nto\s+tengo|mi\s+saldo|saldo\s+actual|balance)/i,
      handler: () => ({ action: 'query_balance' })
    },
    // Consulta de gastos del mes
    {
      regex: /cu[aá]nto\s+gast[eé]\s*(?:este\s+mes)?(?:\s+en\s+(.+))?/i,
      handler: (m) => ({ action: 'query_expenses', category: parseCategory(m[1]) })
    },
    // Conversión: "convertí X USD a ARS" / "cuánto vale X USD en pesos"
    {
      regex: /(?:convert[ií]\s+|cu[aá]nto\s+vale\s+)([\d.,]+)\s*(ars|pesos?|usd|d[oó]lares?|usdt)\s+(?:a|en)\s+(ars|pesos?|usd|d[oó]lares?|usdt)/i,
      handler: (m) => ({ action: 'convert', amount: parseFloat(m[1].replace(',','.')), from: parseCurrency(m[2]), to: parseCurrency(m[3]) })
    },
    // Cotización
    {
      regex: /(?:cotizaci[oó]n|precio|valor)\s+(?:del\s+)?d[oó]lar/i,
      handler: () => ({ action: 'query_rates' })
    },
    // Ayuda
    {
      regex: /(?:ayuda|help|comandos|qu[eé]\s+pod[eé]s)/i,
      handler: () => ({ action: 'help' })
    }
  ],

  parse(text) {
    const t = text.trim();
    for (const pattern of this.patterns) {
      const match = t.match(pattern.regex);
      if (match) {
        return pattern.handler(match);
      }
    }
    return null;
  },

  async process(text) {
    const cmd = this.parse(text);
    if (!cmd) {
      return {
        success: false,
        text: `⚠ No entendí el comando. Intentá con algo como:\n• "Gasté 500 ARS en comida"\n• "Cobré 100 USD de freelance"\n• "Cuánto gasté este mes"\n• "Convertí 200 USD a pesos"`
      };
    }

    switch (cmd.action) {
      case 'expense': {
        const tx = State.addTransaction({
          description: cmd.category ? cmd.category.toUpperCase() + ' (chat)' : 'GASTO (chat)',
          category: cmd.category || 'other',
          amount: -Math.abs(cmd.amount),
          currency: cmd.currency || 'USD'
        });
        const balances = State.get('balances');
        const curr = (cmd.currency || 'USD').toLowerCase();
        const bal = curr === 'ars' ? balances.ars : curr === 'usdt' ? balances.usdt : balances.usd;
        return {
          success: true,
          text: `✓ Registrado: -${cmd.amount.toLocaleString('es-AR')} ${cmd.currency || 'USD'} en "${cmd.category || 'otros'}"\n` +
                `Saldo ${cmd.currency || 'USD'}: ${bal.toLocaleString('es-AR', {minimumFractionDigits: 2})}`
        };
      }

      case 'income': {
        State.addTransaction({
          description: (cmd.description || 'INGRESO').toUpperCase() + ' (chat)',
          category: 'income',
          amount: Math.abs(cmd.amount),
          currency: cmd.currency || 'USD'
        });
        const balances = State.get('balances');
        const curr = (cmd.currency || 'USD').toLowerCase();
        const bal = curr === 'ars' ? balances.ars : curr === 'usdt' ? balances.usdt : balances.usd;
        return {
          success: true,
          text: `✓ Ingreso registrado: +${cmd.amount.toLocaleString('es-AR')} ${cmd.currency || 'USD'}\n` +
                `Saldo ${cmd.currency || 'USD'}: ${bal.toLocaleString('es-AR', {minimumFractionDigits: 2})}`
        };
      }

      case 'installment': {
        const card = State.get('cards')?.[0];
        for (let i = 1; i <= cmd.count; i++) {
          const dueDate = new Date();
          dueDate.setMonth(dueDate.getMonth() + i);
          State.addTransaction({
            description: `${(cmd.description || 'CUOTA').toUpperCase()} (${i}/${cmd.count})`,
            category: 'tech',
            amount: -cmd.amount,
            currency: cmd.currency || 'ARS',
            status: 'pending',
            card_id: card?.id || null
          });
        }
        return {
          success: true,
          text: `✓ Plan de cuotas creado: ${cmd.count} cuotas de ${cmd.amount.toLocaleString('es-AR')} ${cmd.currency || 'ARS'}\n` +
                `Descripción: ${cmd.description || 'Sin descripción'}\n` +
                `Total: ${(cmd.count * cmd.amount).toLocaleString('es-AR')} ${cmd.currency || 'ARS'}`
        };
      }

      case 'query_balance': {
        const bal = State.get('balances');
        const rates = State.get('exchange_rates');
        const netWorth = State.getNetWorth(rates);
        return {
          success: true,
          text: `BALANCES ACTUALES:\n` +
                `• USD: $${bal.usd.toLocaleString('es-AR', {minimumFractionDigits: 2})}\n` +
                `• ARS: $${bal.ars.toLocaleString('es-AR', {minimumFractionDigits: 0})}\n` +
                `• USDT: $${bal.usdt.toLocaleString('es-AR', {minimumFractionDigits: 2})}\n` +
                `• Patrimonio neto: ~$${netWorth.toLocaleString('es-AR', {minimumFractionDigits: 2})} USD`
        };
      }

      case 'query_expenses': {
        const stats = State.getMonthlyStats();
        const byCategory = State.getExpensesByCategory();
        let text = `GASTOS DEL MES:\n• Total: $${stats.expenses.toLocaleString('es-AR', {minimumFractionDigits: 2})} USD\n• Ingresos: $${stats.income.toLocaleString('es-AR', {minimumFractionDigits: 2})} USD`;
        if (cmd.category && byCategory[cmd.category]) {
          text += `\n• En ${cmd.category}: $${byCategory[cmd.category].toLocaleString('es-AR', {minimumFractionDigits: 2})} USD`;
        } else if (!cmd.category) {
          const cats = Object.entries(byCategory).sort((a,b) => b[1]-a[1]).slice(0, 3);
          if (cats.length) text += `\nTop categorías:\n` + cats.map(([k,v]) => `  • ${k}: $${v.toFixed(2)}`).join('\n');
        }
        return { success: true, text };
      }

      case 'convert': {
        try {
          const rates = await API.fetchExchangeRates();
          const result = API.convert(cmd.amount, cmd.from, cmd.to, rates);
          const blueRate = rates?.blue?.sell || 1235;
          return {
            success: true,
            text: `CONVERSIÓN:\n${cmd.amount.toLocaleString('es-AR')} ${cmd.from} = ${result.toLocaleString('es-AR', {minimumFractionDigits: 2})} ${cmd.to}\nTasa (Blue): $${blueRate}`
          };
        } catch (e) {
          return { success: false, text: 'No se pudo obtener la cotización en este momento.' };
        }
      }

      case 'query_rates': {
        try {
          const rates = await API.fetchExchangeRates();
          return {
            success: true,
            text: `COTIZACIONES:\n` +
                  `• Dólar Blue: Compra $${rates.blue.buy} / Venta $${rates.blue.sell}\n` +
                  `• Dólar Oficial: Compra $${rates.oficial.buy} / Venta $${rates.oficial.sell}\n` +
                  `• Dólar Cripto: Compra $${rates.cripto.buy.toFixed(2)} / Venta $${rates.cripto.sell.toFixed(2)}\n` +
                  `Actualizado: ${rates.lastUpdate ? new Date(rates.lastUpdate).toLocaleTimeString('es-AR') : 'sin datos'}`
          };
        } catch (e) {
          return { success: false, text: 'No se pudo obtener la cotización.' };
        }
      }

      case 'help': {
        return {
          success: true,
          text: `COMANDOS DISPONIBLES:\n` +
                `• "Gasté [monto] [moneda] en [categoría]"\n` +
                `• "Pagué [monto] [moneda] por [descripción]"\n` +
                `• "Cobré/Recibí [monto] [moneda] de [fuente]"\n` +
                `• "[N] cuotas de [monto] por [descripción]"\n` +
                `• "¿Cuánto tengo?" / "Mi saldo"\n` +
                `• "¿Cuánto gasté este mes [en categoría]?"\n` +
                `• "Convertí [monto] [moneda] a [moneda]"\n` +
                `• "Cotización del dólar"\n\n` +
                `Monedas: ARS, pesos, USD, dólares, USDT`
        };
      }

      default:
        return { success: false, text: 'Comando no reconocido.' };
    }
  }
};

// Helpers
function parseCurrency(str) {
  if (!str) return 'USD';
  str = str.toLowerCase();
  if (str.includes('peso') || str === 'ars') return 'ARS';
  if (str.includes('usdt')) return 'USDT';
  if (str.includes('d') || str === 'usd') return 'USD';
  return 'USD';
}

function parseCategory(str) {
  if (!str) return 'other';
  str = str.toLowerCase().trim();
  if (/comida|almuerzo|cena|desayuno|restaurant|sushi|pizza|super|mercado/.test(str)) return 'food';
  if (/tech|tecnolog|compu|notebook|phone|celular|apple|samsung/.test(str)) return 'tech';
  if (/gym|vida|lifestyle|entretenimiento|cine|netflix|spotify/.test(str)) return 'lifestyle';
  if (/servicio|aws|cloud|internet|luz|gas|agua|telefon/.test(str)) return 'services';
  if (/alquiler|rent|cuota fija/.test(str)) return 'fixed';
  if (/sueldo|salario|freelance|trabajo/.test(str)) return 'income';
  return str.split(' ')[0]; // usar la primera palabra como categoría
}
