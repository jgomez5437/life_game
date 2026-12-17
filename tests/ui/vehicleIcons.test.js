import { cars } from '../../public/src/features/more/clubOffers.js';
import { GameLogic } from '../../public/src/core/gameLogic.js';
import { vehicleIcon, vehiclePaints } from '../../public/src/ui/vehicleIcons.js';
import { ownedVehicleIcon } from '../../public/src/features/assets/vehicleAppearance.js';

test('each catalog model has unique artwork in every finish', () => {
    const seen = new Set();
    const catalog = [...GameLogic.VEHICLES_FOR_SALE, ...cars];
    for (const model of catalog) {
        for (const [color, { body, shade }] of Object.entries(vehiclePaints)) {
            const svg = vehicleIcon(model.id, color);
            const image = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement;
            expect(image.localName).toBe('svg');
            expect(image.getAttribute('viewBox')).toBe('0 0 128 128');
            expect(svg).toContain(body);
            expect(svg).toContain(shade);
            expect(svg).not.toMatch(/undefined|NaN/);
            seen.add(image.innerHTML);
        }
    }
    expect(seen.size).toBe(catalog.length * 5);
});

test('old vehicle names resolve to white artwork without trusting arbitrary save data', () => {
    const old = { id: 234567, name: 'New Porsche 911 Carrera' };
    expect(ownedVehicleIcon(old)).toBe(vehicleIcon(31, 'white'));
    expect(vehicleIcon(31, 'constructor')).toBe(vehicleIcon(31, 'white'));
    expect(vehicleIcon(31, '<script>')).toBe(vehicleIcon(31, 'white'));
    expect(ownedVehicleIcon({ id: 31, name: 'Retired model' })).toContain('fa-car');
});
