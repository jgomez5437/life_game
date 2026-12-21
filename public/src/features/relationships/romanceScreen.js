import { state, addLog } from '../../core/state.js';
import { Utils } from '../../ui/utils.js';
import { UI } from '../../ui/ui.js';
import { GameLogic } from '../../core/gameLogic.js';
import { renderPersonInteraction, isDeadNPC } from './relationshipScreen.js';
import { unlockAchievement } from '../../core/achievementManager.js';
import { saveGame } from '../../core/main.js';
import { SoundManager } from '../../core/soundManager.js';

const WEDDING_TIERS = [
    { name: "Courthouse", cost: 200, desc: "A simple, no-frills ceremony" },
    { name: "Small Ceremony", cost: 5000, desc: "A cozy gathering with close friends and family" },
    { name: "Big Wedding", cost: 20000, desc: "A grand celebration with all your loved ones" },
    { name: "Destination Wedding", cost: 50000, desc: "An unforgettable wedding abroad" }
];

const canMarryPerson = (user, person) => {
    if (!user || !GameLogic.isAlive(user) || user.inPrison) return { ok: false, title: "Cannot Marry", msg: "You cannot get married right now." };
    if (!person || isDeadNPC(person)) return { ok: false, title: "Cannot Interact", msg: "This person has passed away." };
    const isFiance = person.category === 'fiance'
        || (person.category === 'partner' && ['Fiancé', 'Fiancée', 'Fiance'].includes(person.type));
    if (!isFiance) {
        return { ok: false, title: "Not Engaged", msg: "You can only plan a wedding with your fiancé(e)." };
    }
    const existingSpouse = (user.relationships || []).find(r => r && r.id !== person.id && !isDeadNPC(r) && r.category === 'spouse');
    if (existingSpouse) {
        return { ok: false, title: "Already Married", msg: "You are already married to someone else." };
    }
    const blocked = GameLogic.isInteractionBlocked('get_married', person, user);
    if (blocked?.blocked) {
        return { ok: false, title: "Cannot Marry", msg: Utils.escapeHtml(blocked.reason || "Unable to marry right now.") };
    }
    return { ok: true };
};

export const openWeddingPlanner = (personId) => {
    const user = state.gameState?.user;
    if (!user) return;
    const person = (user.relationships || []).find(r => r.id === personId);
    const check = canMarryPerson(user, person);
    if (!check.ok) {
        UI.showModal(check.title, check.msg);
        return;
    }

    const html = WEDDING_TIERS.map((tier, i) => {
        const canAfford = user.money >= tier.cost;
        if (canAfford) {
            return `
                <button data-action="confirmWeddingPlan" data-args="&apos;${Utils.escapeHtml(personId)}&apos;, ${i}" class="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-pink-500 text-white font-bold py-3 px-4 rounded-xl mb-3 flex items-center justify-between transition group">
                    <div class="text-left">
                        <div class="text-white font-bold">${tier.name}</div>
                        <div class="text-xs text-slate-400">${tier.desc}</div>
                    </div>
                    <div class="font-bold text-red-400">-${Utils.formatMoney(tier.cost)}</div>
                </button>
            `;
        } else {
            return `
                <button disabled class="w-full bg-slate-900 border border-slate-800 text-slate-500 font-bold py-3 px-4 rounded-xl mb-3 flex items-center justify-between opacity-50 cursor-not-allowed">
                    <div class="text-left">
                        <div class="font-bold">${tier.name}</div>
                        <div class="text-xs">${tier.desc}</div>
                    </div>
                    <div class="font-bold">INSUFFICIENT FUNDS</div>
                </button>
            `;
        }
    }).join('');

    const screenHtml = `
        <div class="fade-in max-w-md mx-auto min-h-full py-8 flex flex-col justify-center items-center text-center px-4">
            <i class="fas fa-ring text-6xl text-pink-400 mb-6"></i>
            <h1 class="text-3xl font-bold text-white mb-2">Plan Your Wedding</h1>
            <p class="text-slate-300 text-sm mb-6">Choose how to marry ${Utils.escapeHtml(person.name)}.</p>
            <div class="w-full">
                ${html}
                <button data-action="renderPersonInteraction" data-args="&apos;${Utils.escapeHtml(personId)}&apos;" class="w-full mt-4 text-slate-400 hover:text-white text-sm">Go Back</button>
            </div>
        </div>
    `;

    UI.renderScreen(screenHtml);
};

