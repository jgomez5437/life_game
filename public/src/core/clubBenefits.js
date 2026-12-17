// Tier numbers are persisted. Zero is a non-member.
export const tiers = [
    { name: 'Gold', threshold: 2500000, color: '#ffce72', bg: '#624322' },
    { name: 'Diamond', threshold: 10000000, color: '#86edff', bg: '#175b72' },
    { name: 'Black', threshold: 50000000, color: '#dae2f4', bg: '#343745' },
    { name: 'Royal', threshold: 250000000, color: '#e6baff', bg: '#552974' },
    { name: 'Billionaire Circle', threshold: 1000000000, color: '#83f7cf', bg: '#105949' },
    { name: 'Dynasty', threshold: 10000000000, color: '#ffcb9b', bg: '#862f36' }
];

export const roles = [
    { id: 'chef', name: 'Private Chef', salary: 120000, boosts: { health: 10, happiness: 5 }, benefit: '+10 Health and +5 Happiness annually' },
    { id: 'trainer', name: 'Personal Trainer', salary: 150000, boosts: { health: 10, looks: 8 }, benefit: '+10 Health and +8 Looks annually' },
    { id: 'stylist', name: 'Personal Stylist', salary: 100000, boosts: { looks: 15 }, benefit: '+15 Looks annually' },
    { id: 'assistant', name: 'Personal Assistant', salary: 90000, benefit: '1 extra spa visit and 2 extra gym visits each year' },
    { id: 'guard', name: 'Bodyguard', salary: 180000, benefit: 'Prevents vacation attacks and wallet theft' },
    { id: 'physician', name: 'Private Physician', salary: 300000, boosts: { health: 10 }, benefit: '+10 Health annually and half the risk of new annual illnesses' },
    { id: 'advisor', name: 'Financial Advisor', salary: 250000, benefit: 'Raises savings interest from 3.5% to 5% APY' }
];

export const tierNumber = user => Math.max(user?.clubMember ? 1 : 0,
    Number.isInteger(user?.clubTier) && tiers[user.clubTier - 1] ? user.clubTier : 0);
export const currentTier = user => tiers[tierNumber(user) - 1] ?? tiers[0];
export const suspended = user => user?.inPrison || user?.prison?.inPrison;
export const hasStaff = (user, id) => !suspended(user) && !!user?.clubStaff?.includes(id);
export const payroll = user => roles.reduce((sum, role) => sum + (hasStaff(user, role.id) ? role.salary : 0), 0);
export const spaLimit = user => 2 + (hasStaff(user, 'assistant') ? 1 : 0);
export const gymLimit = user => hasStaff(user, 'assistant') ? 6 : 4;
export const savingsRate = user => hasStaff(user, 'advisor') ? 0.05 : 0.035;
export const savingsLabel = user => (savingsRate(user) * 100).toFixed(1).replace(/\.0$/, '') + '%';
