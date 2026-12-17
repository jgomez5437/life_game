import { paintKey } from '../../ui/vehicleIcons.js';

export function createVehicle(user, car, paint, isPrimary, loan = null) {
    // Keep the numeric IDs expected by the action router, even for simultaneous purchases.
    let id = Date.now();
    while (user.assets.some(asset => String(asset.id) === String(id))) id++;
    return {
        id,
        name: car.name.replace(/^New\s+/i, ''),
        type: car.type,
        modelId: car.id,
        paint: paintKey(paint),
        purchasePrice: car.price,
        value: car.price,
        condition: car.condition,
        reliability: car.reliability || 3,
        statusBonus: car.statusBonus || 0,
        valuationType: car.valuationType || 'standard',
        category: "vehicle",
        acquiredAge: user.age || 18,
        isPrimary,
        insured: false,
        loan
    };
}

export function addOwnedProperty(user, prop, mortgage) {
    if (!user.assets) user.assets = [];
    let id = Date.now();
    while (user.assets.some(asset => String(asset.id) === String(id))) id++;
    const property = {
        id,
        name: prop.name,
        type: prop.type,
        city: prop.city ?? user.city,
        value: prop.price,
        purchasePrice: prop.price,
        condition: 100,
        category: "property",
        mortgage
    };
    user.assets.push(property);
    return property;
}
