import { state, addLog, hasPurchasedPack } from '../../core/state.js';
import { GameLogic } from '../../core/gameLogic.js';
import { PRO_SPORTS_LEAGUES, SKILL_TRACKS } from '../../core/constants.js';
import { SCHOOL_ACTIVITIES as catalog } from '../../core/schoolActivitiesData.js';
import { saveGame } from '../../core/main.js';
import { renderAthleteManager, renderActivities, renderStoreScreen, previewPackDetails } from '../../core/lazyActions.js';
import { Utils } from '../../ui/utils.js';
import { UI } from '../../ui/ui.js';

function actionButton(action, id, label, disabled = false) {
    return `<button type="button" data-action="schoolActivity" data-args="${action},${id}" ${disabled ? 'disabled' : ''}
        class="rounded-lg px-3 py-2 text-xs font-bold text-white ${disabled ? 'bg-slate-700 opacity-50' : action === 'quit' ? 'bg-slate-700' : 'bg-blue-600 hover:bg-blue-500'}">${label}</button>`;
}

function activityCard(user, stage, id) {
    const item = catalog[id];
    const data = user.schoolActivities;
    const current = data?.active[item.sport ? 'sport' : 'club'];
    const record = data?.records[stage + '/' + id];
    const active = current === id;
    const worked = data?.effortAge === user.age;
    const tried = item.sport && data?.attempts[id] === user.age;
    const pro = item.sport && user.careerTrack === 'pro_athlete';
    const join = item.sport ? 'Try out · ' + GameLogic.tryoutChance(user, id) + '%' : 'Join';
    const skill = SKILL_TRACKS.find(track => track.key === item.skill);
    const odds = stage === 'high' && GameLogic.fullRideChance(user, id, record);
    return `<article class="p-3 rounded-xl bg-slate-800 border ${active ? 'border-blue-500' : 'border-slate-700'} space-y-2">
        <div class="flex items-center justify-between gap-2">
            <div><h3 class="font-bold text-sm text-white"><i class="fas fa-${item.icon} text-blue-400 mr-1"></i> ${item.name}</h3>
            <p class="text-xs text-slate-400">${skill ? skill.shortName + ' · ' : ''}${item.stat[0].toUpperCase() + item.stat.slice(1)}</p></div>
            ${active ? '<span class="text-xs text-emerald-400 font-bold">Active</span>' :
                actionButton('join', id, pro ? 'Pro athlete' : tried ? 'Try next year' : current ? 'Slot full' : join, pro || tried || !!current)}
        </div>
        ${record ? `<div class="flex justify-between text-xs text-slate-300"><span>${GameLogic.activityRole(item, record.performance)} · ${record.years} seasons</span><strong>${record.performance}%</strong></div>
            <div class="h-2 rounded-full bg-slate-700"><div class="h-2 rounded-full bg-blue-500" style="width:${record.performance}%"></div></div>
            <p class="text-xs text-slate-400">Extra effort · ${record.effort} years · ${record.awards} awards ${record.lastAward ? '· ' + record.lastAward : ''}</p>` : ''}
        ${stage !== 'university' ? `<p class="text-xs text-amber-400">${item.scholarship ? 'Full ride eligible' + (odds ? ' · ' + odds + '% at current grades and performance' : '') : 'No activity scholarship'}</p>` : ''}
        ${active ? `<div class="flex gap-2">${actionButton('effort', id, worked ? 'Effort used' : 'Work Harder', worked)}${actionButton('quit', id, 'Quit')}</div>` : ''}
    </article>`;
}

