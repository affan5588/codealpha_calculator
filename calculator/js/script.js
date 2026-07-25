// ============================================================
//  SMART CALCULATOR - Complete Feature-Rich Implementation
// ============================================================

// ---------- State Management ----------
const MAX_DIGITS = 15;
const MAX_HISTORY = 50;

class CalculatorState {
  constructor() {
    this.currentInput = '0';
    this.firstNumber = null;
    this.operator = null;
    this.resetNext = false;
    this.history = [];
    this.memory = 0;
    this.hasMemory = false;
    this.lastResult = null;
    this.isError = false;
  }

  // Load from localStorage
  load() {
    try {
      const saved = localStorage.getItem('calculatorState');
      if (saved) {
        const data = JSON.parse(saved);
        Object.assign(this, data);
        // Ensure history array exists
        if (!this.history) this.history = [];
        // Rebuild history from saved data
      }
    } catch (e) {
      console.warn('Failed to load saved state:', e);
    }
  }

  // Save to localStorage
  save() {
    try {
      const state = {
        currentInput: this.currentInput,
        firstNumber: this.firstNumber,
        operator: this.operator,
        resetNext: this.resetNext,
        history: this.history.slice(0, MAX_HISTORY),
        memory: this.memory,
        hasMemory: this.hasMemory,
        lastResult: this.lastResult,
        isError: this.isError
      };
      localStorage.setItem('calculatorState', JSON.stringify(state));
    } catch (e) {
      console.warn('Failed to save state:', e);
    }
  }
}

const state = new CalculatorState();
state.load();

// ---------- DOM References (Cached) ----------
const display = document.getElementById('display');
const expressionEl = document.getElementById('history-expression');
const keysEl = document.querySelector('.keys');
const historyPanel = document.getElementById('historyPanel');
const historyList = document.getElementById('historyList');
const historyToggleBtn = document.getElementById('historyToggle');
const clearHistoryBtn = document.getElementById('clearHistory');
const exportHistoryBtn = document.getElementById('exportHistory');
const copyBtn = document.getElementById('copyResult');
const themeToggleBtn = document.getElementById('themeToggle');
const helpToggleBtn = document.getElementById('helpToggle');
const helpOverlay = document.getElementById('helpOverlay');
const closeHelpBtn = document.getElementById('closeHelp');
const memoryRecallBtn = document.getElementById('memoryRecall');

// Cache operator buttons
const operatorButtons = document.querySelectorAll('.key--operator');

// ---------- Utility Functions ----------
function formatNumber(num) {
  if (typeof num !== 'number' || !isFinite(num)) {
    return 'Error';
  }
  
  // Handle extremely large/small numbers
  if (Math.abs(num) > 1e15 || (Math.abs(num) < 1e-10 && num !== 0)) {
    return num.toExponential(6);
  }
  
  // Round to avoid floating point issues
  const rounded = Math.round(num * 1e10) / 1e10;
  const str = String(rounded);
  
  // Limit total digits
  if (str.replace('-', '').replace('.', '').length > MAX_DIGITS) {
    return rounded.toExponential(6);
  }
  
  return str;
}

function isValidNumber(str) {
  if (str === 'Error') return false;
  const num = parseFloat(str);
  return !isNaN(num) && isFinite(num);
}

function getCurrentValue() {
  return parseFloat(state.currentInput);
}

function setDisplayText(text) {
  display.textContent = text;
}

function updateDisplay() {
  if (state.isError) {
    setDisplayText('Error');
    display.classList.add('error');
    return;
  }

  display.classList.remove('error');
  
  // Format the current input
  const num = parseFloat(state.currentInput);
  if (!isNaN(num) && isFinite(num)) {
    setDisplayText(formatNumber(num));
  } else {
    setDisplayText(state.currentInput);
  }

  // Update expression
  if (state.operator && state.firstNumber !== null) {
    const firstNum = parseFloat(state.firstNumber);
    expressionEl.textContent = formatNumber(firstNum) + ' ' + operatorSymbol(state.operator);
  } else {
    expressionEl.textContent = '';
  }

  // Save state
  state.save();
}

function operatorSymbol(op) {
  const symbols = {
    '+': '+',
    '-': '−',
    '*': '×',
    '/': '÷'
  };
  return symbols[op] || '';
}

function clearOperatorHighlight() {
  operatorButtons.forEach(btn => btn.classList.remove('active-op'));
}

function highlightOperator(op) {
  clearOperatorHighlight();
  operatorButtons.forEach(btn => {
    if (btn.dataset.action === getOperatorAction(op)) {
      btn.classList.add('active-op');
    }
  });
}