export const confirmWeddingPlan = (personId, index) => {
    const user = state.gameState?.user;
    if (!user) return;
    const person = (user.relationships || []).find(r => r.id === personId);
    const check = canMarryPerson(user, person);
    if (!check.ok) {
        UI.showModal(check.title, check.msg);
        return;
    }

    const tier = WEDDING_TIERS[index];
    if (!tier || user.money < tier.cost) return;

    user.money -= tier.cost;
    person.category = 'spouse';
    person.type = person.gender === 'male' ? 'Husband' : 'Wife';
    person.marriedAtAge = user.age;
    person.nameChangeResolved = false;
    user.marriedAtAge = user.age;
    person.status = Math.min(100, (person.status || 0) + 20);
    person.interactedThisYear = true;

    if (
        ['ultra_wealthy', 'wealthy', 'ultra', 'high'].includes(person.wealthTier) ||
        (person.netWorth || person.money || 0) >= 5000000 ||
        (person.income || 0) >= 500000
    ) {
        unlockAchievement('gold_digger', user);
    }

    GameLogic.adjustStat(user, 'happiness', tier.cost >= 20000 ? 30 : 20);
    addLog(`You married ${person.name} in a ${tier.name.toLowerCase()} wedding!`, 'good');
    SoundManager.play('romance');
    if (typeof saveGame === 'function') saveGame(true);
    UI.updateHeader(user);
    UI.showModal('Congratulations!', `You are now married to ${Utils.escapeHtml(person.name)}!`, () => openNameChangeChoice(personId));
};

// --- POST-WEDDING NAME CHANGE ---
export const openNameChangeChoice = (personId) => {
    const user = state.gameState?.user;
    if (!user || !GameLogic.isAlive(user)) return;
    const person = (user.relationships || []).find(r => r.id === personId);
    if (!person || isDeadNPC(person) || person.category !== 'spouse' || person.nameChangeResolved) return;

    const yourFirst = GameLogic.getFirstName(user.username || user.name);
    const yourLast = GameLogic.getLastName(user.username || user.name);
    const theirFirst = GameLogic.getFirstName(person.name);
    const theirLast = GameLogic.getLastName(person.name);

    const screenHtml = `
        <div class="fade-in max-w-md mx-auto min-h-full py-8 flex flex-col justify-center items-center text-center px-4">
            <i class="fas fa-signature text-6xl text-pink-400 mb-6"></i>
            <h1 class="text-3xl font-bold text-white mb-2">A New Name?</h1>
            <p class="text-slate-300 text-sm mb-6">Now that you're married to ${Utils.escapeHtml(person.name)}, would you like to change your name?</p>
            <div class="w-full">
                <button data-action="chooseNameChange" data-args="&apos;${Utils.escapeHtml(personId)}&apos;, &apos;take_spouse&apos;" class="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-pink-500 text-white font-bold py-3 px-4 rounded-xl mb-3 text-left transition">
                    <div class="text-white font-bold">Take ${Utils.escapeHtml(theirFirst)}'s Last Name</div>
                    <div class="text-xs text-slate-400">You'll become ${Utils.escapeHtml(theirLast ? `${yourFirst} ${theirLast}` : yourFirst)}</div>
                </button>
                <button data-action="chooseNameChange" data-args="&apos;${Utils.escapeHtml(personId)}&apos;, &apos;hyphenate&apos;" class="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-pink-500 text-white font-bold py-3 px-4 rounded-xl mb-3 text-left transition">
                    <div class="text-white font-bold">Hyphenate Your Name</div>
                    <div class="text-xs text-slate-400">You'll become ${Utils.escapeHtml(yourLast && theirLast ? `${yourFirst} ${yourLast}-${theirLast}` : `${yourFirst} ${theirLast || yourLast}`.trim())}</div>
                </button>
                <button data-action="chooseNameChange" data-args="&apos;${Utils.escapeHtml(personId)}&apos;, &apos;ask_spouse&apos;" class="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-pink-500 text-white font-bold py-3 px-4 rounded-xl mb-3 text-left transition">
                    <div class="text-white font-bold">Ask ${Utils.escapeHtml(theirFirst)} to Take Your Name</div>
                    <div class="text-xs text-slate-400">They might say yes... or they might not</div>
                </button>
                <button data-action="chooseNameChange" data-args="&apos;${Utils.escapeHtml(personId)}&apos;, &apos;keep&apos;" class="w-full mt-2 text-slate-400 hover:text-white text-sm">Keep Our Own Names</button>
            </div>
        </div>
    `;

    UI.renderScreen(screenHtml);
};

