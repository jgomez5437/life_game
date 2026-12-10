import { isAlive } from './playerStatsLogic.js';
import { Utils } from '../../ui/utils.js';

export const HORSE_RACE_MIN_BET = 25;
export const HORSE_RACE_MAX_BET = 100000;
export const HORSE_RACE_LONGSHOT_MIN_ODDS = 10;

export const HORSE_NAME_POOL = [
    'Sir Gallops-a-Lot',
    'Hoof Hearted',
    'Mayoneighs',
    'Pony Soprano',
    'Usain Colt',
    'Liam Neighson',
    'Hay Jude',
    'Al Capony',
    'Jon Bon Pony',
    'Harry Trotter',
    'Brittany Spurs',
    'Mane Character',
    'Clip-Clop Shakur',
    'Tax Deductible',
    'Unpaid Intern',
    'Ctrl+Alt+Gallop',
    'Gluten-Free Oats',
    'Wi-Fi Disconnected',
    'Student Loan Debt',
    "My Ex's Alibi",
    'Three-Legged Larry',
    'Turbo Donkey',
    'Napoleon Bonapony',
    'Biscuit Bandit',
    'Lord of the Reins',
    'Quarter-Life Crisis',
    'Neigh-borhood Watch',
    'Sir Trips-a-Lot',
    'Caffeinated Donkey',
    'Barn Identity',
    'Fast & Flurry-ous',
    'Sarah Jessica Prancer',
    'Saddle Sore',
    'Galloping Gourmet',
    'Trotsky',
    'Neighsayer',
    'Pony Montana',
    'Kanye Westbound',
    'Darth Hayder',
    'Oatmeal Crime'
];

export const HORSE_SILK_STYLES = [
    { bg: 'bg-rose-600', border: 'border-rose-400', text: 'text-white', bar: 'bg-rose-500' },
    { bg: 'bg-blue-600', border: 'border-blue-400', text: 'text-white', bar: 'bg-blue-500' },
    { bg: 'bg-emerald-600', border: 'border-emerald-400', text: 'text-white', bar: 'bg-emerald-500' },
    { bg: 'bg-amber-500', border: 'border-amber-300', text: 'text-slate-950', bar: 'bg-amber-400' },
    { bg: 'bg-purple-600', border: 'border-purple-400', text: 'text-white', bar: 'bg-purple-500' }
];

export const HORSE_ODDS_CARDS = [
    [2, 3, 4, 5, 10],
    [2, 2, 4, 7, 12],
    [2, 3, 3, 6, 15]
];

