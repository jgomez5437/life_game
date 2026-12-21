let _lastFocusedBeforeModal = null;
let _currentModalBlocking = false;
let _onBackdropDismiss = null;

export function isNonBlockingModalOpen() {
    if (typeof document === 'undefined') return false;
    const overlay = document.getElementById('modal-overlay');
    if (!overlay || overlay.classList.contains('hidden')) return false;
    return !_currentModalBlocking;
}

export function setModalBlockingState(isBlocking) {
    _currentModalBlocking = Boolean(isBlocking);
}

export function ensureModalAriaAttributes(overlay) {
    if (!overlay) return;
    const dialog = overlay.firstElementChild;
    if (dialog) {
        if (!dialog.getAttribute('role')) dialog.setAttribute('role', 'dialog');
        if (!dialog.getAttribute('aria-modal')) dialog.setAttribute('aria-modal', 'true');
        if (!dialog.getAttribute('aria-labelledby')) dialog.setAttribute('aria-labelledby', 'modal-title');
        if (!dialog.hasAttribute('tabindex')) dialog.setAttribute('tabindex', '-1');
    }
}

export function captureFocusBeforeModal() {
    if (typeof document === 'undefined') return;
    const overlay = document.getElementById('modal-overlay');
    if (!overlay || overlay.classList.contains('hidden')) {
        const active = document.activeElement;
        if (active && active !== document.body && !overlay?.contains(active)) {
            _lastFocusedBeforeModal = active;
        }
    }
}

export function focusModalDialog(overlay) {
    if (!overlay || typeof document === 'undefined') return;
    ensureModalAriaAttributes(overlay);
    const closeBtn = document.getElementById('modal-close-btn');
    const target = (closeBtn && !closeBtn.classList.contains('hidden'))
        ? closeBtn
        : overlay.firstElementChild;
    if (target && typeof target.focus === 'function') {
        try {
            target.focus({ preventScroll: true });
        } catch {
            try { target.focus(); } catch {}
        }
    }
}

export function restoreFocusAfterModal() {
    if (typeof document === 'undefined') return;
    const target = _lastFocusedBeforeModal;
    _lastFocusedBeforeModal = null;
    _currentModalBlocking = false;
    if (target && target.isConnected && typeof target.focus === 'function') {
        try {
            target.focus({ preventScroll: true });
        } catch {
            try { target.focus(); } catch {}
        }
    }
}

export function bindModalBackdropDismiss(overlay, onDismiss) {
    _onBackdropDismiss = typeof onDismiss === 'function' ? onDismiss : null;
    if (!overlay || overlay._backdropDismissBound || typeof overlay.addEventListener !== 'function') return;
    overlay._backdropDismissBound = true;
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay && isNonBlockingModalOpen() && typeof _onBackdropDismiss === 'function') {
            _onBackdropDismiss();
        }
    });
}
