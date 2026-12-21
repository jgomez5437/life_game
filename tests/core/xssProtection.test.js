import { jest } from '@jest/globals';
import { Utils } from '../../public/src/ui/utils.js';
import { GameLogic } from '../../public/src/core/gameLogic.js';

describe('XSS Protection & HTML Sanitization Suite', () => {
    describe('GameLogic.sanitizeBusinessName', () => {
        test('rejects HTML tags, scripts, and injection characters', () => {
            const raw = '<script>alert("hacked")</script>';
            const res = GameLogic.sanitizeBusinessName(raw);
            expect(res.isValid).toBe(false);
            expect(res.error).toBeDefined();

            const imgXss = '<img src=x onerror=alert(1)>';
            const imgRes = GameLogic.sanitizeBusinessName(imgXss);
            expect(imgRes.isValid).toBe(false);
        });

        test('accepts valid business names and trims excess whitespace', () => {
            const valid = '   Acme & Sons, Inc.   ';
            const res = GameLogic.sanitizeBusinessName(valid);
            expect(res.isValid).toBe(true);
            expect(res.cleanedName).toBe('Acme & Sons, Inc.');
        });

        test('enforces length bounds (between 2 and 35 characters)', () => {
            const tooShort = 'A';
            const resShort = GameLogic.sanitizeBusinessName(tooShort);
            expect(resShort.isValid).toBe(false);
            expect(resShort.error).toContain('at least 2 characters');

            const tooLong = 'A'.repeat(40);
            const resLong = GameLogic.sanitizeBusinessName(tooLong);
            expect(resLong.isValid).toBe(false);
            expect(resLong.error).toContain('35 characters or less');
        });

        test('rejects empty or whitespace-only inputs', () => {
            expect(GameLogic.sanitizeBusinessName('').isValid).toBe(false);
            expect(GameLogic.sanitizeBusinessName('   ').isValid).toBe(false);
            expect(GameLogic.sanitizeBusinessName(null).isValid).toBe(false);
            expect(GameLogic.sanitizeBusinessName(undefined).isValid).toBe(false);
        });
    });

    describe('Utils.escapeHtml Integration in UI Strings', () => {
        test('neutralizes malicious payload in player name formatting', () => {
            const maliciousName = '<img src=x onerror=alert(document.cookie)>';
            const safe = Utils.escapeHtml(maliciousName);
            expect(safe).toBe('&lt;img src=x onerror=alert(document.cookie)&gt;');
            expect(safe).not.toContain('<img');
        });

        test('neutralizes event log message injections', () => {
            const maliciousLog = 'Won lottery <script>stealTokens()</script>!';
            const safe = Utils.escapeHtml(maliciousLog);
            expect(safe).toBe('Won lottery &lt;script&gt;stealTokens()&lt;/script&gt;!');
            expect(safe).not.toContain('<script>');
        });

        test('neutralizes NPC / partner name injections', () => {
            const maliciousSpouse = 'Jane "><iframe src="evil.com"> Doe';
            const safe = Utils.escapeHtml(maliciousSpouse);
            expect(safe).toBe('Jane &quot;&gt;&lt;iframe src=&quot;evil.com&quot;&gt; Doe');
            expect(safe).not.toContain('<iframe');
        });

        test('neutralizes city and job title injections', () => {
            const maliciousCity = '<a href="javascript:alert(1)">Metropolis</a>';
            const safeCity = Utils.escapeHtml(maliciousCity);
            expect(safeCity).toBe('&lt;a href=&quot;javascript:alert(1)&quot;&gt;Metropolis&lt;/a&gt;');
            expect(safeCity).not.toContain('<a href');

            const maliciousJob = 'CEO & "Chairman" <script>';
            const safeJob = Utils.escapeHtml(maliciousJob);
            expect(safeJob).toBe('CEO &amp; &quot;Chairman&quot; &lt;script&gt;');
        });

        test('UI.showConfirm escapes malicious confirmText and cancelText labels', async () => {
            document.body.innerHTML = `
                <div id="modal-overlay" class="hidden">
                    <h2 id="modal-title"></h2>
                    <button id="modal-close-btn" class="hidden"></button>
                    <div id="modal-content"></div>
                    <div id="modal-actions"></div>
                </div>
            `;
            const { UI } = await import('../../public/src/ui/ui.js');
            UI.showConfirm(
                'Test',
                'Body',
                '<img src=x onerror=alert(1)>',
                null,
                '<script>bad()</script>'
            );
            const confirmBtn = document.getElementById('modal-confirm');
            const cancelBtn = document.getElementById('modal-cancel');
            expect(confirmBtn.querySelector('img')).toBeNull();
            expect(confirmBtn.textContent).toBe('<img src=x onerror=alert(1)>');
            expect(cancelBtn.querySelector('script')).toBeNull();
            expect(cancelBtn.textContent).toBe('<script>bad()</script>');
        });

        test('UI.renderLoadingScreen escapes malicious title and subtitle', async () => {
            document.body.innerHTML = `<div id="game-container"></div>`;
            const { UI } = await import('../../public/src/ui/ui.js');
            UI.renderLoadingScreen('<img src=x onerror=alert(1)>', '<script>evil()</script>');
            const container = document.getElementById('game-container');
            expect(container.querySelector('img')).toBeNull();
            expect(container.querySelector('script')).toBeNull();
            expect(container.textContent).toContain('<img src=x onerror=alert(1)>');
            expect(container.textContent).toContain('<script>evil()</script>');
        });

        test('launchIPO escapes HTML in companyName when rendering modal', async () => {
            const { state } = await import('../../public/src/core/state.js');
            const { launchIPO } = await import('../../public/src/features/business/businessDashboard.js');
            document.body.innerHTML = `
                <div id="modal-overlay" class="hidden">
                    <h2 id="modal-title"></h2>
                    <button id="modal-close-btn" class="hidden"></button>
                    <div id="modal-content"></div>
                    <div id="modal-actions"></div>
                </div>
                <div id="game-container"></div>
            `;
            state.gameState = {
                lifeLog: [],
                user: {
                    username: 'Founder',
                    age: 30,
                    money: 1000000,
                    happiness: 70,
                    hasBusiness: true,
                    isPublic: false,
                    companyName: '<img src=x onerror=alert(1)>',
                    industry: 'tech_saas',
                    compCash: 30000000,
                    equityOwned: 1,
                    hqTier: 'garage',
                    employees: 1,
                    businessHistory: []
                }
            };
            launchIPO();
            const confirmBtn = document.getElementById('modal-confirm');
            expect(confirmBtn).not.toBeNull();
            confirmBtn.click();
            const modalContent = document.getElementById('modal-content');
            expect(modalContent.querySelector('img')).toBeNull();
            expect(modalContent.textContent).toContain('<img src=x onerror=alert(1)>');
        });
    });
});
