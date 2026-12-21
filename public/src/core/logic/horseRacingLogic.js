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

function round1(val) {
    return Math.round(val * 10) / 10;
}

/**
 * Builds a deterministic 32-frame race progression & live announcer commentary matching the chosen winner.
 * Supports three race archetypes ('duel', 'closer', 'pack') so every sprint feels lively and distinct.
 * @param {Array<Object>} horses
 * @param {number} winnerLane
 * @param {Function} [rng=Math.random]
 * @returns {{ archetype: string, finishingOrder: Array<Object>, winner: Object, runnerUp: Object, frames: Array<Object>, commentary: Array<{ frame: number, text: string }> }}
 */
export function buildHorseRaceSimulation(horses, winnerLane, rng = Math.random) {
    if (!Array.isArray(horses) || horses.length === 0) {
        return { archetype: 'duel', finishingOrder: [], winner: null, runnerUp: null, frames: [], commentary: [] };
    }

    const winner = horses.find(h => h.lane === Number(winnerLane)) || horses[0];
    const others = shuffleArray(horses.filter(h => h.lane !== winner.lane), rng);
    const finishingOrder = [winner, ...others];
    const runnerUp = finishingOrder[1] || winner;

    const archetypes = ['duel', 'closer', 'pack'];
    const archetype = archetypes[Math.floor(safeRoll(rng) * archetypes.length)];

    const finalTargetsByRank = [
        100,
        95 + Math.floor(safeRoll(rng) * 4), // 95 - 98
        88 + Math.floor(safeRoll(rng) * 5), // 88 - 92
        80 + Math.floor(safeRoll(rng) * 6), // 80 - 85
        71 + Math.floor(safeRoll(rng) * 7)  // 71 - 77
    ];

    const startPctByLane = {};
    const endPctByLane = {};
    const powerByLane = {};
    const waveAmpByLane = {};
    const wavePhaseByLane = {};

    finishingOrder.forEach((horse, rankIdx) => {
        const lane = horse.lane;
        startPctByLane[lane] = round1(2 + safeRoll(rng) * 1.5); // 2.0 - 3.5% inside gate
        endPctByLane[lane] = finalTargetsByRank[rankIdx] ?? Math.max(55, 70 - rankIdx * 5);

        if (archetype === 'duel') {
            powerByLane[lane] = rankIdx <= 1 ? 1.0 : (0.95 + safeRoll(rng) * 0.1);
            waveAmpByLane[lane] = rankIdx === 0 ? 0.09 : (rankIdx === 1 ? -0.09 : (safeRoll(rng) - 0.5) * 0.14);
            wavePhaseByLane[lane] = 0;
        } else if (archetype === 'closer') {
            if (rankIdx === 0) {
                powerByLane[lane] = 1.24;
                waveAmpByLane[lane] = -0.04;
            } else if (rankIdx === 1) {
                powerByLane[lane] = 0.80;
                waveAmpByLane[lane] = 0.05;
            } else if (rankIdx === 2) {
                powerByLane[lane] = 0.86;
                waveAmpByLane[lane] = 0.03;
            } else {
                powerByLane[lane] = 0.95 + safeRoll(rng) * 0.13;
                waveAmpByLane[lane] = (safeRoll(rng) - 0.5) * 0.06;
            }
            wavePhaseByLane[lane] = 0;
        } else {
            // 'pack': bunched mid-race before stretching out late
            powerByLane[lane] = 0.92 + safeRoll(rng) * 0.1;
            waveAmpByLane[lane] = 0.07;
            wavePhaseByLane[lane] = safeRoll(rng) * Math.PI * 2;
        }
    });

    const totalSteps = 32;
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

                let baseProgress = Math.pow(t, powerByLane[lane]);
                if (archetype === 'closer' && lane === winner.lane && t > 0.58) {
                    const kick = (t - 0.58) / 0.42;
                    baseProgress = baseProgress + kick * kick * 0.18;
                }

                let wave = 0;
                if (archetype === 'pack') {
                    // Taper wave down smoothly in the homestretch so horses separate cleanly
                    const damp = t > 0.65 ? Math.max(0, 1 - (t - 0.65) / 0.35) : 1;
                    wave = waveAmpByLane[lane] * Math.sin(2 * Math.PI * t + wavePhaseByLane[lane]) * damp;
                } else {
                    wave = waveAmpByLane[lane] * Math.sin(2 * Math.PI * t);
                }

                const jitter = (safeRoll(rng) - 0.5) * 0.025;
                const curve = Math.min(0.985, Math.max(0.02, baseProgress + wave + jitter));
                const rawPct = round1(startPct + (endPct - startPct) * curve);
                const minPct = prevFrame[lane];
                const maxPct = round1(endPct - 0.5);
                frame[lane] = Math.min(maxPct, Math.max(minPct, rawPct));
            });
        }
        frames.push(frame);
    }

    // Build 4 truthful dynamic announcer cues derived from actual simulated frame positions
    const breakFrame = frames[3] || frames[0];
    let earlyLeader = horses[0];
    for (const h of horses) {
        if ((breakFrame[h.lane] || 0) > (breakFrame[earlyLeader.lane] || 0)) {
            earlyLeader = h;
        }
    }

    const frame5 = frames[5];
    const frame10 = frames[10];
    let midLeader = horses[0];
    let midTrailer = horses[0];
    let midSurger = horses[0];
    let bestGain = -Infinity;

    for (const h of horses) {
        const pos = frame10[h.lane] || 0;
        const gain = pos - (frame5[h.lane] || 0);
        if (pos > (frame10[midLeader.lane] || 0)) midLeader = h;
        if (pos < (frame10[midTrailer.lane] || 0)) midTrailer = h;
        if (gain > bestGain) {
            bestGain = gain;
            midSurger = h;
        }
    }

    const backstretchOptions = [
        midSurger.lane !== midLeader.lane
            ? `${midLeader.name} leads down the backstretch as ${midSurger.name} turns on the jets!`
            : `${midLeader.name} stretches the pace down the backstretch!`,
        midTrailer.lane !== midLeader.lane
            ? `${midTrailer.name} briefly eyeballed a pigeon while ${midLeader.name} sets the pace!`
            : `${midLeader.name} is locked in down the backstretch!`
    ];
    const backstretchText = backstretchOptions[Math.floor(safeRoll(rng) * backstretchOptions.length)];

    const frame22 = frames[22];
    let stretchLeader = horses[0];
    for (const h of horses) {
        if ((frame22[h.lane] || 0) > (frame22[stretchLeader.lane] || 0)) {
            stretchLeader = h;
        }
    }
    const homestretchText = stretchLeader.lane !== winner.lane
        ? `Here comes ${winner.name} flying on the outside down the homestretch!`
        : `Down the stretch—${winner.name} and ${runnerUp.name} are neck-and-neck!`;

    const finishMargin = round1(100 - (frames[totalSteps - 1][runnerUp.lane] || 0));
    const finishText = finishMargin <= 3
        ? `PHOTO FINISH! ${winner.name} (${winner.oddsLabel}) edges ${runnerUp.name} by a nose!`
        : `AT THE WIRE! ${winner.name} (${winner.oddsLabel}) storms past ${runnerUp.name}!`;

    const commentary = [
        {
            frame: 0,
            text: `AND THEY'RE OFF! ${earlyLeader.name} bursts cleanly from the gate!`
        },
        {
            frame: 10,
            text: backstretchText
        },
        {
            frame: 22,
            text: homestretchText
        },
        {
            frame: 31,
            text: finishText
        }
    ];

    return {
        archetype,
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
 * @param {Object|null} [precomputedSimulation=null]
 * @returns {Object}
 */
export function runHorseRace(
    user,
    horses,
    selectedLane,
    betAmount,
    injectedWinnerLane = null,
    rng = Math.random,
    precomputedSimulation = null
) {
    if (!user || !isAlive(user)) {
        return { success: false, msg: 'Cannot gamble while dead or at 0 HP.' };
    }
    if (user.inPrison) {
        return { success: false, msg: 'You cannot bet on horse racing while in prison.' };
    }
    if (typeof user.age === 'number' && user.age < 18) {
        return { success: false, msg: 'You must be at least 18 years old to bet on horse racing.' };
    }
    if (!Array.isArray(horses) || horses.length === 0) {
        return { success: false, msg: 'No active race lineup available.' };
    }

    const selectedHorse = horses.find(h => h && h.lane === Number(selectedLane));
    if (!selectedHorse || !Number.isFinite(Number(selectedHorse.odds)) || Number(selectedHorse.odds) <= 0) {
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

    const hasPrecomputed = Boolean(
        precomputedSimulation
        && Array.isArray(precomputedSimulation.finishingOrder)
        && precomputedSimulation.finishingOrder.some(h => h && h.lane === selectedHorse.lane)
        && precomputedSimulation.winner
    );

    let simulation = precomputedSimulation;
    let winner = hasPrecomputed ? precomputedSimulation.winner : null;

    if (!hasPrecomputed) {
        if (injectedWinnerLane !== null && injectedWinnerLane !== undefined) {
            winner = horses.find(h => h.lane === Number(injectedWinnerLane));
        }
        if (!winner) {
            winner = pickHorseRaceWinner(horses, rng);
        }
        simulation = buildHorseRaceSimulation(horses, winner.lane, rng);
        winner = simulation.winner;
    }

    const selectedFinishRank = simulation.finishingOrder.findIndex(h => h.lane === selectedHorse.lane) + 1;
    if (selectedFinishRank <= 0) {
        return { success: false, msg: 'Could not determine horse finish position.' };
    }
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
