export const POLL_GAINS = { grassroots: 1, canvass: 1, rally: 2, tv_ads: 3 };

// Each side retains a base. Any unclaimed percentage belongs to undecided voters.
export function normalizePolls(camp) {
    if (!camp) return;
    camp.pollSupport = Math.min(70, Math.max(30, Number(camp.pollSupport ?? 40)));
    if (camp.rival) {
        camp.rival.pollSupport = Math.min(100 - camp.pollSupport,
            Math.max(30, Number(camp.rival.pollSupport ?? 45)));
    }
}

export function pollGain(support, points) {
    const factor = support > 60 ? 0.25 : support >= 55 ? 0.5 : 1;
    return Math.min(70 - support, points * factor);
}

export function shiftPolls(camp, points, rivalPoints = 0) {
    normalizePolls(camp);
    const before = camp.pollSupport;
    const rivalBefore = camp.rival?.pollSupport;
    camp.pollSupport += points > 0 ? pollGain(before, points) : points;
    if (camp.rival) camp.rival.pollSupport += rivalPoints;
    normalizePolls(camp);
    return {
        playerGain: camp.pollSupport - before,
        rivalDrop: camp.rival ? rivalBefore - camp.rival.pollSupport : 0
    };
}