function getOperatorAction(op) {
  const actions = {
    '+': 'add',
    '-': 'subtract',
    '*': 'multiply',
    '/': 'divide'
  };
  return actions[op];
}

function flashDisplay() {
  display.classList.add('glow');
  setTimeout(() => display.classList.remove('glow'), 350);
}

function showError() {
  state.isError = true;
  state.currentInput = 'Error';
  state.firstNumber = null;
  state.operator = null;
  state.resetNext = true;
  updateDisplay();
  clearOperatorHighlight();
  flashDisplay();
}

// ---------- Core Calculator Functions ----------
function inputNumber(num) {
  if (state.isError) {
    clearAll();
  }

  // Limit digits
  const currentDigits = state.currentInput.replace('-', '').replace('.', '').length;
  if (currentDigits >= MAX_DIGITS && !state.resetNext) {
    return;
  }

  if (state.resetNext) {
    state.currentInput = num;
    state.resetNext = false;
  } else if (state.currentInput === '0') {
    state.currentInput = num;
  } else {
    state.currentInput += num;
  }
  
  updateDisplay();
}

function inputDecimal() {
  if (state.isError) {
    clearAll();
  }

  if (state.resetNext) {
    state.currentInput = '0.';
    state.resetNext = false;
  } else if (!state.currentInput.includes('.')) {
    state.currentInput += '.';
  }
  
  updateDisplay();
}

function chooseOperator(op) {
  if (state.isError) return;

  if (state.operator !== null && !state.resetNext) {
    calculate();
  }

  state.firstNumber = state.currentInput;
  state.operator = op;
  state.resetNext = true;
  highlightOperator(op);
  updateDisplay();
}

function calculate() {
  if (state.isError) return;
  
  if (state.operator === null || state.firstNumber === null) {
    return;
  }

  const num1 = parseFloat(state.firstNumber);
  const num2 = parseFloat(state.currentInput);

  if (!isValidNumber(state.firstNumber) || !isValidNumber(state.currentInput)) {
    showError();
    return;
  }

  let result;
  let operation = '';

  try {
    switch (state.operator) {
      case '+':
        result = num1 + num2;
        operation = '+';
        break;
      case '-':
        result = num1 - num2;
        operation = '-';
        break;
      case '*':
        result = num1 * num2;
        operation = '×';
        break;
      case '/':
        if (num2 === 0) {
          showError();
          return;
        }
        result = num1 / num2;
        operation = '÷';
        break;
      default:
        return;
    }

    // Check for valid result
    if (!isFinite(result)) {
      showError();
      return;
    }

    const expressionText = formatNumber(num1) + ' ' + operation + ' ' + formatNumber(num2);
    const formattedResult = formatNumber(result);
    
    addToHistory(expressionText, formattedResult);
    
    state.currentInput = String(result);
    state.lastResult = result;
    state.firstNumber = null;
    state.operator = null;
    state.resetNext = true;
    state.isError = false;

    updateDisplay();
    clearOperatorHighlight();
    flashDisplay();

  } catch (error) {
    console.error('Calculation error:', error);
    showError();
  }
}

function clearAll() {
  state.currentInput = '0';
  state.firstNumber = null;
  state.operator = null;
  state.resetNext = false;
  state.isError = false;
  updateDisplay();
  clearOperatorHighlight();
  state.save();
}

function deleteLast() {
  if (state.isError) {
    clearAll();
    return;
  }
  
  if (state.resetNext) {
    clearAll();
    return;
  }
  
  if (state.currentInput.length > 1) {
    state.currentInput = state.currentInput.slice(0, -1);
  } else {
    state.currentInput = '0';
  }
  
  updateDisplay();
}

function toggleSign() {
  if (state.isError || state.currentInput === '0') return;
  
  if (state.currentInput.startsWith('-')) {
    state.currentInput = state.currentInput.slice(1);
  } else {
    state.currentInput = '-' + state.currentInput;
  }
  
  updateDisplay();
}

function applyPercent() {
  if (state.isError) return;
  
  const num = parseFloat(state.currentInput);
  if (!isNaN(num) && isFinite(num)) {
    state.currentInput = String(num / 100);
    updateDisplay();
  }
}

// ---------- Memory Functions ----------
function memoryClear() {
  state.memory = 0;
  state.hasMemory = false;
  updateMemoryButton();
}

function memoryAdd() {
  const num = parseFloat(state.currentInput);
  if (!isNaN(num) && isFinite(num)) {
    state.memory += num;
    state.hasMemory = true;
    updateMemoryButton();
    flashDisplay();
  }
}

function memorySubtract() {
  const num = parseFloat(state.currentInput);
  if (!isNaN(num) && isFinite(num)) {
    state.memory -= num;
    state.hasMemory = true;
    updateMemoryButton();
    flashDisplay();
  }
}

