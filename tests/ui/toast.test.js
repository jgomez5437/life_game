import { jest } from '@jest/globals';
import { UI } from '../../public/src/ui/ui.js';
import { isToastVisible } from '../../public/src/ui/toast.js';

describe('Floating Bottom Toast (UI.showToast / UI.hideToast)', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        document.body.innerHTML = `
            <div id="game-container"></div>
            <nav id="bottom-nav" class="hidden"></nav>
            <div id="modal-overlay" class="hidden">
                <div role="dialog">
                    <h2 id="modal-title"></h2>
                    <button id="modal-close-btn" class="hidden"></button>
                    <div id="modal-content"></div>
                    <div id="modal-actions"></div>
                </div>
            </div>
        `;
    });

    afterEach(() => {
        UI.hideToast({ immediate: true });
        jest.useRealTimers();
    });

    test('mounts inside #ui-toast-host on document.body outside #game-container with semantic tones and icons', () => {
        UI.showToast({ text: 'Call to Chat complete (+10 Status -> 45%).', tone: 'good' });

        const host = document.getElementById('ui-toast-host');
        const gameContainer = document.getElementById('game-container');
        expect(host).not.toBeNull();
        expect(host.parentElement).toBe(document.body);
        expect(gameContainer.contains(host)).toBe(false);
        expect(isToastVisible()).toBe(true);

        const toast = host.querySelector('.ui-toast');
        expect(toast).not.toBeNull();
        expect(toast.classList.contains('ui-toast-good')).toBe(true);
        expect(toast.getAttribute('role')).toBe('status');
        expect(toast.getAttribute('aria-live')).toBe('polite');
        expect(toast.querySelector('.ui-toast-icon')?.classList.contains('fa-circle-check')).toBe(true);
        expect(toast.querySelector('.ui-toast-text')?.textContent).toBe('Call to Chat complete (+10 Status -> 45%).');

        UI.showToast({ text: 'Argument turned sour.', tone: 'bad' });
        const badToast = host.querySelector('.ui-toast');
        expect(host.querySelectorAll('.ui-toast').length).toBe(1);
        expect(badToast.classList.contains('ui-toast-bad')).toBe(true);
        expect(badToast.querySelector('.ui-toast-icon')?.classList.contains('fa-circle-exclamation')).toBe(true);

        UI.showToast('Plain neutral update');
        const neutralToast = host.querySelector('.ui-toast');
        expect(neutralToast.classList.contains('ui-toast-neutral')).toBe(true);
        expect(neutralToast.querySelector('.ui-toast-icon')?.classList.contains('fa-circle-info')).toBe(true);
        expect(neutralToast.querySelector('.ui-toast-text')?.textContent).toBe('Plain neutral update');
    });

    test('renders dynamic text safely via textContent without HTML injection', () => {
        const payload = '<img src=x onerror=alert(1)> & <strong>bold</strong>';
        UI.showToast({ text: payload, tone: 'neutral' });

        const toast = document.querySelector('#ui-toast-host .ui-toast');
        expect(toast).not.toBeNull();
        expect(toast.querySelector('img')).toBeNull();
        expect(toast.querySelector('strong')).toBeNull();
        expect(toast.querySelector('.ui-toast-text')?.textContent).toBe(payload);
    });

    test('auto-dismisses after 3000ms with fade-out starting at 2820ms', () => {
        UI.showToast({ text: 'Compliment complete (+10 Status -> 90%).', tone: 'good' });

        jest.advanceTimersByTime(2800);
        let toast = document.querySelector('#ui-toast-host .ui-toast');
        expect(toast).not.toBeNull();
        expect(toast.classList.contains('ui-toast-leaving')).toBe(false);
        expect(isToastVisible()).toBe(true);

        jest.advanceTimersByTime(20); // 2820ms
        toast = document.querySelector('#ui-toast-host .ui-toast');
        expect(toast).not.toBeNull();
        expect(toast.classList.contains('ui-toast-leaving')).toBe(true);

        jest.advanceTimersByTime(179); // 2999ms
        expect(document.querySelector('#ui-toast-host .ui-toast')).not.toBeNull();

        jest.advanceTimersByTime(1); // 3000ms
        expect(document.querySelector('#ui-toast-host .ui-toast')).toBeNull();
        expect(isToastVisible()).toBe(false);
    });

    test('dismisses immediately when clicking anywhere on the screen', () => {
        UI.showToast({ text: 'Spend Time complete (+15 Status -> 95%).', tone: 'good' });
        expect(isToastVisible()).toBe(true);

        document.body.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        expect(document.querySelector('#ui-toast-host .ui-toast')).toBeNull();
        expect(isToastVisible()).toBe(false);

        UI.showToast({ text: 'Second notice', tone: 'neutral' });
        const randomEl = document.getElementById('game-container');
        randomEl.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        expect(document.querySelector('#ui-toast-host .ui-toast')).toBeNull();
        expect(isToastVisible()).toBe(false);
    });

    test('does not self-dismiss on the triggering action click (document bubble or modal-confirm target)', () => {
        // Case A: button click handled in document bubble phase (like actionRouter.js)
        const triggerBtn = document.createElement('button');
        document.getElementById('game-container').appendChild(triggerBtn);
        const onDocBubbleClick = (e) => {
            if (e.target === triggerBtn) {
                UI.showToast({ text: 'From bubble handler', tone: 'good' });
            }
        };
        document.addEventListener('click', onDocBubbleClick);

        triggerBtn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        expect(isToastVisible()).toBe(true);
        expect(document.querySelector('.ui-toast-text')?.textContent).toBe('From bubble handler');

        // Next click anywhere closes immediately
        document.body.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        expect(isToastVisible()).toBe(false);
        document.removeEventListener('click', onDocBubbleClick);

        // Case B: confirm button onclick at target phase (like UI.showConfirm)
        const confirmBtn = document.createElement('button');
        confirmBtn.id = 'modal-confirm';
        document.getElementById('modal-actions').appendChild(confirmBtn);
        confirmBtn.onclick = () => {
            UI.showToast({ text: 'From confirm handler', tone: 'good' });
        };

        confirmBtn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        expect(isToastVisible()).toBe(true);
        expect(document.querySelector('.ui-toast-text')?.textContent).toBe('From confirm handler');

        // Next click anywhere closes immediately
        document.body.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        expect(isToastVisible()).toBe(false);
    });

    test('clicking directly on the toast closes it immediately and stops propagation', () => {
        const underlyingClickSpy = jest.fn();
        document.body.addEventListener('click', underlyingClickSpy);

        UI.showToast({ text: 'Click toast directly', tone: 'neutral' });
        const toast = document.querySelector('#ui-toast-host .ui-toast');
        expect(toast).not.toBeNull();

        toast.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        expect(isToastVisible()).toBe(false);
        expect(document.querySelector('#ui-toast-host .ui-toast')).toBeNull();
        expect(underlyingClickSpy).not.toHaveBeenCalled();

        document.body.removeEventListener('click', underlyingClickSpy);
    });

    test('clicking another action button dismisses the old toast, executes the new action, and restarts the 3s timer', () => {
        const action1Btn = document.createElement('button');
        const action2Btn = document.createElement('button');
        document.getElementById('game-container').appendChild(action1Btn);
        document.getElementById('game-container').appendChild(action2Btn);

        const routerHandler = (e) => {
            if (e.target === action1Btn) {
                UI.showToast({ text: 'Action 1 complete', tone: 'good' });
            } else if (e.target === action2Btn) {
                UI.showToast({ text: 'Action 2 complete', tone: 'bad' });
            }
        };
        document.addEventListener('click', routerHandler);

        action1Btn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        expect(document.querySelector('.ui-toast-text')?.textContent).toBe('Action 1 complete');

        jest.advanceTimersByTime(2500);
        expect(isToastVisible()).toBe(true);

        // Clicking Action 2 immediately replaces Action 1 and gives a fresh 3000ms timer
        action2Btn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        const toasts = document.querySelectorAll('#ui-toast-host .ui-toast');
        expect(toasts.length).toBe(1);
        expect(toasts[0].querySelector('.ui-toast-text')?.textContent).toBe('Action 2 complete');
        expect(toasts[0].classList.contains('ui-toast-bad')).toBe(true);

        // 1000ms later (3500ms after Action 1, only 1000ms after Action 2), Action 2 toast must still be visible
        jest.advanceTimersByTime(1000);
        expect(isToastVisible()).toBe(true);

        // At 3000ms after Action 2, it auto-dismisses
        jest.advanceTimersByTime(2000);
        expect(isToastVisible()).toBe(false);

        document.removeEventListener('click', routerHandler);
    });

    test('UI.resetHeader and UI.showModal dismiss any active toast cleanly', () => {
        UI.showToast({ text: 'Will be cleared by modal', tone: 'good' });
        expect(isToastVisible()).toBe(true);

        UI.showModal('Alert', 'Something happened');
        expect(isToastVisible()).toBe(false);

        UI.hideModal();
        UI.showToast({ text: 'Will be cleared by resetHeader', tone: 'neutral' });
        expect(isToastVisible()).toBe(true);

        UI.resetHeader();
        expect(isToastVisible()).toBe(false);
    });
});
