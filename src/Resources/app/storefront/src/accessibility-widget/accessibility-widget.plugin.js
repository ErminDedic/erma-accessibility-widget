import Plugin from 'src/plugin-system/plugin.class';
import {
    applyState,
    loadState,
    resetState,
    saveState,
} from './accessibility-state';

/**
 * @sw-package framework
 */
export default class AccessibilityWidgetPlugin extends Plugin {
    static options = {
        storageKey: 'erma-a11y-settings',
        position: 'right',
        readingGuideHeight: 40,
        readingMaskRadius: 120,
    };

    init() {
        this._state = loadState(this.options.storageKey);
        this._toggle = this.el.querySelector('.js-erma-a11y-toggle');
        this._panel = this.el.querySelector('.js-erma-a11y-panel');
        this._close = this.el.querySelector('.js-erma-a11y-close');
        this._reset = this.el.querySelector('.js-erma-a11y-reset');
        this._optionButtons = this.el.querySelectorAll('.erma-a11y-widget__option');
        this._checkboxes = this.el.querySelectorAll('.erma-a11y-widget__checkbox');
        this._lastFocusedElement = null;

        this._createOverlays();
        this._syncUiFromState();
        applyState(this._state);
        this._registerEvents();
    }

    _createOverlays() {
        this._overlayContainer = document.createElement('div');
        this._overlayContainer.className = 'erma-a11y-overlays';
        this._overlayContainer.setAttribute('aria-hidden', 'true');

        this._readingGuide = document.createElement('div');
        this._readingGuide.className = 'erma-a11y-reading-guide-bar';
        this._readingGuide.hidden = true;
        this._overlayContainer.appendChild(this._readingGuide);

        this._readingMask = document.createElement('div');
        this._readingMask.className = 'erma-a11y-reading-mask-overlay';
        this._readingMask.hidden = true;
        this._overlayContainer.appendChild(this._readingMask);

        document.body.appendChild(this._overlayContainer);
    }

    _registerEvents() {
        this._toggle.addEventListener('click', this._togglePanel.bind(this));
        this._close.addEventListener('click', this._closePanel.bind(this));
        this._reset.addEventListener('click', this._onReset.bind(this));

        this._optionButtons.forEach((button) => {
            button.addEventListener('click', this._onOptionClick.bind(this));
        });

        this._checkboxes.forEach((checkbox) => {
            checkbox.addEventListener('change', this._onCheckboxChange.bind(this));
        });

        document.addEventListener('keydown', this._onKeydown.bind(this));
        document.addEventListener('mousemove', this._onMouseMove.bind(this));
    }

    _onKeydown(event) {
        if (event.key === 'Escape' && this._isPanelOpen()) {
            event.preventDefault();
            this._closePanel();
        }
    }

    _onMouseMove(event) {
        if (this._state.readingGuide) {
            const height = this.options.readingGuideHeight;
            this._readingGuide.style.transform = `translateY(${event.clientY - height / 2}px)`;
        }

        if (this._state.readingMask) {
            const radius = this.options.readingMaskRadius;
            this._readingMask.style.setProperty('--erma-a11y-mask-x', `${event.clientX}px`);
            this._readingMask.style.setProperty('--erma-a11y-mask-y', `${event.clientY}px`);
            this._readingMask.style.setProperty('--erma-a11y-mask-radius', `${radius}px`);
        }
    }

    _onOptionClick(event) {
        const button = event.currentTarget;
        const group = button.closest('[data-feature]');
        const feature = group.dataset.feature;
        const value = button.dataset.value;
        const isActive = button.classList.contains('is-active');

        if (isActive) {
            this._state[feature] = null;
        } else {
            this._state[feature] = feature === 'textSize' ? Number(value) : value;

            if (feature === 'highContrast' && this._state.darkMode) {
                this._state.darkMode = false;
            }
        }

        this._persistAndApply();
    }

    _onCheckboxChange(event) {
        const checkbox = event.currentTarget;
        const feature = checkbox.dataset.feature;
        this._state[feature] = checkbox.checked;

        if (feature === 'darkMode' && checkbox.checked) {
            this._state.highContrast = null;
        }

        if (feature === 'readingGuide' && checkbox.checked) {
            this._state.readingMask = false;
        }

        if (feature === 'readingMask' && checkbox.checked) {
            this._state.readingGuide = false;
        }

        this._persistAndApply();
    }

    _onReset() {
        this._state = resetState(this.options.storageKey);
        this._syncUiFromState();
        this._updateOverlays();
        this.$emitter.publish('onReset');
    }

    _persistAndApply() {
        saveState(this.options.storageKey, this._state);
        applyState(this._state);
        this._syncUiFromState();
        this._updateOverlays();
        this.$emitter.publish('onStateChange', { state: this._state });
    }

    _syncUiFromState() {
        this._optionButtons.forEach((button) => {
            const group = button.closest('[data-feature]');
            const feature = group.dataset.feature;
            const value = button.dataset.value;
            const stateValue = this._state[feature];
            const comparableValue = feature === 'textSize' ? Number(value) : value;

            button.classList.toggle('is-active', stateValue === comparableValue);
            button.setAttribute('aria-pressed', stateValue === comparableValue ? 'true' : 'false');
        });

        this._checkboxes.forEach((checkbox) => {
            const feature = checkbox.dataset.feature;
            checkbox.checked = Boolean(this._state[feature]);
        });
    }

    _updateOverlays() {
        const guideActive = Boolean(this._state.readingGuide);
        const maskActive = Boolean(this._state.readingMask);

        this._readingGuide.hidden = !guideActive;
        this._readingMask.hidden = !maskActive;
    }

    _togglePanel() {
        if (this._isPanelOpen()) {
            this._closePanel();
            return;
        }

        this._openPanel();
    }

    _openPanel() {
        this._lastFocusedElement = document.activeElement;
        this._panel.hidden = false;
        this._toggle.setAttribute('aria-expanded', 'true');
        this._updateToggleLabel(true);
        this._close.focus();
        this.$emitter.publish('onOpenPanel');
    }

    _closePanel() {
        this._panel.hidden = true;
        this._toggle.setAttribute('aria-expanded', 'false');
        this._updateToggleLabel(false);

        if (this._lastFocusedElement && this._lastFocusedElement !== this._close) {
            this._lastFocusedElement.focus();
        } else {
            this._toggle.focus();
        }

        this.$emitter.publish('onClosePanel');
    }

    _updateToggleLabel(isOpen) {
        const openLabel = this._toggle.dataset.labelOpen;
        const closeLabel = this._toggle.dataset.labelClose;

        if (openLabel && closeLabel) {
            this._toggle.setAttribute('aria-label', isOpen ? closeLabel : openLabel);
        }
    }

    _isPanelOpen() {
        return !this._panel.hidden;
    }

    destroy() {
        this._overlayContainer?.remove();

        super.destroy();
    }
}