function shuffleArray(items, rng = Math.random) {
    const arr = [...items];
    for (let i = arr.length - 1; i > 0; i--) {
        const roll = Math.min(0.9999999, Math.max(0, Number(rng()) || 0));
        const j = Math.floor(roll * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function safeRoll(rng = Math.random) {
    const r = Number(rng());
    if (!Number.isFinite(r)) return 0;
    return Math.min(0.9999999, Math.max(0, r));
}

/**
 * Generates a 5-horse race card with unique funny names and balanced shuffled odds.
 * @param {Function} [rng=Math.random]
 * @returns {Array<Object>}
 */
export function generateHorseRaceLineup(rng = Math.random) {
    const pickedNames = shuffleArray(HORSE_NAME_POOL, rng).slice(0, 5);
    const cardIdx = Math.floor(safeRoll(rng) * HORSE_ODDS_CARDS.length);
    const shuffledOdds = shuffleArray(HORSE_ODDS_CARDS[cardIdx], rng);

    return pickedNames.map((name, idx) => {
        const odds = shuffledOdds[idx];
        return {
            lane: idx + 1,
            name,
            odds,
            oddsLabel: `${odds}:1`,
            payoutMultiplier: odds + 1,
            weight: 1 / (odds + 1),
            silk: HORSE_SILK_STYLES[idx]
        };
    });
}

/**
 * Picks a race winner weighted proportionally to each horse's implied probability weight.
 * @param {Array<Object>} horses
 * @param {Function} [rng=Math.random]
 * @returns {Object|null}
 */
export function pickHorseRaceWinner(horses, rng = Math.random) {
    if (!Array.isArray(horses) || horses.length === 0) return null;
    const weights = horses.map(h => (typeof h?.weight === 'number' && h.weight > 0 ? h.weight : 1 / ((h?.odds || 2) + 1)));
    const totalWeight = weights.reduce((acc, w) => acc + w, 0);
    let target = safeRoll(rng) * totalWeight;
    for (let i = 0; i < horses.length; i++) {
        if (target < weights[i]) return horses[i];
        target -= weights[i];
    }
    return horses[horses.length - 1];
}

/**
 * Builds a deterministic 12-frame race progression & live announcer commentary matching the chosen winner.
 * @param {Array<Object>} horses
 * @param {number} winnerLane
 * @param {Function} [rng=Math.random]
 * @returns {{ finishingOrder: Array<Object>, winner: Object, runnerUp: Object, frames: Array<Object>, commentary: Array<{ frame: number, text: string }> }}
 */
export function buildHorseRaceSimulation(horses, winnerLane, rng = Math.random) {
    if (!Array.isArray(horses) || horses.length === 0) {
        return { finishingOrder: [], winner: null, runnerUp: null, frames: [], commentary: [] };
    }

    const winner = horses.find(h => h.lane === Number(winnerLane)) || horses[0];
    const others = shuffleArray(horses.filter(h => h.lane !== winner.lane), rng);
    const finishingOrder = [winner, ...others];
    const runnerUp = finishingOrder[1] || winner;

    const finalTargetsByRank = [
        100,
        93 + Math.floor(safeRoll(rng) * 5), // 93 - 97
        86 + Math.floor(safeRoll(rng) * 6), // 86 - 91
        78 + Math.floor(safeRoll(rng) * 7), // 78 - 84
        69 + Math.floor(safeRoll(rng) * 8)  // 69 - 76
    ];

    const startPctByLane = {};
    const endPctByLane = {};
    const paceBiasByLane = {};

    finishingOrder.forEach((horse, rankIdx) => {
        const lane = horse.lane;
        startPctByLane[lane] = 4 + Math.floor(safeRoll(rng) * 9); // 4 - 12%
        endPctByLane[lane] = finalTargetsByRank[rankIdx] ?? Math.max(55, 70 - rankIdx * 5);
        // Mid-race pace curves create authentic lead changes before final stretch
        paceBiasByLane[lane] = (safeRoll(rng) - 0.5) * 0.28;
    });

    const totalSteps = 12;
    const frames = [];

    for (let step = 0; step < totalSteps; step++) {
        const frame = {};
        if (step === 0) {
            horses.forEach(h => {
                frame[h.lane] = startPctByLane[h.lane];
            });
        } else if (step === totalSteps - 1) {
            horses.forEach(h => {
                frame[h.lane] = endPctByLane[h.lane];
            });
        } else {
            const t = step / (totalSteps - 1);
            const prevFrame = frames[step - 1];
            horses.forEach(h => {
                const lane = h.lane;
                const startPct = startPctByLane[lane];
                const endPct = endPctByLane[lane];
                const curve = Math.min(0.96, Math.max(0.05, t + paceBiasByLane[lane] * Math.sin(Math.PI * t)));
                const jitter = (safeRoll(rng) - 0.5) * 4;
                const rawPct = Math.round(startPct + (endPct - startPct) * curve + jitter);
                const minPct = prevFrame[lane];
                const maxPct = endPct - 1;
                frame[lane] = Math.min(maxPct, Math.max(minPct, rawPct));
            });
        }
        frames.push(frame);
    }

    // Build 4 concise announcer one-liners anchored to actual horses in the race
    const frame0 = frames[0];
    let earlyLeader = horses[0];
    for (const h of horses) {
        if ((frame0[h.lane] || 0) > (frame0[earlyLeader.lane] || 0)) {
            earlyLeader = h;
        }
    }

    const midMover = finishingOrder[Math.min(2, finishingOrder.length - 1)] || winner;
    const trailer = finishingOrder[finishingOrder.length - 1] || runnerUp;

    const backstretchPool = [
        `${midMover.name} hits the turbo button down the backstretch!`,
        `Someone gave ${winner.name} a double espresso—look at that stride!`,
        `${trailer.name} got distracted by a pigeon, still trotting hard!`,
        `${runnerUp.name} and ${winner.name} are trading elbows at the rail!`
    ];
    const backstretchText = backstretchPool[Math.floor(safeRoll(rng) * backstretchPool.length)];

    const commentary = [
        {
            frame: 0,
            text: `Gates fly open! ${earlyLeader.name} bolts out to the early lead!`
        },
        {
            frame: 4,
            text: backstretchText
        },
        {
            frame: 8,
            text: `${winner.name} and ${runnerUp.name} are neck-and-neck entering the homestretch!`
        },
        {
            frame: 11,
            text: `PHOTO FINISH! ${winner.name} (${winner.oddsLabel}) storms across the wire ahead of ${runnerUp.name}!`
        }
    ];

    return {
        finishingOrder,
        winner,
        runnerUp,
        frames,
        commentary
    };
}

/**
 * Evaluates and settles a horse racing wager against the active user bankroll.
 * @param {Object} user
 * @param {Array<Object>} horses
 * @param {number} selectedLane
 * @param {number} betAmount
 * @param {number|null} [injectedWinnerLane=null]
 * @param {Function} [rng=Math.random]
 * @returns {Object}
 */
export function runHorseRace(user, horses, selectedLane, betAmount, injectedWinnerLane = null, rng = Math.random) {
    if (!user || !isAlive(user)) {
        return { success: false, msg: 'Cannot gamble while dead or at 0 HP.' };
    }
    if (typeof user.age === 'number' && user.age < 18) {
        return { success: false, msg: 'You must be at least 18 years old to bet on horse racing.' };
    }
    if (!Array.isArray(horses) || horses.length === 0) {
        return { success: false, msg: 'No active race lineup available.' };
    }

    const selectedHorse = horses.find(h => h && h.lane === Number(selectedLane));
    if (!selectedHorse) {
        return { success: false, msg: 'Please select a valid horse to bet on.' };
    }

    const wager = Math.floor(Number(betAmount) || 0);
    if (wager < HORSE_RACE_MIN_BET || wager > HORSE_RACE_MAX_BET) {
        return {
            success: false,
            msg: `Wager must be between ${Utils.formatMoney(HORSE_RACE_MIN_BET)} and ${Utils.formatMoney(HORSE_RACE_MAX_BET)}.`
        };
    }

    if ((user.money || 0) < wager) {
        return {
            success: false,
            msg: `Insufficient funds. You need ${Utils.formatMoney(wager)} to place this bet.`
        };
    }

    let winner = null;
    if (injectedWinnerLane !== null && injectedWinnerLane !== undefined) {
        winner = horses.find(h => h.lane === Number(injectedWinnerLane));
    }
    if (!winner) {
        winner = pickHorseRaceWinner(horses, rng);
    }

    const simulation = buildHorseRaceSimulation(horses, winner.lane, rng);
    const selectedFinishRank = simulation.finishingOrder.findIndex(h => h.lane === selectedHorse.lane) + 1;
    const isWin = winner.lane === selectedHorse.lane;
    const isLongshotWin = isWin && selectedHorse.odds >= HORSE_RACE_LONGSHOT_MIN_ODDS;

    if (isWin) {
        const netProfit = wager * selectedHorse.odds;
        const totalPayout = wager + netProfit;
        user.money += netProfit;
        return {
            success: true,
            isWin: true,
            isLongshotWin,
            wager,
            selectedHorse,
            selectedFinishRank,
            winner: simulation.winner,
            runnerUp: simulation.runnerUp,
            finishingOrder: simulation.finishingOrder,
            frames: simulation.frames,
            commentary: simulation.commentary,
            odds: selectedHorse.odds,
            payoutMultiplier: selectedHorse.payoutMultiplier,
            totalPayout,
            netProfit,
            msg: `${winner.name} (${winner.oddsLabel}) won the race! You won ${Utils.formatMoney(totalPayout)} (+${Utils.formatMoney(netProfit)} profit)!`
        };
    }

    user.money -= wager;
    return {
        success: true,
        isWin: false,
        isLongshotWin: false,
        wager,
        selectedHorse,
        selectedFinishRank,
        winner: simulation.winner,
        runnerUp: simulation.runnerUp,
        finishingOrder: simulation.finishingOrder,
        frames: simulation.frames,
        commentary: simulation.commentary,
        odds: selectedHorse.odds,
        payoutMultiplier: selectedHorse.payoutMultiplier,
        totalPayout: 0,
        netProfit: -wager,
        msg: `${winner.name} (${winner.oddsLabel}) took 1st place. ${selectedHorse.name} finished #${selectedFinishRank}. Lost ${Utils.formatMoney(wager)}.`
    };
}