function memoryRecall() {
  if (state.hasMemory) {
    state.currentInput = String(state.memory);
    state.resetNext = true;
    updateDisplay();
    flashDisplay();
  }
}

function updateMemoryButton() {
  if (memoryRecallBtn) {
    memoryRecallBtn.textContent = state.hasMemory ? 'MR' : 'MR';
    memoryRecallBtn.style.opacity = state.hasMemory ? '1' : '0.5';
  }
}

// ---------- History Functions ----------
function addToHistory(expression, result) {
  state.history.unshift({
    expression: expression,
    result: result,
    timestamp: Date.now()
  });
  
  if (state.history.length > MAX_HISTORY) {
    state.history.pop();
  }
  
  renderHistory();
  state.save();
}

function renderHistory() {
  if (state.history.length === 0) {
    historyList.innerHTML = '<li class="history-empty">📭 No calculations yet</li>';
    return;
  }

  let html = '';
  state.history.forEach((item, index) => {
    html += `
      <li data-index="${index}">
        <span class="h-expr">${item.expression}</span>
        <span class="h-result">= ${item.result}</span>
      </li>
    `;
  });
  historyList.innerHTML = html;
}

function clearHistory() {
  if (state.history.length === 0) return;
  if (confirm('Clear all history?')) {
    state.history = [];
    renderHistory();
    state.save();
  }
}

