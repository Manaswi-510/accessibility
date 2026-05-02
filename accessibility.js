/**
 * Accessibility Panel - JavaScript Module (Frontend-Only Version)
 * Provides: Font scaling, High contrast, Large targets, TTS, Voice input, Reduced motion
 */

(function() {
  'use strict';

  // ==================== Configuration ====================
  const CONFIG = {
    storageKey: 'accessibilitySettings',
    fontScales: {
      'A-': 0.85,
      'A': 1,
      'A+': 1.2,
      'A++': 1.4
    }
  };

  // ==================== State ====================
  let settings = {
    fontScale: 'A',
    highContrast: false,
    largeTargets: false,
    reducedMotion: false,
    ttsEnabled: false,
    voiceCommandsEnabled: false,
    dyslexiaFont: false,
    lineFocus: false,
    stickyKeys: false,
    audioDescriptions: false,
    colorBlindMode: false
  };
  
  let voiceCommandRecognition = null;
  let lineFocusIndicator = null;

  let speechSynthesis = window.speechSynthesis;
  let recognition = null;
  let activeInput = null;

  // ==================== Initialization ====================
  function init() {
    loadSettings();
    createPanel();
    createFloatingButton();
    createSkipLink();
    applySettings();
    initVoiceRecognition();
    // Delay mic button addition to ensure DOM is ready
    setTimeout(addInputMicButtons, 100);
  }

  // ==================== Settings Management ====================
  function loadSettings() {
    try {
      const saved = localStorage.getItem(CONFIG.storageKey);
      if (saved) {
        settings = { ...settings, ...JSON.parse(saved) };
      }
    } catch (e) {
      console.warn('Failed to load accessibility settings:', e);
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(CONFIG.storageKey, JSON.stringify(settings));
    } catch (e) {
      console.warn('Failed to save accessibility settings:', e);
    }
  }

  function applySettings() {
    // Font scale
    const scale = CONFIG.fontScales[settings.fontScale] || 1;
    document.documentElement.style.setProperty('--font-scale', scale);

    // High contrast
    document.body.classList.toggle('high-contrast', settings.highContrast);

    // Large targets
    document.body.classList.toggle('large-targets', settings.largeTargets);

    // Reduced motion
    document.body.classList.toggle('reduce-motion', settings.reducedMotion);
    
    // Dyslexia font
    document.body.classList.toggle('dyslexia-font', settings.dyslexiaFont);
    
    // Line focus
    document.body.classList.toggle('line-focus-mode', settings.lineFocus);
    if (settings.lineFocus) {
      enableLineFocus();
    } else {
      disableLineFocus();
    }
    
    // Sticky keys hints
    document.body.classList.toggle('sticky-keys-hints', settings.stickyKeys);
    if (settings.stickyKeys) {
      addKeyboardShortcutsHints();
    } else {
      removeKeyboardShortcutsHints();
    }
    
    // Color blind mode
    document.body.classList.toggle('color-blind-mode', settings.colorBlindMode);
    if (settings.colorBlindMode) {
      addColorBlindIndicators();
    } else {
      removeColorBlindIndicators();
    }
    
    // TTS hover mode
    document.body.classList.toggle('tts-hover-mode', settings.ttsEnabled);
    if (settings.ttsEnabled) {
      addTTSHoverListeners();
    } else {
      removeTTSHoverListeners();
    }
    
    // Voice commands
    document.body.classList.toggle('voice-commands-active', settings.voiceCommandsEnabled);
    if (settings.voiceCommandsEnabled) {
      initVoiceCommands();
    } else {
      stopVoiceCommands();
    }
    
    // Audio descriptions
    if (settings.audioDescriptions) {
      addImageDescriptions();
    }

    // Update panel UI if it exists
    updatePanelUI();
  }

  // ==================== Panel Creation ====================
  function createPanel() {
    const panel = document.createElement('div');
    panel.className = 'accessibility-panel';
    panel.id = 'accessibilityPanel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Accessibility Settings');
    panel.setAttribute('aria-modal', 'true');

    panel.innerHTML = `
      <div class="accessibility-header">
        <h2>
          <span aria-hidden="true">♿</span>
          Accessibility
        </h2>
        <button class="accessibility-close" aria-label="Close accessibility panel">×</button>
      </div>
      
      <div class="accessibility-content">
        <!-- Font Size Section -->
        <div class="accessibility-section">
          <h3>Font Size</h3>
          <div class="font-size-controls" role="group" aria-label="Font size options">
            <button class="font-size-btn" data-size="A-" aria-label="Decrease font size">A-</button>
            <button class="font-size-btn" data-size="A" aria-label="Default font size">A</button>
            <button class="font-size-btn" data-size="A+" aria-label="Increase font size">A+</button>
            <button class="font-size-btn" data-size="A++" aria-label="Extra large font size">A++</button>
          </div>
        </div>

        <!-- Visual Modes Section -->
        <div class="accessibility-section">
          <h3>Visual Modes</h3>
          
          <div class="toggle-row">
            <span class="toggle-label">
              <span aria-hidden="true">🔲</span>
              High Contrast
            </span>
            <label class="toggle-switch">
              <input type="checkbox" id="highContrastToggle" aria-label="Toggle high contrast mode">
              <span class="toggle-slider"></span>
            </label>
          </div>
          
          <div class="toggle-row">
            <span class="toggle-label">
              <span aria-hidden="true">👆</span>
              Large Click Targets
            </span>
            <label class="toggle-switch">
              <input type="checkbox" id="largeTargetsToggle" aria-label="Toggle large click targets">
              <span class="toggle-slider"></span>
            </label>
          </div>
          
          <div class="toggle-row">
            <span class="toggle-label">
              <span aria-hidden="true">🎬</span>
              Reduced Motion
            </span>
            <label class="toggle-switch">
              <input type="checkbox" id="reducedMotionToggle" aria-label="Toggle reduced motion">
              <span class="toggle-slider"></span>
            </label>
          </div>
        </div>

        <!-- Quick Actions Section -->
        <div class="accessibility-section">
          <h3>Quick Actions</h3>
          <button class="action-btn" id="skipToMainBtn" aria-label="Skip to main content">
            <span aria-hidden="true">⏭️</span>
            Skip to Main
          </button>
        </div>

        <!-- Audio & Voice Section -->
        <div class="accessibility-section">
          <h3>Audio & Voice</h3>
          
          <div class="toggle-row">
            <span class="toggle-label">
              <span aria-hidden="true">🔊</span>
              Text-to-Speech (Triple-Click)
            </span>
            <label class="toggle-switch">
              <input type="checkbox" id="ttsToggle" aria-label="Toggle text-to-speech">
              <span class="toggle-slider"></span>
            </label>
          </div>
          
          <div class="toggle-row">
            <span class="toggle-label">
              <span aria-hidden="true">🎙️</span>
              Voice Commands
            </span>
            <label class="toggle-switch">
              <input type="checkbox" id="voiceCommandsToggle" aria-label="Toggle voice commands">
              <span class="toggle-slider"></span>
            </label>
          </div>
          
          <div id="voiceCommandsStatus" style="font-size: 0.8rem; padding: 6px; border-radius: 4px; margin: 5px 0; display: none;"></div>
          <p style="font-size: 0.8rem; color: #666; margin: 5px 0;">
            Say: "go home", "create report", "read page", "stop", "help"
          </p>
          
          <div class="toggle-row">
            <span class="toggle-label">
              <span aria-hidden="true">📢</span>
              Audio Descriptions
            </span>
            <label class="toggle-switch">
              <input type="checkbox" id="audioDescToggle" aria-label="Toggle audio descriptions">
              <span class="toggle-slider"></span>
            </label>
          </div>
          <p style="font-size: 0.8rem; color: #666; margin: 5px 0;">
            Describes images when focused (for screen readers)
          </p>
          
          <div id="ttsStatus" style="font-size: 0.85rem; padding: 8px; border-radius: 4px; margin-bottom: 10px; display: none;"></div>
          <p style="font-size: 0.85rem; color: #666; margin: 10px 0;">
            When enabled, <strong>triple-click (3 quick clicks)</strong> on any text to hear it read aloud.
          </p>
          
          <div id="voiceStatus" style="font-size: 0.85rem; padding: 8px; border-radius: 4px; margin-bottom: 10px; display: none;"></div>
          <p style="font-size: 0.9rem; color: #666; margin-bottom: 10px;">
            Look for 🎤 buttons near text fields to use voice input.
          </p>
        </div>

        <!-- Reading & Cognitive Section -->
        <div class="accessibility-section">
          <h3>Reading & Cognitive</h3>
          
          <div class="toggle-row">
            <span class="toggle-label">
              <span aria-hidden="true">📖</span>
              Line Focus
            </span>
            <label class="toggle-switch">
              <input type="checkbox" id="lineFocusToggle" aria-label="Toggle line focus">
              <span class="toggle-slider"></span>
            </label>
          </div>
          <p style="font-size: 0.8rem; color: #666; margin: 5px 0;">
            Highlights one line at a time while reading
          </p>
          
          <div class="toggle-row">
            <span class="toggle-label">
              <span aria-hidden="true">🔤</span>
              Dyslexia-Friendly Font
            </span>
            <label class="toggle-switch">
              <input type="checkbox" id="dyslexiaFontToggle" aria-label="Toggle dyslexia font">
              <span class="toggle-slider"></span>
            </label>
          </div>
          
          <div class="toggle-row">
            <span class="toggle-label">
              <span aria-hidden="true">⌨️</span>
              Sticky Keys Hint
            </span>
            <label class="toggle-switch">
              <input type="checkbox" id="stickyKeysToggle" aria-label="Toggle sticky keys hints">
              <span class="toggle-slider"></span>
            </label>
          </div>
          <p style="font-size: 0.8rem; color: #666; margin: 5px 0;">
            Shows keyboard shortcuts on hover
          </p>
        </div>

        <!-- Visual Aids Section -->
        <div class="accessibility-section">
          <h3>Visual Aids</h3>
          
          <div class="toggle-row">
            <span class="toggle-label">
              <span aria-hidden="true">🌈</span>
              Color Blind Mode
            </span>
            <label class="toggle-switch">
              <input type="checkbox" id="colorBlindToggle" aria-label="Toggle color blind mode">
              <span class="toggle-slider"></span>
            </label>
          </div>
          <p style="font-size: 0.8rem; color: #666; margin: 5px 0;">
            Adds patterns/icons to color-coded elements
          </p>
        </div>
      </div>
    `;

    document.body.appendChild(panel);

    // Create overlay
    const overlay = document.createElement('div');
    overlay.className = 'accessibility-overlay';
    overlay.id = 'accessibilityOverlay';
    overlay.setAttribute('aria-hidden', 'true');
    document.body.appendChild(overlay);

    // Event listeners
    panel.querySelector('.accessibility-close').addEventListener('click', closePanel);
    overlay.addEventListener('click', closePanel);

    // Font size buttons
    panel.querySelectorAll('.font-size-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        settings.fontScale = btn.dataset.size;
        applySettings();
        saveSettings();
      });
    });

    // Toggle switches
    panel.querySelector('#highContrastToggle').addEventListener('change', (e) => {
      settings.highContrast = e.target.checked;
      applySettings();
      saveSettings();
    });

    panel.querySelector('#largeTargetsToggle').addEventListener('change', (e) => {
      settings.largeTargets = e.target.checked;
      applySettings();
      saveSettings();
    });

    panel.querySelector('#reducedMotionToggle').addEventListener('change', (e) => {
      settings.reducedMotion = e.target.checked;
      applySettings();
      saveSettings();
    });

    // TTS toggle
    panel.querySelector('#ttsToggle').addEventListener('change', (e) => {
      settings.ttsEnabled = e.target.checked;
      applySettings();
      saveSettings();
      if (settings.ttsEnabled) {
        showTTSStatus('TTS enabled! Triple-click (3 quick clicks) on any text to hear it read aloud.', 'success');
        announceToScreenReader('Text to speech enabled. Triple-click on any text to hear it read aloud.');
      } else {
        showTTSStatus('TTS disabled', 'info');
        announceToScreenReader('Text to speech disabled');
      }
    });

    // Voice Commands toggle
    panel.querySelector('#voiceCommandsToggle').addEventListener('change', (e) => {
      settings.voiceCommandsEnabled = e.target.checked;
      if (settings.voiceCommandsEnabled) {
        initVoiceCommands();
        showVoiceCommandsStatus('Voice commands active. Say "help" for commands.', 'success');
        announceToScreenReader('Voice commands enabled. Say help for available commands.');
      } else {
        stopVoiceCommands();
        showVoiceCommandsStatus('Voice commands disabled', 'info');
        announceToScreenReader('Voice commands disabled');
      }
      saveSettings();
    });

    // Audio Descriptions toggle
    panel.querySelector('#audioDescToggle').addEventListener('change', (e) => {
      settings.audioDescriptions = e.target.checked;
      if (settings.audioDescriptions) {
        addImageDescriptions();
        announceToScreenReader('Audio descriptions enabled for images');
      }
      saveSettings();
    });

    // Line Focus toggle
    panel.querySelector('#lineFocusToggle').addEventListener('change', (e) => {
      settings.lineFocus = e.target.checked;
      document.body.classList.toggle('line-focus-mode', settings.lineFocus);
      if (settings.lineFocus) {
        enableLineFocus();
        announceToScreenReader('Line focus enabled');
      } else {
        disableLineFocus();
        announceToScreenReader('Line focus disabled');
      }
      saveSettings();
    });

    // Dyslexia Font toggle
    panel.querySelector('#dyslexiaFontToggle').addEventListener('change', (e) => {
      settings.dyslexiaFont = e.target.checked;
      document.body.classList.toggle('dyslexia-font', settings.dyslexiaFont);
      if (settings.dyslexiaFont) {
        announceToScreenReader('Dyslexia friendly font enabled');
      } else {
        announceToScreenReader('Dyslexia font disabled');
      }
      saveSettings();
    });

    // Sticky Keys toggle
    panel.querySelector('#stickyKeysToggle').addEventListener('change', (e) => {
      settings.stickyKeys = e.target.checked;
      document.body.classList.toggle('sticky-keys-hints', settings.stickyKeys);
      if (settings.stickyKeys) {
        addKeyboardShortcutsHints();
        announceToScreenReader('Keyboard shortcut hints enabled');
      } else {
        removeKeyboardShortcutsHints();
        announceToScreenReader('Keyboard hints disabled');
      }
      saveSettings();
    });

    // Color Blind Mode toggle
    panel.querySelector('#colorBlindToggle').addEventListener('change', (e) => {
      settings.colorBlindMode = e.target.checked;
      document.body.classList.toggle('color-blind-mode', settings.colorBlindMode);
      if (settings.colorBlindMode) {
        addColorBlindIndicators();
        announceToScreenReader('Color blind mode enabled with pattern indicators');
      } else {
        removeColorBlindIndicators();
        announceToScreenReader('Color blind mode disabled');
      }
      saveSettings();
    });

    // Quick action buttons
    panel.querySelector('#skipToMainBtn').addEventListener('click', skipToMain);

    // Keyboard navigation
    panel.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closePanel();
      }
    });
  }

  function createFloatingButton() {
    const btn = document.createElement('button');
    btn.className = 'accessibility-btn';
    btn.setAttribute('aria-label', 'Open accessibility settings');
    btn.setAttribute('title', 'Accessibility Settings');
    btn.innerHTML = '♿';
    btn.addEventListener('click', openPanel);
    document.body.appendChild(btn);
  }

  function createSkipLink() {
    const skipLink = document.createElement('a');
    skipLink.href = '#main-content';
    skipLink.className = 'skip-link';
    skipLink.textContent = 'Skip to Main Content';
    document.body.insertBefore(skipLink, document.body.firstChild);

    // Add id to main content if it doesn't exist
    const mainContent = document.querySelector('.main-content') || document.querySelector('main');
    if (mainContent && !mainContent.id) {
      mainContent.id = 'main-content';
    }
  }

  // ==================== Panel Controls ====================
  function openPanel() {
    const panel = document.getElementById('accessibilityPanel');
    const overlay = document.getElementById('accessibilityOverlay');
    panel.classList.add('open');
    overlay.classList.add('show');
    document.body.style.overflow = 'hidden';
    
    // Focus management
    const closeBtn = panel.querySelector('.accessibility-close');
    closeBtn.focus();

    // Trap focus
    trapFocus(panel);
  }

  function closePanel() {
    const panel = document.getElementById('accessibilityPanel');
    const overlay = document.getElementById('accessibilityOverlay');
    panel.classList.remove('open');
    overlay.classList.remove('show');
    document.body.style.overflow = '';

    // Return focus to button
    const btn = document.querySelector('.accessibility-btn');
    if (btn) btn.focus();
  }

  function updatePanelUI() {
    const panel = document.getElementById('accessibilityPanel');
    if (!panel) return;

    // Update font size buttons
    panel.querySelectorAll('.font-size-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.size === settings.fontScale);
      btn.setAttribute('aria-pressed', btn.dataset.size === settings.fontScale);
    });

    // Update toggles
    const hcToggle = panel.querySelector('#highContrastToggle');
    if (hcToggle) hcToggle.checked = settings.highContrast;

    const ltToggle = panel.querySelector('#largeTargetsToggle');
    if (ltToggle) ltToggle.checked = settings.largeTargets;

    const rmToggle = panel.querySelector('#reducedMotionToggle');
    if (rmToggle) rmToggle.checked = settings.reducedMotion;
    
    const ttsToggle = panel.querySelector('#ttsToggle');
    if (ttsToggle) ttsToggle.checked = settings.ttsEnabled;
    
    const voiceCmdToggle = panel.querySelector('#voiceCommandsToggle');
    if (voiceCmdToggle) voiceCmdToggle.checked = settings.voiceCommandsEnabled;
    
    const audioDescToggle = panel.querySelector('#audioDescToggle');
    if (audioDescToggle) audioDescToggle.checked = settings.audioDescriptions;
    
    const lineFocusToggle = panel.querySelector('#lineFocusToggle');
    if (lineFocusToggle) lineFocusToggle.checked = settings.lineFocus;
    
    const dyslexiaToggle = panel.querySelector('#dyslexiaFontToggle');
    if (dyslexiaToggle) dyslexiaToggle.checked = settings.dyslexiaFont;
    
    const stickyKeysToggle = panel.querySelector('#stickyKeysToggle');
    if (stickyKeysToggle) stickyKeysToggle.checked = settings.stickyKeys;
    
    const colorBlindToggle = panel.querySelector('#colorBlindToggle');
    if (colorBlindToggle) colorBlindToggle.checked = settings.colorBlindMode;
  }

  function trapFocus(element) {
    const focusableElements = element.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const firstFocusable = focusableElements[0];
    const lastFocusable = focusableElements[focusableElements.length - 1];

    element.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;

      if (e.shiftKey && document.activeElement === firstFocusable) {
        e.preventDefault();
        lastFocusable.focus();
      } else if (!e.shiftKey && document.activeElement === lastFocusable) {
        e.preventDefault();
        firstFocusable.focus();
      }
    });
  }

  // ==================== Text-to-Speech ====================
  let ttsClickListenersAdded = false;
  let clickCount = 0;
  let lastClickTarget = null;
  let clickTimer = null;
  const TRIPLE_CLICK_DELAY = 400; // ms between clicks
  
  function addTTSHoverListeners() {
    if (ttsClickListenersAdded) return;
    
    // Add triple-click listener to document
    document.addEventListener('click', handleTTSClick, true);
    ttsClickListenersAdded = true;
    
    // Announce to screen readers that TTS is enabled
    announceToScreenReader('Text to speech enabled. Triple-click on any text to hear it read aloud.');
  }
  
  function removeTTSHoverListeners() {
    document.removeEventListener('click', handleTTSClick, true);
    ttsClickListenersAdded = false;
    clickCount = 0;
    lastClickTarget = null;
    if (clickTimer) {
      clearTimeout(clickTimer);
      clickTimer = null;
    }
    
    // Remove any TTS buttons that might exist
    document.querySelectorAll('.tts-read-btn').forEach(btn => btn.remove());
  }
  
  function announceToScreenReader(message) {
    // Create a live region for screen reader announcements
    let announcer = document.getElementById('tts-announcer');
    if (!announcer) {
      announcer = document.createElement('div');
      announcer.id = 'tts-announcer';
      announcer.setAttribute('role', 'status');
      announcer.setAttribute('aria-live', 'polite');
      announcer.setAttribute('aria-atomic', 'true');
      announcer.className = 'sr-only';
      document.body.appendChild(announcer);
    }
    announcer.textContent = message;
  }
  
  function handleTTSClick(e) {
    if (!settings.ttsEnabled) return;
    
    // Skip if clicking in accessibility panel or buttons
    if (e.target.closest('.accessibility-panel') || 
        e.target.closest('.accessibility-btn') ||
        e.target.closest('.tts-read-btn')) return;
    
    const target = e.target;
    
    // Check if same element clicked
    if (lastClickTarget !== target) {
      clickCount = 1;
      lastClickTarget = target;
    } else {
      clickCount++;
    }
    
    // Clear previous timer
    if (clickTimer) {
      clearTimeout(clickTimer);
    }
    
    // Set new timer to reset click count
    clickTimer = setTimeout(() => {
      clickCount = 0;
      lastClickTarget = null;
    }, TRIPLE_CLICK_DELAY);
    
    // Check for triple click
    if (clickCount === 3) {
      // Triple click detected!
      clearTimeout(clickTimer);
      clickCount = 0;
      lastClickTarget = null;
      
      // Get text from the clicked element or its parent
      const textElement = findReadableParent(target);
      if (textElement) {
        const text = getElementText(textElement);
        if (text && text.length >= 3) {
          readText(text);
          // Visual/audio feedback
          showTTSTripleClickFeedback(textElement);
        }
      }
    }
  }
  
  function findReadableParent(element) {
    // Walk up the DOM to find an element with meaningful text
    let current = element;
    const skipTags = ['SCRIPT', 'STYLE', 'NOSCRIPT', 'BUTTON', 'A', 'INPUT', 'TEXTAREA'];
    
    while (current && current !== document.body) {
      if (!skipTags.includes(current.tagName)) {
        const text = getElementText(current);
        if (text && text.trim().length >= 10) {
          return current;
        }
      }
      current = current.parentElement;
    }
    return null;
  }
  
  function showTTSTripleClickFeedback(element) {
    // Add CSS class for visual feedback
    element.classList.add('tts-reading');
    
    // Remove after 1 second
    setTimeout(() => {
      element.classList.remove('tts-reading');
    }, 1000);
    
    // Announce to screen reader
    announceToScreenReader('Reading text aloud...');
  }
  
  function getElementText(element) {
    if (!element) return '';
    // Get text content, excluding scripts/styles and nested buttons
    const clone = element.cloneNode(true);
    const toRemove = clone.querySelectorAll('script, style, .tts-read-btn, .accessibility-panel, .accessibility-btn, .tts-read-highlight');
    toRemove.forEach(s => s.remove());
    return clone.textContent.trim();
  }
  
  function readText(text) {
    if (!speechSynthesis) {
      showTTSStatus('Text-to-speech not supported in this browser.', 'error');
      return;
    }

    // Stop any current speech
    speechSynthesis.cancel();

    if (text) {
      const utterance = new SpeechSynthesisUtterance(text.substring(0, 500)); // Limit to 500 chars
      utterance.lang = document.documentElement.lang || 'en';
      utterance.rate = 1;
      utterance.pitch = 1;
      
      speechSynthesis.speak(utterance);
    }
  }
  
  function showTTSStatus(message, type) {
    const statusEl = document.getElementById('ttsStatus');
    if (!statusEl) return;
    
    statusEl.textContent = message;
    statusEl.style.display = 'block';
    
    if (type === 'error') {
      statusEl.style.background = '#fee';
      statusEl.style.color = '#c33';
      statusEl.style.border = '1px solid #fcc';
    } else if (type === 'success') {
      statusEl.style.background = '#efe';
      statusEl.style.color = '#3c3';
      statusEl.style.border = '1px solid #cfc';
    } else {
      statusEl.style.background = '#f5f5f5';
      statusEl.style.color = '#666';
      statusEl.style.border = '1px solid #ddd';
    }
    
    // Auto-hide after 3 seconds
    setTimeout(() => {
      statusEl.style.display = 'none';
    }, 3000);
  }
  
  // Read entire page (for keyboard shortcut or API)
  function readPage() {
    if (!speechSynthesis) {
      showTTSStatus('Text-to-speech not supported', 'error');
      return;
    }
    
    // Get main content text
    const mainContent = document.querySelector('#main-content') || document.querySelector('main') || document.body;
    const text = getElementText(mainContent);
    
    if (text) {
      readText(text.substring(0, 1000)); // Limit to 1000 chars for full page
    }
  }

  function stopSpeaking() {
    if (speechSynthesis) {
      speechSynthesis.cancel();
    }
  }

  // ==================== Voice Input ====================
  function initVoiceRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const voiceStatus = document.getElementById('voiceStatus');
    
    if (!SpeechRecognition) {
      console.warn('Speech recognition not supported');
      showVoiceStatus('Voice input not supported in this browser. Use Chrome or Edge.', 'error');
      return;
    }

    // Check if running on HTTP (not HTTPS) - Speech API requires HTTPS
    if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost') {
      console.warn('Speech recognition requires HTTPS');
      showVoiceStatus('Voice input requires a secure HTTPS connection.', 'error');
      return;
    }

    try {
      recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = document.documentElement.lang || 'en-US';

      recognition.onresult = (event) => {
        const results = event.results;
        if (results.length > 0 && activeInput) {
          const transcript = results[0][0].transcript;
          activeInput.value = transcript;
          activeInput.dispatchEvent(new Event('input', { bubbles: true }));
          
          // Also trigger change event for form validation
          activeInput.dispatchEvent(new Event('change', { bubbles: true }));
        }
      };

      recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        let errorMsg = 'Voice input error';
        
        switch(event.error) {
          case 'not-allowed':
            errorMsg = 'Microphone permission denied. Please allow microphone access.';
            break;
          case 'no-speech':
            errorMsg = 'No speech detected. Try speaking louder or closer to the mic.';
            break;
          case 'network':
            errorMsg = 'Network error. Check your internet connection.';
            break;
          case 'aborted':
            errorMsg = 'Voice input was cancelled.';
            break;
          default:
            errorMsg = `Voice input error: ${event.error}`;
        }
        
        showVoiceStatus(errorMsg, 'error');
        
        if (activeInput) {
          const micBtn = activeInput.parentElement?.querySelector('.mic-btn');
          if (micBtn) micBtn.classList.remove('listening');
        }
      };

      recognition.onend = () => {
        if (activeInput) {
          const micBtn = activeInput.parentElement?.querySelector('.mic-btn');
          if (micBtn) micBtn.classList.remove('listening');
        }
      };

      showVoiceStatus('Voice input is ready! Click 🎤 on any text field.', 'success');
    } catch (e) {
      console.error('Failed to initialize speech recognition:', e);
      showVoiceStatus('Failed to initialize voice input.', 'error');
    }
  }

  function showVoiceStatus(message, type) {
    const statusEl = document.getElementById('voiceStatus');
    if (!statusEl) return;
    
    statusEl.textContent = message;
    statusEl.style.display = 'block';
    
    if (type === 'error') {
      statusEl.style.background = '#fee';
      statusEl.style.color = '#c33';
      statusEl.style.border = '1px solid #fcc';
    } else if (type === 'success') {
      statusEl.style.background = '#efe';
      statusEl.style.color = '#3c3';
      statusEl.style.border = '1px solid #cfc';
    } else {
      statusEl.style.background = '#f5f5f5';
      statusEl.style.color = '#666';
      statusEl.style.border = '1px solid #ddd';
    }
  }

  function addInputMicButtons() {
    // Add mic buttons to text inputs and textareas
    const textInputs = document.querySelectorAll('input[type="text"], input[type="search"], input:not([type]), textarea');
    
    let addedCount = 0;
    
    textInputs.forEach(input => {
      // Skip if already wrapped or in accessibility panel
      if (input.closest('.input-with-mic') || input.closest('.accessibility-panel')) return;
      
      // Skip hidden inputs
      if (input.offsetParent === null) return;

      const wrapper = document.createElement('div');
      wrapper.className = 'input-with-mic';
      wrapper.style.position = 'relative';
      wrapper.style.display = 'flex';
      wrapper.style.alignItems = 'center';
      
      // If input has a parent with positioning, ensure wrapper inherits it
      const parent = input.parentNode;
      if (parent) {
        parent.insertBefore(wrapper, input);
        wrapper.appendChild(input);

        const micBtn = document.createElement('button');
        micBtn.type = 'button';
        micBtn.className = 'mic-btn';
        micBtn.innerHTML = '🎤';
        micBtn.setAttribute('aria-label', 'Use voice input');
        micBtn.setAttribute('title', 'Voice input (click and speak)');
        
        micBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          
          if (!recognition) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SpeechRecognition) {
              alert('Voice input is not supported in your browser. Please use Chrome or Edge.');
            } else if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost') {
              alert('Voice input requires a secure HTTPS connection.');
            } else {
              alert('Voice input is not available. Please check microphone permissions.');
            }
            return;
          }

          if (micBtn.classList.contains('listening')) {
            try {
              recognition.stop();
            } catch(e) {}
            micBtn.classList.remove('listening');
            showVoiceStatus('Voice input stopped', 'info');
          } else {
            activeInput = input;
            micBtn.classList.add('listening');
            
            // Clear previous value if empty
            if (!input.value.trim()) {
              input.placeholder = 'Listening... Speak now';
            }
            
            try {
              recognition.start();
              showVoiceStatus('Listening... Speak now', 'info');
            } catch(e) {
              console.error('Failed to start recognition:', e);
              micBtn.classList.remove('listening');
              showVoiceStatus('Failed to start voice input. Try again.', 'error');
            }
          }
        });

        wrapper.appendChild(micBtn);
        addedCount++;
      }
    });
    
    console.log(`Added mic buttons to ${addedCount} inputs`);
  }

  // ==================== Quick Actions ====================
  function skipToMain() {
    const mainContent = document.getElementById('main-content');
    if (mainContent) {
      mainContent.setAttribute('tabindex', '-1');
      mainContent.focus();
      mainContent.scrollIntoView({ behavior: 'smooth' });
    }
    closePanel();
  }

  // ==================== Mutation Observer ====================
  function observeMutations() {
    const observer = new MutationObserver((mutations) => {
      // Add mic buttons to new inputs
      addInputMicButtons();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  // ==================== NEW ACCESSIBILITY FEATURES ====================
  
  // ----- Voice Commands for Blind Users -----
  function initVoiceCommands() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      showVoiceCommandsStatus('Voice commands not supported. Use Chrome/Edge.', 'error');
      return;
    }
    
    if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost') {
      showVoiceCommandsStatus('Voice commands require HTTPS or localhost', 'error');
      return;
    }
    
    try {
      voiceCommandRecognition = new SpeechRecognition();
      voiceCommandRecognition.continuous = true;
      voiceCommandRecognition.interimResults = false;
      voiceCommandRecognition.lang = document.documentElement.lang || 'en-US';
      
      let restartTimeout = null;
      
      voiceCommandRecognition.onresult = (event) => {
        const command = event.results[event.results.length - 1][0].transcript.toLowerCase().trim();
        console.log('[Voice Command] Heard:', command);
        executeVoiceCommand(command);
      };
      
      voiceCommandRecognition.onerror = (event) => {
        console.error('[Voice Command] Error:', event.error);
        if (event.error === 'not-allowed') {
          showVoiceCommandsStatus('Microphone permission denied. Please allow microphone access.', 'error');
          announceToScreenReader('Microphone permission denied for voice commands');
        } else if (event.error === 'no-speech') {
          console.log('[Voice Command] No speech detected, continuing...');
          // Auto-restart on no-speech
          if (settings.voiceCommandsEnabled && voiceCommandRecognition) {
            try {
              voiceCommandRecognition.stop();
            } catch(e) {}
            restartTimeout = setTimeout(() => {
              if (settings.voiceCommandsEnabled) {
                try {
                  voiceCommandRecognition.start();
                  console.log('[Voice Command] Auto-restarted after no-speech');
                } catch(e) {
                  console.error('[Voice Command] Failed to restart:', e);
                }
              }
            }, 500);
          }
        } else if (event.error === 'aborted') {
          console.log('[Voice Command] Recognition aborted');
        } else {
          showVoiceCommandsStatus(`Voice command error: ${event.error}`, 'error');
        }
      };
      
      voiceCommandRecognition.onend = () => {
        console.log('[Voice Command] Recognition ended');
        // Auto-restart if still enabled and not manually stopped
        if (settings.voiceCommandsEnabled && voiceCommandRecognition) {
          restartTimeout = setTimeout(() => {
            try {
              if (settings.voiceCommandsEnabled) {
                voiceCommandRecognition.start();
                console.log('[Voice Command] Auto-restarted');
              }
            } catch(e) {
              console.error('[Voice Command] Failed to auto-restart:', e);
            }
          }, 300);
        }
      };
      
      voiceCommandRecognition.onstart = () => {
        console.log('[Voice Command] Recognition started');
        document.body.classList.add('voice-commands-active');
      };
      
      voiceCommandRecognition.start();
      
      // Announce available commands
      setTimeout(() => {
        announceToScreenReader('Voice commands active. Say: go home, create report, read page, stop, or help');
      }, 1000);
      
    } catch (e) {
      console.error('Failed to init voice commands:', e);
      showVoiceCommandsStatus('Failed to start voice commands', 'error');
      announceToScreenReader('Failed to start voice commands');
    }
  }
  
  function stopVoiceCommands() {
    document.body.classList.remove('voice-commands-active');
    if (voiceCommandRecognition) {
      try {
        voiceCommandRecognition.stop();
      } catch(e) {}
      // Don't null it immediately to prevent auto-restart
      const oldRecognition = voiceCommandRecognition;
      voiceCommandRecognition = null;
      setTimeout(() => {
        try {
          oldRecognition.abort();
        } catch(e) {}
      }, 500);
    }
  }
  
  function executeVoiceCommand(command) {
    // Navigation commands (using index.html instead of main.html for frontend-only version)
    if (command.includes('home') || command.includes('go home')) {
      announceToScreenReader('Going to home page');
      window.location.href = 'index.html';
    }
    else if (command.includes('create') || command.includes('report') || command.includes('complaint')) {
      announceToScreenReader('Opening create report page');
      window.location.href = 'create.html';
    }
    else if (command.includes('profile')) {
      announceToScreenReader('Going to profile');
      window.location.href = 'profile.html';
    }
    // Action commands
    else if (command.includes('read page') || command.includes('read all')) {
      announceToScreenReader('Reading entire page');
      readPage();
    }
    else if (command.includes('stop') || command.includes('be quiet')) {
      stopSpeaking();
      announceToScreenReader('Stopped speaking');
    }
    else if (command.includes('help') || command.includes('commands')) {
      const helpText = 'Available commands: Go home, Create report, Profile, Read page, Stop, and Help';
      announceToScreenReader(helpText);
      readText(helpText);
    }
    else if (command.includes('scroll down')) {
      window.scrollBy(0, 500);
      announceToScreenReader('Scrolled down');
    }
    else if (command.includes('scroll up')) {
      window.scrollBy(0, -500);
      announceToScreenReader('Scrolled up');
    }
    else if (command.includes('skip') || command.includes('main content')) {
      skipToMain();
    }
    else {
      // Unknown command - don't frustrate user
      console.log('Unknown command:', command);
    }
  }
  
  function showVoiceCommandsStatus(message, type) {
    const statusEl = document.getElementById('voiceCommandsStatus');
    if (!statusEl) return;
    
    statusEl.textContent = message;
    statusEl.style.display = 'block';
    
    if (type === 'error') {
      statusEl.style.background = '#fee';
      statusEl.style.color = '#c33';
      statusEl.style.border = '1px solid #fcc';
    } else if (type === 'success') {
      statusEl.style.background = '#efe';
      statusEl.style.color = '#3c3';
      statusEl.style.border = '1px solid #cfc';
    }
    
    setTimeout(() => {
      statusEl.style.display = 'none';
    }, 5000);
  }
  
  // ----- Audio Descriptions for Images -----
  function addImageDescriptions() {
    document.querySelectorAll('img').forEach(img => {
      if (!img.alt || img.alt === '') {
        img.alt = 'Image: ' + (img.src.split('/').pop() || 'unnamed image');
      }
      img.setAttribute('role', 'img');
      
      // Add focus listener to announce image
      img.addEventListener('focus', () => {
        if (settings.audioDescriptions) {
          announceToScreenReader('Image: ' + img.alt);
        }
      });
      img.setAttribute('tabindex', '0');
    });
  }
  
  // ----- Line Focus (Reading aid) -----
  function enableLineFocus() {
    // Create line focus indicator
    lineFocusIndicator = document.createElement('div');
    lineFocusIndicator.className = 'line-focus-indicator';
    lineFocusIndicator.id = 'lineFocusIndicator';
    document.body.appendChild(lineFocusIndicator);
    
    document.addEventListener('mousemove', handleLineFocus, true);
  }
  
  function disableLineFocus() {
    if (lineFocusIndicator) {
      lineFocusIndicator.remove();
      lineFocusIndicator = null;
    }
    document.removeEventListener('mousemove', handleLineFocus, true);
  }
  
  function handleLineFocus(e) {
    if (!settings.lineFocus) return;
    
    const target = e.target;
    const line = findLineAtPosition(e.clientY);
    
    if (line && lineFocusIndicator) {
      const rect = line.getBoundingClientRect();
      lineFocusIndicator.style.top = (rect.top + window.scrollY) + 'px';
      lineFocusIndicator.style.height = rect.height + 'px';
      lineFocusIndicator.style.display = 'block';
    }
  }
  
  function findLineAtPosition(y) {
    // Find the text line at the given Y position
    const range = document.caretRangeFromPoint ? 
      document.caretRangeFromPoint(window.innerWidth / 2, y) :
      document.caretPositionFromPoint ? 
        document.caretPositionFromPoint(window.innerWidth / 2, y) : null;
    
    if (range) {
      const node = range.startContainer;
      return node.parentElement;
    }
    return null;
  }
  
  // ----- Keyboard Shortcuts Hints -----
  function addKeyboardShortcutsHints() {
    // Try multiple selectors to find navigation elements
    const shortcuts = [
      { 
        selectors: ['a[href="index.html"]', '#navHome', '.sidebar a:first-child', 'a:has(#navHome)'], 
        key: 'Alt+1', 
        desc: 'Home' 
      },
      { 
        selectors: ['a[href="create.html"]', '#navCreate', 'a:has(#navCreate)', '.sidebar a[href*="create"]'], 
        key: 'Alt+2', 
        desc: 'Create Report' 
      },
      { 
        selectors: ['a[href="profile.html"]', '#navProfile', 'a:has(#navProfile)', '.sidebar a[href*="profile"]'], 
        key: 'Alt+3', 
        desc: 'Profile' 
      },
      { 
        selectors: ['.accessibility-btn', '#accessibilityBtn', '[aria-label*="accessibility" i]'], 
        key: 'Alt+A', 
        desc: 'Accessibility' 
      }
    ];
    
    shortcuts.forEach(({ selectors, key, desc }) => {
      let el = null;
      // Try each selector until we find a match
      for (const selector of selectors) {
        try {
          el = document.querySelector(selector);
          if (el) break;
        } catch (e) {
          // Invalid selector, skip
          continue;
        }
      }
      if (el) {
        el.setAttribute('title', `${desc} (${key})`);
        el.setAttribute('data-shortcut', key);
        el.classList.add('has-shortcut');
        console.log(`[Accessibility] Added shortcut ${key} to`, el);
      } else {
        console.warn(`[Accessibility] Could not find element for shortcut ${key}`);
      }
    });
    
    // Add global keyboard shortcuts - use capture to catch before other handlers
    document.addEventListener('keydown', handleGlobalShortcuts, true);
    console.log('[Accessibility] Global keyboard shortcuts registered');
  }
  
  function removeKeyboardShortcutsHints() {
    document.querySelectorAll('.has-shortcut').forEach(el => {
      el.removeAttribute('data-shortcut');
      el.classList.remove('has-shortcut');
    });
    document.removeEventListener('keydown', handleGlobalShortcuts);
  }
  
  function handleGlobalShortcuts(e) {
    if (!settings.stickyKeys) {
      console.log('[Accessibility] Sticky keys disabled, ignoring shortcut');
      return;
    }
    
    // Only handle if Alt is pressed (and not Ctrl or Shift to avoid conflicts)
    if (e.altKey && !e.ctrlKey && !e.shiftKey) {
      console.log('[Accessibility] Key pressed with Alt:', e.key);
      
      switch(e.key) {
        case '1':
          e.preventDefault();
          e.stopPropagation();
          console.log('[Accessibility] Navigating to Home');
          announceToScreenReader('Opening home page');
          window.location.href = 'index.html';
          break;
        case '2':
          e.preventDefault();
          e.stopPropagation();
          console.log('[Accessibility] Navigating to Create');
          announceToScreenReader('Opening create report page');
          window.location.href = 'create.html';
          break;
        case '3':
          e.preventDefault();
          e.stopPropagation();
          console.log('[Accessibility] Navigating to Profile');
          announceToScreenReader('Opening profile page');
          window.location.href = 'profile.html';
          break;
        case 'a':
        case 'A':
          e.preventDefault();
          e.stopPropagation();
          console.log('[Accessibility] Opening accessibility panel');
          openPanel();
          break;
      }
    }
  }
  
  // ----- Color Blind Mode -----
  function addColorBlindIndicators() {
    // Add patterns/text to color-coded elements
    document.querySelectorAll('.vote-btn, .complaint-card, .status-icon').forEach(el => {
      const bgColor = window.getComputedStyle(el).backgroundColor;
      
      // Add pattern class based on color
      if (bgColor.includes('green') || bgColor.includes('71')) {
        el.classList.add('cb-pattern-success');
        if (!el.querySelector('.cb-indicator')) {
          const indicator = document.createElement('span');
          indicator.className = 'cb-indicator';
          indicator.textContent = ' ✓';
          indicator.setAttribute('aria-label', 'Success status');
          el.appendChild(indicator);
        }
      } else if (bgColor.includes('red') || bgColor.includes('red')) {
        el.classList.add('cb-pattern-error');
        if (!el.querySelector('.cb-indicator')) {
          const indicator = document.createElement('span');
          indicator.className = 'cb-indicator';
          indicator.textContent = ' ✕';
          indicator.setAttribute('aria-label', 'Error status');
          el.appendChild(indicator);
        }
      }
    });
  }
  
  function removeColorBlindIndicators() {
    document.querySelectorAll('.cb-pattern-success, .cb-pattern-error').forEach(el => {
      el.classList.remove('cb-pattern-success', 'cb-pattern-error');
      const indicator = el.querySelector('.cb-indicator');
      if (indicator) indicator.remove();
    });
  }

  // ==================== Public API ====================
  window.AccessibilityPanel = {
    open: openPanel,
    close: closePanel,
    readText: readText,
    stopSpeaking: stopSpeaking,
    initVoiceCommands: initVoiceCommands,
    stopVoiceCommands: stopVoiceCommands,
    announceToScreenReader: announceToScreenReader,
    getSettings: () => ({ ...settings }),
    reset: () => {
      settings = {
        fontScale: 'A',
        highContrast: false,
        largeTargets: false,
        reducedMotion: false,
        ttsEnabled: false,
        voiceCommandsEnabled: false,
        dyslexiaFont: false,
        lineFocus: false,
        stickyKeys: false,
        audioDescriptions: false,
        colorBlindMode: false
      };
      applySettings();
      saveSettings();
    }
  };

  // ==================== Initialize ====================
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      init();
      observeMutations();
    });
  } else {
    init();
    observeMutations();
  }

})();
