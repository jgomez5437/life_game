import { spaLimit, suspended } from '../../core/clubBenefits.js';
import { adjustStat, isAlive } from '../../core/logic/playerStatsLogic.js';
import { createVehicle, addOwnedProperty } from '../assets/ownedAssets.js';

export const islands = [
    ['Caribbean Hideaway', 3500000, 'Bahamas'],
    ['Mediterranean Paradise', 8000000, 'Greece'],
    ['Maldives Sanctuary', 15000000, 'Maldives'],
    ['Polynesian Atoll', 35000000, 'French Polynesia'],
    ['Crown Jewel Archipelago', 100000000, 'Seychelles']
].map(([name, price, city], i) => ({ id: 201 + i, name, price, city, type: 'island', group: 'islands' }));

export const cars = [
    ['Bugatti Bolide', 4700000],
    ['Pagani Huayra Codalunga', 7400000],
    ['Bugatti Centodieci', 9000000],
    ['Rolls-Royce Sweptail', 13000000],
    ['Bugatti La Voiture Noire', 18700000],
    ['Rolls-Royce Boat Tail', 28000000]
].map(([name, price], i) => ({
    id: 101 + i, name, price, group: 'cars', type: 'hypercar',
    valuationType: 'exotic', condition: 100, statusBonus: 20 + i, reliability: 5
}));

export const retreats = [
    ['Diamond Spa', 15000, { health: 25, happiness: 25 }],
    ['Swiss Alpine Retreat', 50000, { health: 50, happiness: 40 }],
    ['Celebrity Makeover', 75000, { looks: 50, happiness: 30 }],
    ['Himalayan Sanctuary', 100000, { happiness: 60, smarts: 25 }],
    ['Ultimate Rejuvenation', 250000, { health: 75, happiness: 75, looks: 60 }]
].map(([name, price, boosts], i) => ({ id: 301 + i, name, price, boosts, group: 'retreats' }));

const activities = [
    { id: 401, name: 'Island getaway', group: 'islands', price: 10000, boosts: { happiness: 15, health: 5 } },
    { id: 402, name: 'Private island party', group: 'islands', price: 75000, boosts: { happiness: 40 } },
    { id: 403, name: 'Private track day', group: 'cars', price: 20000, boosts: { happiness: 20 } }
];

export const offers = [...activities, ...cars, ...islands, ...retreats];

function owns(user, offer) {
    return user.assets?.some(asset => asset?.clubId === offer.id);
}

export function availableTo(user, offer) {
    if (!user?.clubMember || !offer || !isAlive(user) || suspended(user)) return false;
    if (offer.group === 'retreats') return true;
    const catalog = offer.group === 'cars' ? cars : islands;
    if (!(user.age >= (catalog === cars ? 16 : 18))) return false;
    return offer.boosts ? catalog.some(item => owns(user, item)) : !owns(user, offer);
}

function applyBoosts(user, boosts) {
    return Object.entries(boosts).map(([stat, amount]) => {
        const gain = adjustStat(user, stat, amount);
        return '+' + gain + ' ' + stat[0].toUpperCase() + stat.slice(1);
    }).join(' · ');
}

export function quote(user, offer) {
    const price = offer.price;
    const gains = offer.boosts ? applyBoosts({ ...user, stats: { ...user.stats } }, offer.boosts) : '';
    let error = '';
    if (!availableTo(user, offer)) error = 'Unavailable';
    else if (offer.group === 'retreats' && user.clubRetreats >= spaLimit(user)) error = 'Annual limit reached';
    else if (!(user.money >= price)) error = 'Insufficient cash';
    return { gains, error, price };
}

export function purchase(user, id, paint) {
    const offer = offers.find(item => item.id === id);
    if (!offer) return false;
    const { error, price } = quote(user, offer);
    if (error) return false;
    user.money -= price;
    if (offer.boosts) {
        applyBoosts(user, offer.boosts);
        if (offer.group === 'retreats') user.clubRetreats = (user.clubRetreats || 0) + 1;
    } else if (offer.group === 'cars') {
        user.assets ??= [];
        const primary = !user.assets.some(a => a.category === 'vehicle' && a.isPrimary);
        const car = createVehicle(user, offer, paint, primary);
        car.clubId = id;
        user.assets.push(car);
    } else {
        addOwnedProperty(user, offer, null).clubId = id;
    }
    return true;
}
