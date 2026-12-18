import { CAREER_TRACKS, SPECIAL_CAREER_TRACKS } from './constants.js';
import { getUnlockedAchievements, mergeAchievementMaps, saveUnlockedAchievements } from './achievementManager.js';
import { state, addLog } from './state.js';
import { showToast } from '../ui/toast.js';

export const CAREER_GOAL = 20;
const GUEST_KEY = 'life_game_guest_careers';
const tracks = [...CAREER_TRACKS, ...SPECIAL_CAREER_TRACKS];
const recordId = key => `career_collection_${key}`;

function readCollection() {
    if (state.userAuthId) return getUnlockedAchievements();
    try {
        return mergeAchievementMaps(JSON.parse(localStorage.getItem(GUEST_KEY)));
    } catch {
        return {};
    }
}

export function getCareerCollection() {
    const records = readCollection();
    const collected = new Map();
    for (const { key } of tracks) {
        const record = records[recordId(key)];
        if (record?.unlocked) collected.set(key, record);
    }
    return { collected, total: tracks.length };
}

// Tenure resets on a new hire, but can be restored after prison or estimated for heirs.
export function careerStreak(user) {
    if (!user?.jobTitle || !user.careerTrack || user.inPrison) return 0;
    const years = Math.min(user.yearsInCareer, user.careerStreakYears ?? user.yearsInCareer);
    return Number.isFinite(years) ? Math.max(0, Math.floor(years)) : 0;
}

export function collectEligibleCareer(user) {
    if (user !== state.gameState?.user || careerStreak(user) < CAREER_GOAL) return false;
    const track = tracks.find(t => t.key === user.careerTrack);
    if (!track) return false;

    const id = recordId(track.key);
    const records = readCollection();
    if (records[id]?.unlocked) return false;
    records[id] = {
        id, unlocked: true, unlockedAt: new Date().toISOString(),
        characterName: user.username || user.name || 'Unknown Adventurer',
        generation: user.generation || 1
    };
    if (state.userAuthId) {
        saveUnlockedAchievements(records);
    } else {
        try {
            localStorage.setItem(GUEST_KEY, JSON.stringify(records));
        } catch {
            showToast({ text: 'Could not save your career collection. Check browser storage.', tone: 'bad' });
            return false;
        }
    }
    const message = `🏆 Career Collected! ${track.label}`;
    addLog(message, 'major');
    showToast({ text: message, tone: 'good', durationMs: 4500 });
    return true;
}

// Called immediately after tenure increments, before the job can end on this turn.
export function recordCareerYear(user) {
    const tenure = user.yearsInCareer;
    user.careerStreakYears = Math.min(tenure, (user.careerStreakYears ?? (tenure - 1)) + 1);
    collectEligibleCareer(user);
}
