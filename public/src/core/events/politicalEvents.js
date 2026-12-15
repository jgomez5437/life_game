import { GameLogic } from '../gameLogic.js';
import { ensureEventFlags } from './eventHelpers.js';

export const POLITICAL_EVENTS = {
    political_backroom_bribe: {
        id: 'political_backroom_bribe',
        category: 'politics',
        minAge: 21,
        maxAge: 95,
        probability: 0.42,
        priority: 65,
        cooldownYears: 2,
        condition: (user) => Boolean(
            user?.careerTrack === 'politician' &&
            user?.politicalCareer?.officeKey &&
            !user.inPrison
        ),
        getTargetNPC: () => null,
        render: (user) => {
            const flags = user && typeof user === 'object' ? ensureEventFlags(user) : {};
            const isActivePolitician = Boolean(user?.careerTrack === 'politician' && user?.politicalCareer?.officeKey);
            const currentTier = Math.max(1, Math.min(6, Number(user?.politicalCareer?.tier) || 1));
            let offer = flags.pendingPoliticalBribe;
            if (!offer || offer.age !== (user?.age || 0) || offer.tier !== currentTier) {
                offer = GameLogic.generatePoliticalBribeOffer(user);
                if (isActivePolitician) {
                    flags.pendingPoliticalBribe = offer;
                }
            }

            const options = [
                {
                    id: 'accept_bribe',
                    title: `Accept $${offer.payout.toLocaleString()} Kickback`,
                    description: `Pocket cash from ${offer.orgName} (+${offer.heatSpike}% Scandal Heat, impeachment risk)`,
                    icon: 'fa-sack-dollar',
                    color: 'red',
                    badge: `+$${offer.payout.toLocaleString()}`
                }
            ];

            if (offer.canRedirectWarChest) {
                const chestCut = Math.max(1000, Math.round(offer.payout * 0.35));
                options.push({
                    id: 'redirect_war_chest',
                    title: `Redirect $${chestCut.toLocaleString()} to Campaign War Chest`,
                    description: 'Reject personal cash and steer a smaller legal donation to your campaign (+8% Heat)',
                    icon: 'fa-landmark',
                    color: 'amber',
                    badge: `+$${chestCut.toLocaleString()} Chest`
                });
            }

            options.push(
                {
                    id: 'report_authorities',
                    title: 'Report Offer to Ethics Authorities',
                    description: offer.partyType === 'mob_boss'
                        ? 'Big approval surge (-10% Heat), but mob enforcers may retaliate!'
                        : 'Expose the scheme publicly (+9% Approval, -10% Heat)',
                    icon: 'fa-user-shield',
                    color: 'emerald',
                    badge: offer.partyType === 'mob_boss' ? 'Retaliation Risk' : '+9% Approval'
                },
                {
                    id: 'decline_clean',
                    title: 'Refuse Cleanly & Walk Away',
                    description: 'Turn down the money quietly (+4% Approval, -4% Heat)',
                    icon: 'fa-hand-paper',
                    color: 'blue'
                }
            );

            return {
                title: `Backroom Offer: ${offer.actorName}`,
                badge: offer.badge || 'Political Intrigue',
                badgeColor: offer.badgeColor || 'bg-rose-700',
                avatar: null,
                narrative: offer.narrative,
                options
            };
        },
        resolve: (user, _targetNPC, choiceId) => {
            const flags = ensureEventFlags(user);
            const offer = flags.pendingPoliticalBribe || GameLogic.generatePoliticalBribeOffer(user);
            delete flags.pendingPoliticalBribe;
            const res = GameLogic.resolvePoliticalBribeOffer(user, offer, choiceId);
            return {
                log: res.log,
                logType: res.logType || 'neutral',
                badges: res.badges || []
            };
        }
    }
};
