const DEFAULT_DURATION_MS = 3000;
const FADE_OUT_MS = 180;
const TOUCH_MOVE_THRESHOLD_PX = 10;

const TONE_ICONS = {
    good: 'fa-circle-check',
    bad: 'fa-circle-exclamation',
    neutral: 'fa-circle-info'
};

let _activeToastEl = null;
let _leavingToastEl = null;
let _fadeTimer = null;
let _removeTimer = null;
let _leaveRemoveTimer = null;
let _dismissListenerActive = false;
let _touchState = null;

function _clearTimers() {
    if (_fadeTimer !== null) {
        clearTimeout(_fadeTimer);
        _fadeTimer = null;
    }
    if (_removeTimer !== null) {
        clearTimeout(_removeTimer);
        _removeTimer = null;
    }
    if (_leaveRemoveTimer !== null) {
        clearTimeout(_leaveRemoveTimer);
        _leaveRemoveTimer = null;
    }
}

function _detachGlobalClickDismiss() {
    _touchState = null;
    if (_dismissListenerActive && typeof document !== 'undefined') {
        document.removeEventListener('click', _handleGlobalDismissClick, true);
        document.removeEventListener('touchstart', _handleGlobalTouchStart, true);
        document.removeEventListener('touchmove', _handleGlobalTouchMove, true);
        document.removeEventListener('touchend', _handleGlobalTouchEnd, true);
        document.removeEventListener('touchcancel', _handleGlobalTouchCancel, true);
        _dismissListenerActive = false;
    }
}

function _handleGlobalDismissClick(e) {
    if (_activeToastEl && e && e.target && _activeToastEl.contains(e.target)) {
        if (typeof e.stopPropagation === 'function') e.stopPropagation();
        if (typeof e.preventDefault === 'function') e.preventDefault();
    }
    hideToast({ immediate: true });
}

function _handleGlobalTouchStart(e) {
    if (!e || !e.touches || e.touches.length !== 1) {
        _touchState = null;
        return;
    }
    const t = e.touches[0];
    _touchState = {
        x: t.clientX,
        y: t.clientY,
        moved: false,
        insideToast: Boolean(_activeToastEl && e.target && _activeToastEl.contains(e.target))
    };
}

function _handleGlobalTouchMove(e) {
    if (!_touchState || !e || !e.touches || e.touches.length !== 1) {
        _touchState = null;
        return;
    }
    const dx = e.touches[0].clientX - _touchState.x;
    const dy = e.touches[0].clientY - _touchState.y;
    if ((dx * dx + dy * dy) >= (TOUCH_MOVE_THRESHOLD_PX * TOUCH_MOVE_THRESHOLD_PX)) {
        _touchState.moved = true;
    }
}

function _handleGlobalTouchEnd(e) {
    const tap = _touchState;
    _touchState = null;
    if (!tap || tap.moved) return;
    if (tap.insideToast && e) {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        if (typeof e.stopPropagation === 'function') e.stopPropagation();
    }
    hideToast({ immediate: true });
}

function _handleGlobalTouchCancel() {
    _touchState = null;
}

function _getOrCreateToastHost() {
    let host = document.getElementById('ui-toast-host');
    if (!host || !host.isConnected) {
        host = document.createElement('div');
        host.id = 'ui-toast-host';
        host.className = 'ui-toast-host';
        document.body.appendChild(host);
    }
    return host;
}

/**
 * Checks whether a floating toast is currently mounted and visible.
 * @returns {boolean}
 */
export function isToastVisible() {
    return Boolean(_activeToastEl && _activeToastEl.isConnected);
}

/**
 * Dismisses the active floating toast (immediately by default).
 * @param {Object} [options]
 * @param {boolean} [options.immediate=true]
 */
export function hideToast({ immediate = true } = {}) {
    _clearTimers();
    _detachGlobalClickDismiss();

    if (_leavingToastEl) {
        if (_leavingToastEl.parentNode) {
            _leavingToastEl.parentNode.removeChild(_leavingToastEl);
        }
        _leavingToastEl = null;
    }

    if (!_activeToastEl) return;

    const el = _activeToastEl;
    _activeToastEl = null;

    if (immediate) {
        if (el.parentNode) {
            el.parentNode.removeChild(el);
        }
        return;
    }

    _leavingToastEl = el;
    el.classList.add('ui-toast-leaving');
    _leaveRemoveTimer = setTimeout(() => {
        if (_leavingToastEl === el) {
            _leavingToastEl = null;
        }
        _leaveRemoveTimer = null;
        if (el.parentNode) {
            el.parentNode.removeChild(el);
        }
    }, FADE_OUT_MS);
}

/**
 * Displays a floating bottom toast notification that auto-dismisses after
 * durationMs (default 3000ms) or immediately when the user clicks anywhere.
 * @param {string|{text: string, tone?: 'good'|'bad'|'neutral', durationMs?: number}} optionsOrText
 */
export function showToast(optionsOrText) {
    if (typeof document === 'undefined' || !document.body) return;

    const opts = typeof optionsOrText === 'string'
        ? { text: optionsOrText }
        : (optionsOrText && typeof optionsOrText === 'object' ? optionsOrText : {});

    if (opts.text === undefined || opts.text === null) return;
    const messageText = String(opts.text);
    if (!messageText.trim()) return;

    const normalizedTone = Object.prototype.hasOwnProperty.call(TONE_ICONS, opts.tone)
        ? opts.tone
        : 'neutral';
    const durationMs = opts.durationMs === undefined ? DEFAULT_DURATION_MS : Number(opts.durationMs);

    hideToast({ immediate: true });

    const host = _getOrCreateToastHost();

    const toastEl = document.createElement('div');
    toastEl.className = `ui-toast ui-toast-${normalizedTone}`;
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');

    const iconEl = document.createElement('i');
    iconEl.className = `fas ${TONE_ICONS[normalizedTone]} ui-toast-icon`;
    iconEl.setAttribute('aria-hidden', 'true');

    const textEl = document.createElement('span');
    textEl.className = 'ui-toast-text';
    textEl.textContent = messageText;

    toastEl.appendChild(iconEl);
    toastEl.appendChild(textEl);
    host.appendChild(toastEl);
    _activeToastEl = toastEl;

    document.addEventListener('click', _handleGlobalDismissClick, true);
    document.addEventListener('touchstart', _handleGlobalTouchStart, { capture: true, passive: true });
    document.addEventListener('touchmove', _handleGlobalTouchMove, { capture: true, passive: true });
    document.addEventListener('touchend', _handleGlobalTouchEnd, { capture: true, passive: false });
    document.addEventListener('touchcancel', _handleGlobalTouchCancel, { capture: true, passive: true });
    _dismissListenerActive = true;

    if (Number.isFinite(durationMs) && durationMs > 0) {
        if (durationMs > FADE_OUT_MS) {
            _fadeTimer = setTimeout(() => {
                if (_activeToastEl === toastEl) {
                    toastEl.classList.add('ui-toast-leaving');
                }
            }, durationMs - FADE_OUT_MS);
        }

        _removeTimer = setTimeout(() => {
            if (_activeToastEl === toastEl) {
                hideToast({ immediate: true });
            }
        }, durationMs);
    }
}