function exportHistory() {
  if (state.history.length === 0) {
    alert('No history to export!');
    return;
  }

  const text = state.history.map(item => 
    `${item.expression} = ${item.result}`
  ).join('\n');

  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `calculator-history-${new Date().toISOString().slice(0,10)}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

// ---------- UI Actions ----------
function toggleHistory() {
  historyPanel.classList.toggle('open');
}

function toggleTheme() {
  document.body.classList.toggle('light-mode');
  // Save theme preference
  const isLight = document.body.classList.contains('light-mode');
  localStorage.setItem('calculatorTheme', isLight ? 'light' : 'dark');
}

function toggleHelp() {
  helpOverlay.classList.toggle('open');
}

function copyResult() {
  const textToCopy = state.isError ? '' : state.currentInput;
  
  if (!textToCopy || textToCopy === '0') {
    // Try to copy last result
    if (state.lastResult !== null && state.lastResult !== undefined) {
      navigator.clipboard.writeText(String(state.lastResult)).then(() => {
        showCopyFeedback();
      });
      return;
    }
    return;
  }

  navigator.clipboard.writeText(textToCopy).then(() => {
    showCopyFeedback();
  }).catch(() => {
    // Fallback for older browsers
    const textarea = document.createElement('textarea');
    textarea.value = textToCopy;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    showCopyFeedback();
  });
}

function showCopyFeedback() {
  copyBtn.classList.add('copied');
  setTimeout(() => copyBtn.classList.remove('copied'), 900);
}

// ---------- Button Animation ----------
function popButton(btn) {
  btn.classList.add('pop');
  setTimeout(() => btn.classList.remove('pop'), 220);
}

function keyboardPressFeedback(key) {
  const btn = document.querySelector(`[data-number="${key}"]`) ||
              document.querySelector(`[data-action="${key}"]`);
  if (btn) {
    btn.classList.add('keyboard-press');
    setTimeout(() => btn.classList.remove('keyboard-press'), 150);
  }
}

// ---------- Event Listeners ----------

// Keyboard support
window.addEventListener('keydown', function(e) {
  const key = e.key;
  
  // Don't trigger if typing in input or using modifiers
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

  // Ctrl shortcuts
  if (e.ctrlKey) {
    switch (key.toLowerCase()) {
      case 'h':
        e.preventDefault();
        toggleHistory();
        return;
      case 'c':
        e.preventDefault();
        copyResult();
        return;
      case 'r':
        e.preventDefault();
        clearAll();
        return;
    }
    if (e.shiftKey && key.toLowerCase() === 't') {
      e.preventDefault();
      toggleTheme();
      return;
    }
    return;
  }

  // Number keys
  if (key >= '0' && key <= '9') {
    e.preventDefault();
    inputNumber(key);
    keyboardPressFeedback(key);
    return;
  }

  // Operations
  switch (key) {
    case '+':
      e.preventDefault();
      chooseOperator('+');
      keyboardPressFeedback('add');
      break;
    case '-':
      e.preventDefault();
      chooseOperator('-');
      keyboardPressFeedback('subtract');
      break;
    case '*':
      e.preventDefault();
      chooseOperator('*');
      keyboardPressFeedback('multiply');
      break;
    case '/':
      e.preventDefault();
      chooseOperator('/');
      keyboardPressFeedback('divide');
      break;
    case 'Enter':
    case '=':
      e.preventDefault();
      calculate();
      keyboardPressFeedback('equals');
      break;
    case 'Backspace':
      e.preventDefault();
      deleteLast();
      keyboardPressFeedback('delete');
      break;
    case 'Escape':
      e.preventDefault();
      clearAll();
      keyboardPressFeedback('clear');
      break;
    case '.':
      e.preventDefault();
      inputDecimal();
      keyboardPressFeedback('decimal');
      break;
    case '%':
      e.preventDefault();
      applyPercent();
      keyboardPressFeedback('percent');
      break;
  }
});

// Click handling with event delegation
keysEl.addEventListener('click', function(e) {
  const btn = e.target.closest('.key');
  if (!btn) return;

  popButton(btn);
  
  const number = btn.dataset.number;
  const action = btn.dataset.action;

  if (number !== undefined) {
    inputNumber(number);
    return;
  }

  switch (action) {
    case 'clear': clearAll(); break;
    case 'delete': deleteLast(); break;
    case 'negate': toggleSign(); break;
    case 'percent': applyPercent(); break;
    case 'decimal': inputDecimal(); break;
    case 'add': chooseOperator('+'); break;
    case 'subtract': chooseOperator('-'); break;
    case 'multiply': chooseOperator('*'); break;
    case 'divide': chooseOperator('/'); break;
    case 'equals': calculate(); break;
    case 'memory-clear': memoryClear(); break;
    case 'memory-add': memoryAdd(); break;
    case 'memory-subtract': memorySubtract(); break;
    case 'memory-recall': memoryRecall(); break;
  }
});

// Memory recall button in display
memoryRecallBtn.addEventListener('click', memoryRecall);

// History click (reuse result)
historyList.addEventListener('click', function(e) {
  const li = e.target.closest('li[data-index]');
  if (!li || li.classList.contains('history-empty')) return;
  
  const index = parseInt(li.dataset.index);
  if (!isNaN(index) && state.history[index]) {
    state.currentInput = state.history[index].result;
    state.resetNext = true;
    state.isError = false;
    updateDisplay();
    flashDisplay();
    // Close history panel on mobile
    if (window.innerWidth <= 700) {
      toggleHistory();
    }
  }
});

// History controls
historyToggleBtn.addEventListener('click', toggleHistory);
clearHistoryBtn.addEventListener('click', clearHistory);
exportHistoryBtn.addEventListener('click', exportHistory);

// Copy button
copyBtn.addEventListener('click', copyResult);

// Theme toggle
themeToggleBtn.addEventListener('click', toggleTheme);

// Help toggle
helpToggleBtn.addEventListener('click', toggleHelp);
closeHelpBtn.addEventListener('click', toggleHelp);
helpOverlay.addEventListener('click', function(e) {
  if (e.target === this) toggleHelp();
});

// Close history when clicking outside
document.addEventListener('click', function(e) {
  if (historyPanel.classList.contains('open')) {
    const isHistoryClick = historyPanel.contains(e.target) || 
                          historyToggleBtn.contains(e.target);
    if (!isHistoryClick && window.innerWidth <= 700) {
      // Don't auto-close on desktop, only on mobile
      if (window.innerWidth <= 700) {
        toggleHistory();
      }
    }
  }
});

// ---------- Load Theme Preference ----------
function loadTheme() {
  const savedTheme = localStorage.getItem('calculatorTheme');
  if (savedTheme === 'light') {
    document.body.classList.add('light-mode');
  } else if (savedTheme === 'dark') {
    document.body.classList.remove('light-mode');
  } else {
    // Check system preference
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
      document.body.classList.add('light-mode');
    }
  }
}

// ---------- Initialize ----------
function init() {
  loadTheme();
  updateDisplay();
  renderHistory();
  updateMemoryButton();
  
  // Show welcome message in console
  console.log('🧮 Smart Calculator loaded!');
  console.log('📖 Press Ctrl+H for history');
  console.log('⌨️ Press Ctrl+H for keyboard shortcuts');
}

// Run initialization
init();

// ---------- Performance: Use passive event listeners ----------
document.addEventListener('touchstart', function() {}, { passive: true });

// ---------- Error Boundary ----------
window.addEventListener('error', function(e) {
  console.error('Runtime error:', e.message);
  // Don't crash the app, just show error in display
  if (e.message.includes('calculator') || e.message.includes('calculate')) {
    showError();
  }
});

// ---------- Handle visibility change (save state) ----------
document.addEventListener('visibilitychange', function() {
  if (document.hidden) {
    state.save();
  }
});

// ---------- Handle before unload ----------
window.addEventListener('beforeunload', function() {
  state.save();
});

console.log('✅ Calculator initialized successfully!');