import { GameLogic } from '../../core/gameLogic.js';
import { paintKey, vehicleIcon, vehiclePaints } from '../../ui/vehicleIcons.js';

export function ownedVehicleIcon(vehicle) {
    // Older assets have only a purchase timestamp and the catalog name.
    const modelId = vehicle.modelId ?? GameLogic.VEHICLES_FOR_SALE.find(
        model => model.name === String(vehicle.name).replace(/^New\s+/i, '')
    )?.id;
    return vehicleIcon(modelId, vehicle.paint);
}

export function paintLabel(vehicle) {
    return vehiclePaints[paintKey(vehicle.paint)].label;
}

export function vehicleLabel(vehicle) {
    return `${vehicle.name} (${paintLabel(vehicle)})`;
}

export function paintSelector(id, selected) {
    return `<div role="group" aria-label="Exterior color" class="bg-slate-900 rounded-xl border border-slate-700 p-3">
        <div class="flex items-center justify-between text-xs font-bold mb-2">
            <span class="text-slate-400">Exterior color</span>
            <span class="text-white">${vehiclePaints[selected].label}</span>
        </div>
        <div class="flex items-center justify-between gap-2">
            ${Object.entries(vehiclePaints).map(([key, paint]) => `
                <button type="button" data-action="openVehicleDetailsModal" data-args="${id}, '${key}'"
                    aria-label="${paint.label}" title="${paint.label}" aria-pressed="${key === selected}"
                    class="flex-1 flex items-center justify-center rounded-lg"
                    style="min-height:44px;border:2px solid ${key === selected ? '#93c5fd' : 'transparent'}">
                    <span class="rounded-full flex items-center justify-center font-bold"
                        style="width:28px;height:28px;background:${paint.body};color:#0f172a">
                        ${key === selected ? '✓' : ''}
                    </span>
                </button>`).join('')}
        </div>
    </div>`;
}
