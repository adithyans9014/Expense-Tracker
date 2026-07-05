const CurrencyModule = (() => {
    'use strict';

    let currencySelect, amountInput, conversionPreview;
    let exchangeRates = null;
    let baseCurrency = 'INR';

    async function init() {
        currencySelect = document.getElementById('txCurrencySelect');
        amountInput = document.getElementById('txAmount');
        conversionPreview = document.getElementById('txConversionPreview');

        if (!currencySelect) return;

        // Load settings to get base currency
        const settings = StorageModule.getSettings();
        baseCurrency = settings.currency || 'INR';

        // Populate dropdown
        _populateCurrencyDropdown();

        // Load rates from API
        await loadExchangeRates();

        // Add event listeners for the input form
        amountInput.addEventListener('input', updatePreview);
        currencySelect.addEventListener('change', updatePreview);
        
        // Listen to settings panel change directly to update base currency dynamically
        const settingsSelect = document.getElementById('currencySelect');
        if (settingsSelect) {
            settingsSelect.addEventListener('change', async () => {
                const newCode = settingsSelect.value;
                if (newCode && newCode !== baseCurrency) {
                    baseCurrency = newCode;
                    _populateCurrencyDropdown(); // Re-populate dropdown with new selected default
                    await loadExchangeRates(true); // Force reload exchange rates relative to new base currency
                    updatePreview();
                }
            });
        }
    }

    function _populateCurrencyDropdown() {
        if (!currencySelect) return;
        currencySelect.innerHTML = '';

        UIModule.CURRENCY_LIST.forEach(cur => {
            const opt = document.createElement('option');
            opt.value = cur.code;
            opt.textContent = `${cur.code} (${cur.symbol})`;
            if (cur.code === baseCurrency) {
                opt.selected = true;
            }
            currencySelect.appendChild(opt);
        });
    }

    async function loadExchangeRates(forceReload = false) {
        const cacheKey = `etpro_rates_${baseCurrency}`;
        const cached = sessionStorage.getItem(cacheKey);

        if (!forceReload && cached) {
            try {
                exchangeRates = JSON.parse(cached);
                console.log(`Loaded exchange rates for ${baseCurrency} from cache.`);
                return;
            } catch (e) {
                console.error('Failed to parse cached exchange rates:', e);
            }
        }

        try {
            console.log(`Fetching exchange rates for base currency ${baseCurrency} from API...`);
            const response = await fetch(`https://open.er-api.com/v6/latest/${baseCurrency}`);
            if (!response.ok) throw new Error('API response not OK');
            const data = await response.json();
            if (data.result === 'success') {
                exchangeRates = data.rates;
                sessionStorage.setItem(cacheKey, JSON.stringify(exchangeRates));
                console.log(`Exchange rates for ${baseCurrency} updated successfully.`);
            } else {
                throw new Error(data['error-type'] || 'Failed to fetch rates');
            }
        } catch (error) {
            console.error('Error fetching exchange rates, loading offline fallbacks:', error);
            exchangeRates = _getFallbackRates(baseCurrency);
        }
    }

    function _getFallbackRates(base) {
        // Core currency ratios relative to USD
        const ratesToUsd = {
            'USD': 1.0,
            'EUR': 0.92,
            'GBP': 0.79,
            'INR': 83.5,
            'JPY': 160.5,
            'CAD': 1.37,
            'AUD': 1.50,
            'CNY': 7.27,
            'BRL': 5.50,
            'KRW': 1380.0
        };

        const baseRateInUsd = ratesToUsd[base] || 1.0;
        const rates = {};
        for (const [code, rate] of Object.entries(ratesToUsd)) {
            rates[code] = rate / baseRateInUsd;
        }
        return rates;
    }

    function convert(amount, fromCode, toCode) {
        if (!exchangeRates) return amount;
        if (fromCode === toCode) return amount;

        // If base currency is toCode, rates[fromCode] is how much of fromCode is 1 toCode.
        // e.g. base = INR, rates.USD = 0.012. Amount USD to INR: amount / rates.USD.
        if (toCode === baseCurrency && exchangeRates[fromCode]) {
            return amount / exchangeRates[fromCode];
        }

        const rateFrom = exchangeRates[fromCode] || 1.0;
        const rateTo = exchangeRates[toCode] || 1.0;
        return (amount / rateFrom) * rateTo;
    }

    function updatePreview() {
        if (!amountInput || !currencySelect || !conversionPreview) return;

        const amount = parseFloat(amountInput.value);
        const selectedCurrency = currencySelect.value;
        const baseSymbol = StorageModule.getSettings().currencySymbol || '₹';

        if (isNaN(amount) || amount <= 0 || selectedCurrency === baseCurrency) {
            conversionPreview.classList.add('hidden');
            return;
        }

        const converted = convert(amount, selectedCurrency, baseCurrency);
        conversionPreview.textContent = `≈ ${baseSymbol}${converted.toFixed(2)}`;
        conversionPreview.classList.remove('hidden');
    }

    function getSelectedCurrency() {
        return currencySelect ? currencySelect.value : baseCurrency;
    }

    function resetCurrency() {
        if (currencySelect) {
            currencySelect.value = baseCurrency;
        }
        if (conversionPreview) {
            conversionPreview.classList.add('hidden');
        }
    }

    return {
        init,
        convert,
        getSelectedCurrency,
        resetCurrency,
        updatePreview
    };
})();