export function schoolActivity(action, id) {
    const user = state.gameState.user;
    const stage = GameLogic.activityStage(user);
    if (!stage) return;
    const feedback = action && GameLogic.changeActivity(user, action, id);
    if (feedback) {
        addLog(feedback);
        UI.updateHeader(user);
        saveGame();
    }
    const active = Object.values(user.schoolActivities?.active || {});
    const choices = Object.keys(catalog).filter(key => !active.includes(key));
    const cards = ids => ids.map(key => activityCard(user, stage, key)).join('');
    document.getElementById('game-container').innerHTML = `
        <div class="fade-in flex flex-col h-full max-w-lg mx-auto text-white">
            <button data-action="renderEducation" class="text-left text-xs text-slate-400 py-2"><i class="fas fa-chevron-left"></i> School</button>
            <h2 class="text-xl font-extrabold mb-2">Extracurricular Activities</h2>
            <div class="flex-1 overflow-y-auto pb-6 space-y-3">
                ${feedback ? `<div role="status" class="bg-slate-800 rounded-xl p-3 text-sm">${feedback}</div>` : ''}
                <p class="text-xs text-slate-300">Join one team and one club. Participation is automatic each year. Work harder in one activity each year for extra progress at a cost of 3–6 Happiness.</p>
                <p class="text-xs text-amber-400">${stage === 'university' ? 'Pro scouts look for 85% performance and 50 Health after a university season. Signing requires the Athlete pack.' :
                    'For a chance at a full ride, complete two high school seasons, work harder at least once and reach 70% performance with 50% grades.'}</p>
                ${GameLogic.currentProInvite(user) ? '<button data-action="proRecruitment" class="w-full rounded-xl bg-emerald-700 p-3 font-bold">Go Pro · Review offer</button>' : ''}
                ${cards(active)}
                <h3 class="font-bold">Sports</h3>
                <p class="text-xs text-slate-400">Try once per sport each year. Health, Strength & Conditioning, sport skills and experience improve your odds. Try out again when you change schools.</p>
                ${cards(choices.filter(key => catalog[key].sport))}
                <h3 class="font-bold">Clubs</h3>
                ${cards(choices.filter(key => !catalog[key].sport))}
            </div>
        </div>`;
}

export function proRecruitment(action) {
    const user = state.gameState.user;
    if (action === 'returnFromStore') UI.hideModal();
    const invite = GameLogic.currentProInvite(user);
    if (!invite) return;
    if (action === 'store') {
        UI.hideModal();
        return renderStoreScreen('career').then(() => previewPackDetails('athlete_pack'));
    }
    if (action === 'decline') {
        delete user.schoolActivities.invite;
        addLog('You declined the ' + catalog[invite.id].name + ' offer.');
        UI.hideModal();
        saveGame();
        return renderActivities();
    }
    if (action === 'sign' && !invite.deal) return;
    const contract = GameLogic.universityContract(user, true);
    if (!contract) return;
    if (action === 'sign') {
        const warning = user.universityEnrolled ? 'Signing ends your university enrollment without a degree. ' : '';
        UI.hideModal();
        return UI.showConfirm('Sign with ' + contract.team + '?', warning + 'This will replace your current job and start your professional career.', 'Sign Contract', () => {
            const active = state.gameState.user;
            const current = active.schoolActivities?.invite;
            if (current?.age !== invite.age || current.id !== invite.id || current.deal?.team !== contract.team ||
                !GameLogic.signUniversityContract(active)) return;
            addLog('You signed a ' + contract.totalYears + '-year contract with ' + contract.team + ' and received a ' + Utils.formatMoney(contract.signingBonus) + ' bonus!', 'major');
            UI.updateHeader(active);
            saveGame();
            renderAthleteManager();
        });
    }
    saveGame();
    const league = PRO_SPORTS_LEAGUES[invite.id];
    const locked = !hasPurchasedPack('athlete_pack');
    const tier = { late: 'Promising Prospect', round2: 'Highly Recruited', round1: 'Elite Prospect' }[invite.deal.round];
    const reason = locked ? 'Unlock the Athlete & Pro Sports pack in The Spot to sign.' : user.health < 50 ? 'Recover to 50 Health to sign.' : '';
    UI.showCustomModal({
        title: contract.team,
        content: `<div class="space-y-3 text-left text-sm text-slate-300">
            <p class="font-bold text-emerald-400">${tier} · ${catalog[invite.id].name}</p>
            <p>${league.leagueName} · ${league.levels[0].title}</p>
            <div class="p-3 rounded-xl bg-slate-800">
                <strong class="text-lg text-emerald-400">${Utils.formatMoney(contract.totalValue)} over ${contract.totalYears} years</strong>
                <p>${Utils.formatMoney(contract.annualSalary)} per year</p>
                <p>Signing bonus · ${Utils.formatMoney(contract.signingBonus)}</p>
            </div>
            <p class="text-xs text-amber-400">Expires on your next birthday. ${reason}</p>
            <button data-action="proRecruitment" data-args="${locked ? 'store' : 'sign'}" ${!locked && reason ? 'disabled' : ''} class="w-full bg-emerald-700 text-white font-bold rounded-xl p-3 disabled:opacity-50">${locked ? 'View Athlete Pack in Store' : 'Sign Contract'}</button>
            <div class="grid grid-cols-2 gap-2">
                <button data-action="proRecruitment" data-args="decline" class="p-2 text-red-400">Decline Offer</button>
                <button data-action="closeModal" class="p-2 text-white">Decide Later</button>
            </div>
        </div>`
    });
}