export const chooseNameChange = (personId, choice) => {
    const user = state.gameState?.user;
    if (!user || !GameLogic.isAlive(user)) return;
    const person = (user.relationships || []).find(r => r.id === personId);
    if (!person || isDeadNPC(person) || person.category !== 'spouse' || person.nameChangeResolved) return;

    person.nameChangeResolved = true;
    const rawUserName = user.username || user.name || '';
    const yourFirst = GameLogic.getFirstName(rawUserName);
    const yourLast = GameLogic.getLastName(rawUserName);
    const theirFirst = GameLogic.getFirstName(person.name);
    const theirLast = GameLogic.getLastName(person.name);

    const setUserFullName = (fullName) => {
        const cleaned = fullName.trim();
        user.username = cleaned;
        if ('name' in user && user.name) user.name = cleaned;
    };
    const joinHyphen = (first, a, b) => {
        if (a && b && a !== b) return `${first} ${a}-${b}`;
        return `${first} ${a || b}`.trim();
    };

    const goBack = () => renderPersonInteraction(personId);
    let modalTitle = 'No Change';
    let modalBody = 'You both kept your own last names.';

    if (choice === 'take_spouse') {
        setUserFullName(theirLast ? `${yourFirst} ${theirLast}` : yourFirst);
        addLog(`You took ${theirFirst}'s last name. You are now ${user.username}.`, 'good');
        modalTitle = 'New Name';
        modalBody = `You are now known as ${Utils.escapeHtml(user.username)}!`;
    } else if (choice === 'hyphenate') {
        setUserFullName(joinHyphen(yourFirst, yourLast, theirLast));
        addLog(`You hyphenated your name. You are now ${user.username}.`, 'good');
        modalTitle = 'New Name';
        modalBody = `You are now known as ${Utils.escapeHtml(user.username)}!`;
    } else if (choice === 'ask_spouse') {
        const accepted = GameLogic.calculateNameChangeAcceptance(person.status);
        if (accepted && yourLast) {
            person.name = `${theirFirst} ${yourLast}`;
            addLog(`${theirFirst} agreed to take your last name! They are now ${person.name}.`, 'good');
            modalTitle = 'They Said Yes!';
            modalBody = `${Utils.escapeHtml(person.name)} took your last name.`;
        } else if (yourLast && Math.random() < 0.5) {
            person.name = joinHyphen(theirFirst, theirLast, yourLast);
            addLog(`${theirFirst} wasn't ready to fully take your name, but agreed to hyphenate. They are now ${person.name}.`, 'neutral');
            modalTitle = 'A Compromise';
            modalBody = `${Utils.escapeHtml(person.name)} decided to hyphenate instead.`;
        } else {
            addLog(`${theirFirst} decided to keep their own last name.`, 'neutral');
            modalTitle = 'They Declined';
            modalBody = `${Utils.escapeHtml(person.name)} wanted to keep their own last name for now.`;
        }
    } else {
        addLog(`You and ${person.name} decided to keep your own names.`, 'neutral');
    }

    UI.updateHeader(user);
    if (typeof saveGame === 'function') saveGame(true);
    UI.showModal(modalTitle, modalBody, goBack);
};
