const OCRModule = (() => {
  let fileInput, dropzone, previewContainer, previewImage, removeBtn, statusContainer, statusText;
  let tesseractWorker = null;
  let isScanning = false;

  function init() {
    fileInput = document.getElementById('ocrFileInput');
    dropzone = document.getElementById('ocrDropzone');
    previewContainer = document.getElementById('ocrPreviewContainer');
    previewImage = document.getElementById('ocrImagePreview');
    removeBtn = document.getElementById('ocrRemoveBtn');
    statusContainer = document.getElementById('ocrStatus');
    statusText = document.getElementById('ocrStatusText');

    if (!dropzone || !fileInput) return;

    // Trigger click on browse
    dropzone.addEventListener('click', () => {
      if (isScanning) return;
      fileInput.click();
    });

    // File selection
    fileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) handleFile(file);
    });

    // Drag and drop event listeners
    ['dragenter', 'dragover'].forEach(eventName => {
      dropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        if (isScanning) return;
        dropzone.classList.add('dragover');
      }, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
      dropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
      }, false);
    });

    dropzone.addEventListener('drop', (e) => {
      if (isScanning) return;
      const dt = e.dataTransfer;
      const file = dt.files[0];
      if (file) handleFile(file);
    });

    // Remove preview
    if (removeBtn) {
      removeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        resetOcrUI();
      });
    }

    // Connect form clear button to also reset OCR
    const clearBtn = document.getElementById('clearFormBtn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        resetOcrUI();
      });
    }
  }

  function handleFile(file) {
    if (!file.type.startsWith('image/')) {
      if (typeof UIModule !== 'undefined') {
        UIModule.showToast('Please upload an image file (PNG/JPG).', 'error');
      }
      return;
    }

    isScanning = true;
    showStatus('Loading preview...');

    const reader = new FileReader();
    reader.onload = (e) => {
      previewImage.src = e.target.result;
      dropzone.classList.add('hidden');
      previewContainer.classList.remove('hidden');
      
      // Delay OCR slightly to let the browser paint the preview image first
      setTimeout(() => {
        scanReceipt(file);
      }, 300);
    };
    reader.onerror = () => {
      isScanning = false;
      hideStatus();
      if (typeof UIModule !== 'undefined') {
        UIModule.showToast('Failed to read image file.', 'error');
      }
    };
    reader.readAsDataURL(file);
  }

  // Timeout helper to prevent infinite loading state
  function timeoutPromise(promise, ms, errorMessage = 'Operation timed out') {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(errorMessage));
      }, ms);

      promise
        .then(res => {
          clearTimeout(timer);
          resolve(res);
        })
        .catch(err => {
          clearTimeout(timer);
          reject(err);
        });
    });
  }

  async function getWorker() {
    if (tesseractWorker) return tesseractWorker;

    showStatus('Downloading engine & languages (takes a moment on first run)...');
    
    // Create worker using the correct signature for Tesseract.js v5 (langs, oem, options)
    tesseractWorker = await Tesseract.createWorker('eng', 1, {
      logger: m => {
        if (m.status === 'recognizing') {
          showStatus(`Analyzing receipt... ${Math.round(m.progress * 100)}%`);
        }
      }
    });
    return tesseractWorker;
  }

  async function scanReceipt(file) {
    if (typeof Tesseract === 'undefined') {
      if (typeof UIModule !== 'undefined') {
        UIModule.showToast('OCR engine not loaded. Please reload the page.', 'error');
      }
      isScanning = false;
      hideStatus();
      return;
    }

    isScanning = true;
    showStatus('Initializing engine...');

    try {
      // 60-second timeout to allow downloading the language model on slow/first-time connections
      const text = await timeoutPromise((async () => {
        const worker = await getWorker();
        showStatus('Reading text contents...');
        const ret = await worker.recognize(file);
        return ret.data.text;
      })(), 60000, 'Scanning timed out. First-time setup can take a moment to download English scanner packs. Please try again.');

      console.log('OCR Raw Text:', text);

      // Parse metadata
      const parsed = parseReceiptText(text);

      if (parsed.amount || parsed.name || parsed.date || parsed.category) {
        autoFillForm(parsed);
        if (typeof UIModule !== 'undefined') {
          UIModule.showToast('Receipt scanned successfully!', 'success');
        }
      } else {
        if (typeof UIModule !== 'undefined') {
          UIModule.showToast('No details extracted. Please fill manually.', 'info');
        }
      }
    } catch (err) {
      console.error('OCR Error:', err);
      if (typeof UIModule !== 'undefined') {
        UIModule.showToast(err.message || 'Failed to analyze image.', 'error');
      }
      
      // Reset worker on timeout or error to clear corrupted threads
      if (tesseractWorker) {
        try {
          await tesseractWorker.terminate();
        } catch (e) {
          console.error('Error terminating worker:', e);
        }
        tesseractWorker = null;
      }
    } finally {
      isScanning = false;
      hideStatus();
    }
  }

  function sanitizeOcrText(text) {
    let sanitized = text;

    // 1. Correct dates containing 'o' or 'O' (e.g. 01-O1-2018 -> 01-01-2018)
    sanitized = sanitized.replace(/\b([oO0-9]{1,2})[\/\-\.]([oO0-9]{1,2})[\/\-\.]([oO0-9]{2,4})\b/g, (match, d, m, y) => {
      const cleanD = d.replace(/[oO]/g, '0');
      const cleanM = m.replace(/[oO]/g, '0');
      const cleanY = y.replace(/[oO]/g, '0');
      return `${cleanD}-${cleanM}-${cleanY}`;
    });

    // 2. Correct prices with 'o' or 'O' in decimals (e.g. 84.8O -> 84.80)
    sanitized = sanitized.replace(/\b(\d+)[\.,]([oO0-9]{2})\b/g, (match, whole, dec) => {
      const cleanDec = dec.replace(/[oO]/g, '0');
      return `${whole}.${cleanDec}`;
    });

    return sanitized;
  }

  function parseReceiptText(rawText) {
    const text = sanitizeOcrText(rawText);
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
    const result = {
      name: '',
      amount: null,
      date: '',
      category: 'Other'
    };

    if (lines.length === 0) return result;

    // 1. Merchant Name guess
    const badKeywords = ['receipt', 'tax', 'invoice', 'welcome', 'store', 'date', 'tel', 'phone', 'http', 'www', 'cashier', 'merchant', 'terminal'];
    for (const line of lines.slice(0, 5)) {
      const lower = line.toLowerCase();
      if (line.length > 2 && !badKeywords.some(kw => lower.includes(kw)) && !/\d{4,}/.test(line)) {
        result.name = line;
        break;
      }
    }
    if (!result.name && lines[0]) {
      result.name = lines[0].substring(0, 40);
    }

    if (result.name) {
      result.name = result.name.replace(/[^a-zA-Z0-9\s\.\-]/g, '').trim();
    }

    // 2. Find amount
    const amounts = [];
    const rxDecimal = /([₹$€£]?\s*(\d+[\.,]\d{2}))/g;

    for (const line of lines) {
      let match;
      rxDecimal.lastIndex = 0;
      while ((match = rxDecimal.exec(line)) !== null) {
        let valStr = match[2].replace(',', '.');
        const val = parseFloat(valStr);
        if (!isNaN(val) && val > 0) {
          amounts.push({
            value: val,
            isTotalLine: /total|net|amount|due|charge/i.test(line)
          });
        }
      }
    }

    if (amounts.length > 0) {
      const totalLines = amounts.filter(a => a.isTotalLine);
      if (totalLines.length > 0) {
        result.amount = Math.max(...totalLines.map(a => a.value));
      } else {
        result.amount = Math.max(...amounts.map(a => a.value));
      }
    }

    // 3. Find Date
    const rxDate = /(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})/;
    for (const line of lines) {
      const match = line.match(rxDate);
      if (match) {
        let day = parseInt(match[1]);
        let month = parseInt(match[2]);
        let year = parseInt(match[3]);

        if (year < 100) {
          year += 2000;
        }

        if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
          const formattedMonth = String(month).padStart(2, '0');
          const formattedDay = String(day).padStart(2, '0');
          result.date = `${year}-${formattedMonth}-${formattedDay}`;
          break;
        }
      }
    }

    // 4. Category Guess (Mapped exactly to AppModule.CATEGORIES)
    const categoryMapping = {
      'Food': ['restaurant', 'cafe', 'mcdonald', 'burger', 'pizza', 'starbucks', 'coffee', 'bakery', 'diner', 'subway', 'kfc', 'dining', 'food', 'canteen'],
      'Shopping': ['mart', 'grocery', 'supermarket', 'walmart', 'target', 'whole foods', 'pantry', 'retail', 'market', 'store', 'mall', 'shop'],
      'Transport': ['uber', 'lyft', 'taxi', 'cab', 'transit', 'subway', 'metro', 'train', 'bus', 'fuel', 'gas', 'shell', 'petrol', 'chevron', 'mobil'],
      'Health': ['pharmacy', 'medical', 'clinic', 'hospital', 'chemist', 'drugstore', 'doctor', 'pill', 'walgreens', 'cvs'],
      'Entertainment': ['cinema', 'movie', 'theatre', 'show', 'ticket', 'game', 'spotify', 'netflix', 'amazon prime', 'disney', 'club', 'bar', 'pub'],
      'Bills': ['electric', 'water', 'internet', 'broadband', 'telecom', 'mobile', 'bill', 'insurance', 'rent', 'lease']
    };

    const fullTextLower = text.toLowerCase();
    for (const [cat, keywords] of Object.entries(categoryMapping)) {
      if (keywords.some(kw => fullTextLower.includes(kw))) {
        result.category = cat;
        break;
      }
    }

    return result;
  }

  function autoFillForm(data) {
    if (data.name) {
      const nameInput = document.getElementById('txName');
      if (nameInput) nameInput.value = data.name;
    }
    if (data.amount) {
      const amountInput = document.getElementById('txAmount');
      if (amountInput) amountInput.value = data.amount.toFixed(2);
    }
    if (data.date) {
      const dateInput = document.getElementById('txDate');
      if (dateInput) dateInput.value = data.date;
    }
    if (data.category) {
      const catSelect = document.getElementById('txCategory');
      if (catSelect) catSelect.value = data.category;
    }

    // Add extra text to notes
    const notesInput = document.getElementById('txNotes');
    if (notesInput) {
      const currentNotes = notesInput.value.replace(/Extracted via Smart Receipt Scanner\.\n?/g, '').trim();
      const ocrNote = 'Extracted via Smart Receipt Scanner.';
      notesInput.value = currentNotes ? `${currentNotes}\n${ocrNote}` : ocrNote;
    }
  }

  function showStatus(message) {
    if (statusText) statusText.textContent = message;
    if (statusContainer) statusContainer.classList.remove('hidden');
  }

  function hideStatus() {
    if (statusContainer) statusContainer.classList.add('hidden');
  }

  function resetOcrUI() {
    if (isScanning) return;
    if (fileInput) fileInput.value = '';
    if (previewImage) previewImage.src = '';
    if (previewContainer) previewContainer.classList.add('hidden');
    if (dropzone) dropzone.classList.remove('hidden');
    hideStatus();
  }

  return { init };
})();
