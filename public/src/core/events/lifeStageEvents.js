import { savingsLabel } from '../clubBenefits.js';
import { GameLogic } from '../gameLogic.js';
import { activityStage } from '../logic/schoolActivitiesLogic.js';
import { Utils } from '../../ui/utils.js';

const clubs = [
    { id: 'coding', title: 'Code a puzzle game', description: 'Build the first level with the coding club.', icon: 'fa-code', color: 'blue' },
    { id: 'leadership', title: 'Run the school fundraiser', description: 'Recruit volunteers and lead the team.', icon: 'fa-users', color: 'emerald' },
    { id: 'design', title: 'Design the yearbook', description: 'Turn class photos into a cover everyone will remember.', icon: 'fa-palette', color: 'purple' }
];

const once = { getTargetNPC: () => null, oncePerLife: true, probability: 0.25, priority: 25 };
const clubGain = (user, id) => Math.min(10, 100 - GameLogic.getSkillXp(user, id));
const loanPayment = user => Math.min(1000, user.studentLoans || 0);
function consultingFee(user) {
    const salary = user.lifeEventFlags?.retiredSalary;
    return salary > 0 ? Math.min(15000, Math.round(salary * 0.1)) : 2500;
}

export const LIFE_STAGE_EVENTS = {
    discover_your_talent: {
        ...once,
        id: 'discover_your_talent', category: 'school', minAge: 12, maxAge: 14,
        condition: user => user.age <= 14 && ['middle', 'high'].includes(activityStage(user)) &&
            clubs.some(club => clubGain(user, club.id) > 0),
        render: user => ({
            title: 'Discover Your Talent', badge: 'School workshop', badgeColor: 'bg-indigo-600',
            narrative: 'Your school is hosting a one-day workshop. Which project will you try?',
            options: clubs.every(club => !clubGain(user, club.id))
                ? [{ id: 'pass', title: 'Let another student take the spot', description: 'You already mastered these skills.', color: 'slate' }]
                : clubs.map(club => {
                    const gain = clubGain(user, club.id);
                    return { ...club, disabled: !gain, badge: gain ? `+${gain} ${club.id} XP` : 'Already mastered' };
                })
        }),
        resolve(user, npc, id) {
            if (id === 'pass') return { log: 'You gave another student your workshop spot.', logType: 'neutral' };
            if (!clubs.some(club => club.id === id)) return;
            const gain = clubGain(user, id);
            GameLogic.getSkillState(user, id).xp += gain;
            return { log: `Your school project earned you ${gain} ${id} XP.`, logType: 'good',
                badges: [{ label: `+${gain} ${id} XP`, tone: 'good' }] };
        }
    },
    get_ahead_financially: {
        ...once,
        id: 'get_ahead_financially', category: 'finance', minAge: 21, maxAge: 35,
        condition: user => user.age >= 21 && user.age <= 35 && !!user.jobTitle && !user.isStudent &&
            !user.universityEnrolled && !user.gradSchoolEnrolled && user.studentLoans > 0 && user.money >= 2000,
        render: user => ({
            title: 'Get Ahead Financially', badge: 'Personal finance', badgeColor: 'bg-emerald-600',
            narrative: `You have ${Utils.formatMoney(user.money)} in cash and owe ${Utils.formatMoney(user.studentLoans)} in student loans. Where should your next paycheck go?`,
            options: [
                { id: 'repay', title: `Pay ${Utils.formatMoney(loanPayment(user))} toward debt`, description: 'Make an extra payment on your student loans.', icon: 'fa-graduation-cap', color: 'blue', disabled: !(user.studentLoans > 0 && user.money >= loanPayment(user)) },
                { id: 'save', title: `Save ${Utils.formatMoney(1000)}`, description: `Earn ${savingsLabel(user)} annual interest in high-yield savings.`, icon: 'fa-piggy-bank', color: 'emerald', disabled: !(user.money >= 1000) },
                { id: 'keep', title: 'Keep the cash', description: 'Leave your balance available for upcoming bills.', icon: 'fa-wallet', color: 'slate' }
            ]
        }),
        resolve(user, npc, id) {
            if (id === 'repay') {
                const amount = loanPayment(user);
                if (amount > 0 && user.money >= amount) {
                    user.money -= amount;
                    user.studentLoans -= amount;
                    return { log: `You paid an extra ${Utils.formatMoney(amount)}. Student debt remaining: ${Utils.formatMoney(user.studentLoans)}.`,
                        logType: 'good', badges: [{ label: `−${Utils.formatMoney(amount)} student debt`, tone: 'good' }] };
                }
            }
            if (id === 'save') {
                const result = GameLogic.depositSavings(user, 1000);
                if (!result.success) return { log: result.msg, logType: 'neutral' };
                return { log: `You moved ${Utils.formatMoney(1000)} into high-yield savings.`, logType: 'good',
                    badges: [{ label: `+${Utils.formatMoney(1000)} savings`, tone: 'good' }] };
            }
            return { log: 'You kept your cash available for upcoming bills.', logType: 'neutral' };
        }
    },
    the_next_chapter: {
        ...once,
        id: 'the_next_chapter', category: 'career', minAge: 55, maxAge: 120,
        condition: user => user.age >= 55 && !!user.isRetired && !user.jobTitle &&
            !!(user.retiredFromJobTitle || user.retiredJobTitle || user.lastJobTitle || user.totalYearsWorked > 0),
        render: user => ({
            title: 'The Next Chapter', badge: 'Retirement', badgeColor: 'bg-purple-600',
            narrative: 'A former colleague asks for help on a short project. How do you want to spend your free time?',
            options: [
                { id: 'consult', title: 'Take the consulting job', description: 'Trade a few quiet weekends for a one-time fee.', badge: `+${Utils.formatMoney(consultingFee(user))} · −5 happiness`, icon: 'fa-briefcase', color: 'blue' },
                { id: 'mentor', title: 'Volunteer as a mentor', description: 'Coach a newcomer through their first project.', badge: '+5 happiness · +3 smarts', icon: 'fa-users', color: 'purple' },
                { id: 'rest', title: 'Make time for your health', description: 'Keep your mornings free for a daily walk.', badge: '+5 health', icon: 'fa-heart', color: 'emerald' }
            ]
        }),
        resolve(user, npc, id) {
            if (id === 'consult') {
                const fee = consultingFee(user);
                user.money = (user.money || 0) + fee;
                GameLogic.adjustStat(user, 'happiness', -5);
                return { log: `You gave up several weekends and earned ${Utils.formatMoney(fee)} consulting.`, logType: 'neutral' };
            }
            if (id === 'mentor') {
                GameLogic.adjustStat(user, 'happiness', 5);
                GameLogic.adjustStat(user, 'smarts', 3);
                return { log: 'Mentoring a newcomer lifted your spirits and kept your skills sharp.', logType: 'good' };
            }
            GameLogic.adjustStat(user, 'health', 5);
            return { log: 'You turned your free mornings into a healthy walking routine.', logType: 'good' };
        }
    }
};
