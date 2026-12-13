import { jest } from '@jest/globals';
import { GameLogic } from '../../../public/src/core/gameLogic.js';

describe('Prison System Logic', () => {
    let mockUser;

    beforeEach(() => {
        mockUser = {
            username: 'John Doe',
            gender: 'male',
            age: 25,
            money: 1000,
            health: 80,
            happiness: 70,
            smarts: 70,
            looks: 60,
            criminalRecord: [],
            relationships: [
                { id: 'rel_1', name: 'Jane Doe', category: 'spouse', type: 'Wife', gender: 'female', age: 24, status: 80 },
                { id: 'rel_2', name: 'Bob Smith', category: 'friend', type: 'Best Friend', gender: 'male', age: 25, status: 60 },
                { id: 'rel_3', name: 'Mary Doe', category: 'parent', type: 'Mother', gender: 'female', age: 50, status: 75 }
            ]
        };
    });

    test('initPrisonState correctly initializes incarceration state and applies conviction shock', () => {
        const verdict = {
            verdict: 'guilty',
            fine: 5000,
            sentenceYears: 5,
            crime: { id: 'gta', name: 'Grand Theft Auto', category: 'heist' }
        };

        GameLogic.initPrisonState(mockUser, verdict);

        expect(mockUser.inPrison).toBe(true);
        expect(mockUser.prisonSentenceRemaining).toBe(5);
        expect(mockUser.prisonTotalSentence).toBe(5);
        expect(mockUser.prisonSecurity).toBe('Maximum');
        expect(mockUser.prisonStats).toBeDefined();
        expect(mockUser.cellmate).toBeDefined();

        // Conviction shock check
        const spouse = mockUser.relationships.find(r => r.id === 'rel_1');
        const friend = mockUser.relationships.find(r => r.id === 'rel_2');
        const mother = mockUser.relationships.find(r => r.id === 'rel_3');

        expect(spouse.status).toBe(60); // 80 - 20
        expect(friend.status).toBe(35); // 60 - 25
        expect(mother.status).toBe(60); // 75 - 15
    });

    test('processPrisonAgeUp decrements sentence and applies differentiated relationship decay', () => {
        const verdict = {
            verdict: 'guilty',
            fine: 1000,
            sentenceYears: 2,
            crime: { id: 'pickpocket', name: 'Pickpocket', category: 'petty' }
        };

        GameLogic.initPrisonState(mockUser, verdict);
        
        // Initial values post-conviction shock: spouse=60, friend=35, mother=60
        GameLogic.processPrisonAgeUp(mockUser);

        const spouse = mockUser.relationships.find(r => r.id === 'rel_1');
        const friend = mockUser.relationships.find(r => r.id === 'rel_2');
        const mother = mockUser.relationships.find(r => r.id === 'rel_3');

        expect(spouse.status).toBe(48); // 60 - 12
        expect(friend.status).toBe(15); // 35 - 20
        expect(mother.status).toBe(52); // 60 - 8
    });

    test('sendPrisonLetter boosts relationship status with target contact', () => {
        const verdict = { verdict: 'guilty', fine: 500, sentenceYears: 3, crime: { id: 'shoplift', category: 'petty' } };
        GameLogic.initPrisonState(mockUser, verdict);

        mockUser.prisonStats.canteenCash = 20;
        const initialStatus = mockUser.relationships[0].status;

        const letterRes = GameLogic.sendPrisonLetter(mockUser, 'rel_1');
        expect(letterRes.success).toBe(true);
        expect(mockUser.relationships[0].status).toBe(initialStatus + 15);
        expect(mockUser.prisonStats.canteenCash).toBe(15);
    });

    test('requestConjugalVisit requires high guard relation and triggers pregnancy chance', () => {
        const verdict = { verdict: 'guilty', fine: 500, sentenceYears: 3, crime: { id: 'shoplift', category: 'petty' } };
        GameLogic.initPrisonState(mockUser, verdict);

        // Low guard relation denied
        mockUser.prisonStats.guardRelation = 20;
        const deniedRes = GameLogic.requestConjugalVisit(mockUser, 'rel_1');
        expect(deniedRes.success).toBe(false);
        expect(deniedRes.msg).toContain('Guard relation is too low');

        // High guard relation granted
        mockUser.prisonStats.guardRelation = 70;
        const spyMath = jest.spyOn(Math, 'random').mockReturnValue(0.05); // Guarantee pregnancy roll < 0.35

        const grantedRes = GameLogic.requestConjugalVisit(mockUser, 'rel_1');
        expect(grantedRes.success).toBe(true);
        expect(grantedRes.pregnancyOccurred).toBe(true);
        expect(mockUser.isExpecting).toBe(true);
        expect(mockUser.expectingWithId).toBe('rel_1');

        spyMath.mockRestore();
    });

    test('Cellmate interaction builds relationship and canteen cash sharing', () => {
        const verdict = { verdict: 'guilty', fine: 500, sentenceYears: 3, crime: { id: 'shoplift', category: 'petty' } };
        GameLogic.initPrisonState(mockUser, verdict);

        const initialStatus = mockUser.cellmate.status;
        const chatRes = GameLogic.interactCellmate(mockUser, 'talk');

        expect(chatRes.success).toBe(true);
        expect(mockUser.cellmate.status).toBeGreaterThan(initialStatus);

        // Share snack
        mockUser.prisonStats.canteenCash = 20;
        const snackRes = GameLogic.interactCellmate(mockUser, 'share_snack');

        expect(snackRes.success).toBe(true);
        expect(mockUser.prisonStats.canteenCash).toBe(10);
    });

    test('Prison job assignment generates annual canteen income', () => {
        const verdict = { verdict: 'guilty', fine: 500, sentenceYears: 3, crime: { id: 'burglary', category: 'heist' } };
        GameLogic.initPrisonState(mockUser, verdict);

        GameLogic.doPrisonJob(mockUser, 'Kitchen Duty');
        expect(mockUser.prisonStats.prisonJob).toBe('Kitchen Duty');

        const initialCash = mockUser.prisonStats.canteenCash;
        GameLogic.processPrisonAgeUp(mockUser);

        expect(mockUser.prisonStats.canteenCash).toBe(initialCash + 350);
    });

    test('Canteen store purchases snacks and contraband', () => {
        const verdict = { verdict: 'guilty', fine: 500, sentenceYears: 3, crime: { id: 'vandalism', category: 'petty' } };
        GameLogic.initPrisonState(mockUser, verdict);
        mockUser.prisonStats.canteenCash = 100;

        const buySnack = GameLogic.buyCanteenItem(mockUser, 'ramen');
        expect(buySnack.success).toBe(true);
        expect(mockUser.prisonStats.canteenCash).toBe(95);

        const buyContraband = GameLogic.buyCanteenItem(mockUser, 'shank');
        expect(buyContraband.success).toBe(true);
        expect(mockUser.prisonStats.canteenCash).toBe(15);
        expect(mockUser.prisonStats.contraband).toContain('Handmade Shank');
    });

    test('Studying law increases Law Study points and smarts', () => {
        const verdict = { verdict: 'guilty', fine: 500, sentenceYears: 3, crime: { id: 'burglary', category: 'heist' } };
        GameLogic.initPrisonState(mockUser, verdict);

        const studyRes = GameLogic.studyPrisonLaw(mockUser);
        expect(studyRes.success).toBe(true);
        expect(mockUser.prisonStats.lawStudied).toBe(15);
        expect(mockUser.smarts).toBe(72);
    });

    test('Parole hearing requires serving at least 50% of total sentence', () => {
        const verdict = { verdict: 'guilty', fine: 500, sentenceYears: 4, crime: { id: 'gta', category: 'heist' } };
        GameLogic.initPrisonState(mockUser, verdict);

        const premature = GameLogic.attemptParoleBoard(mockUser);
        expect(premature.success).toBe(false);
        expect(premature.msg).toContain('serve at least 50%');

        GameLogic.processPrisonAgeUp(mockUser);
        GameLogic.processPrisonAgeUp(mockUser);

        mockUser.prisonStats.goodBehaviorPoints = 80;
        mockUser.prisonStats.guardRelation = 80;

        const paroleEligible = GameLogic.attemptParoleBoard(mockUser);
        expect(paroleEligible.success).toBe(true);
    });

    test('Failed escape attempt increases sentence and places player in solitary confinement', () => {
        const verdict = { verdict: 'guilty', fine: 500, sentenceYears: 3, crime: { id: 'gta', category: 'heist' } };
        GameLogic.initPrisonState(mockUser, verdict);

        mockUser.smarts = 0;
        mockUser.health = 10;

        const spyMath = jest.spyOn(Math, 'random').mockReturnValue(0.99);

        const escapeRes = GameLogic.attemptPrisonEscape(mockUser, 'tunnel');

        expect(escapeRes.escaped).toBe(false);
        expect(mockUser.prisonSentenceRemaining).toBe(8);
        expect(mockUser.prisonStats.solitaryTurns).toBe(2);
        expect(mockUser.prisonSecurity).toBe('Maximum');

        spyMath.mockRestore();
    });

    test('generateYardInmates creates inmates with full names and avatars', () => {
        const verdict = { verdict: 'guilty', fine: 500, sentenceYears: 3, crime: { id: 'gta', category: 'heist' } };
        GameLogic.initPrisonState(mockUser, verdict);

        expect(mockUser.yardInmates.length).toBeGreaterThan(0);
        mockUser.yardInmates.forEach(inmate => {
            expect(inmate.name.split(' ').length).toBeGreaterThanOrEqual(2);
            expect(inmate.appearance).toBeDefined();
        });
    });

    test('Enhanced yard inmate interactions work correctly', () => {
        const verdict = { verdict: 'guilty', fine: 500, sentenceYears: 3, crime: { id: 'gta', category: 'heist' } };
        GameLogic.initPrisonState(mockUser, verdict);

        const snitch = mockUser.yardInmates.find(i => i.role === 'Prison Snitch');
        mockUser.prisonStats.contraband = ['Pack of Cigarettes'];

        const frameRes = GameLogic.interactYardInmate(mockUser, snitch.id, 'frame_snitch');
        expect(frameRes.success).toBe(true);
        expect(mockUser.prisonStats.snitchFramed).toBe(true);
        expect(mockUser.prisonStats.contraband.length).toBe(0);
    });

    test('Contraband cellphone allows secret outside contacts and legal help', () => {
        const verdict = { verdict: 'guilty', fine: 500, sentenceYears: 3, crime: { id: 'gta', category: 'heist' } };
        GameLogic.initPrisonState(mockUser, verdict);

        mockUser.prisonStats.contraband = ['Contraband Cellphone'];

        const spyMath = jest.spyOn(Math, 'random').mockReturnValue(0.99);

        const initialStatus = mockUser.relationships[0].status;
        const callRes = GameLogic.useContrabandPhone(mockUser, 'contact', 'rel_1');

        expect(callRes.success).toBe(true);
        expect(mockUser.relationships[0].status).toBe(initialStatus + 20);

        const legalRes = GameLogic.useContrabandPhone(mockUser, 'legal');
        expect(legalRes.success).toBe(true);
        expect(mockUser.prisonStats.lawStudied).toBe(35);

        spyMath.mockRestore();
    });

    test('sellContrabandItem converts cell stash contraband into canteen cash', () => {
        const verdict = { verdict: 'guilty', fine: 500, sentenceYears: 3, crime: { id: 'gta', category: 'heist' } };
        GameLogic.initPrisonState(mockUser, verdict);

        mockUser.prisonStats.canteenCash = 10;
        mockUser.prisonStats.contraband = ['Handmade Shank', 'Contraband Cellphone'];

        const res = GameLogic.sellContrabandItem(mockUser, 'Handmade Shank');
        expect(res.success).toBe(true);
        expect(res.sellPrice).toBe(50);
        expect(mockUser.prisonStats.canteenCash).toBe(60);
        expect(mockUser.prisonStats.contraband).toEqual(['Contraband Cellphone']);
    });

    test('Solitary confinement restricts cellmate, yard, and job interactions', () => {
        const verdict = { verdict: 'guilty', fine: 500, sentenceYears: 3, crime: { id: 'gta', category: 'heist' } };
        GameLogic.initPrisonState(mockUser, verdict);

        mockUser.prisonStats.solitaryTurns = 1;

        const cellmateRes = GameLogic.interactCellmate(mockUser, 'talk');
        expect(cellmateRes.success).toBe(false);
        expect(cellmateRes.msg).toContain('solitary confinement');

        const yardRes = GameLogic.workoutPrisonYard(mockUser, 'bench_press');
        expect(yardRes.success).toBe(false);
        expect(yardRes.msg).toContain('solitary confinement');

        const inmate = mockUser.yardInmates[0];
        const inmateRes = GameLogic.interactYardInmate(mockUser, inmate.id, 'chat');
        expect(inmateRes.success).toBe(false);

        const solitaryAct = GameLogic.doSolitaryActivity(mockUser, 'pushups');
        expect(solitaryAct.success).toBe(true);
    });

    test('attackPrisonInmate handles brawl victory, shank attacks, and fatal homicide penalties', () => {
        const verdict = { verdict: 'guilty', fine: 500, sentenceYears: 3, crime: { id: 'gta', category: 'heist' } };
        GameLogic.initPrisonState(mockUser, verdict);

        mockUser.health = 100;
        mockUser.smarts = 100;
        mockUser.prisonStats.contraband = ['Handmade Shank'];

        const targetInmate = mockUser.yardInmates[0];
        const spyMath = jest.spyOn(Math, 'random').mockReturnValue(0.01); // Win & Fatal Kill

        const res = GameLogic.attackPrisonInmate(mockUser, 'yard_inmate', targetInmate.id, 'shank');

        expect(res.success).toBe(true);
        expect(res.killed).toBe(true);
        expect(mockUser.prisonSentenceRemaining).toBe(18);
        expect(mockUser.prisonStats.solitaryTurns).toBe(2);
        expect(mockUser.prisonStats.respect).toBe(75);

        spyMath.mockRestore();
    });

    test('checkLifeStatus returns Inmate title when player is incarcerated', () => {
        const verdict = { verdict: 'guilty', fine: 500, sentenceYears: 3, crime: { id: 'gta', category: 'heist' } };
        GameLogic.initPrisonState(mockUser, verdict);

        expect(mockUser.inPrison).toBe(true);
        expect(mockUser.jobTitle).toBeNull();

        const status = GameLogic.checkLifeStatus(mockUser);
        expect(status).toContain('Inmate');
    });

    test('attackPrisonInmate can trigger guard detection and solitary confinement penalty', () => {
        const verdict = { verdict: 'guilty', fine: 500, sentenceYears: 3, crime: { id: 'gta', category: 'heist' } };
        GameLogic.initPrisonState(mockUser, verdict);

        mockUser.health = 100;
        mockUser.smarts = 100;
        const targetInmate = mockUser.yardInmates[0];

        // Mock Math.random to simulate winning brawl but getting caught by guards:
        // 1: inmate defense roll, 2: win combat roll, 3: not killed roll, 4: caught by guards roll
        const spyMath = jest.spyOn(Math, 'random')
            .mockReturnValueOnce(0.1)  // inmate defense
            .mockReturnValueOnce(0.01) // win combat
            .mockReturnValueOnce(0.8)  // not killed
            .mockReturnValueOnce(0.1); // caught by guards

        const res = GameLogic.attackPrisonInmate(mockUser, 'yard_inmate', targetInmate.id, 'fists');

        expect(res.success).toBe(true);
        expect(res.solitary).toBe(true);
        expect(mockUser.prisonStats.solitaryTurns).toBe(1);
        expect(res.msg).toContain('BRAWL CAUGHT');

        spyMath.mockRestore();
    });

    test('processPrisonAgeUp decrements remaining sentence even while in solitary confinement', () => {
        const verdict = { verdict: 'guilty', fine: 500, sentenceYears: 5, crime: { id: 'gta', category: 'heist' } };
        GameLogic.initPrisonState(mockUser, verdict);

        mockUser.prisonStats.solitaryTurns = 2;
        expect(mockUser.prisonSentenceRemaining).toBe(5);

        const ageRes = GameLogic.processPrisonAgeUp(mockUser);

        expect(mockUser.prisonSentenceRemaining).toBe(4); // 5 - 1 = 4
        expect(mockUser.prisonStats.solitaryTurns).toBe(1); // 2 - 1 = 1
        expect(ageRes.events).toContain("Spent another grueling year in solitary confinement.");
    });

    test('killing cellmate sets cellmate to null during solitary, and assigns new cellmate upon return to Gen Pop', () => {
        const verdict = { verdict: 'guilty', fine: 500, sentenceYears: 5, crime: { id: 'gta', category: 'heist' } };
        GameLogic.initPrisonState(mockUser, verdict);

        mockUser.health = 100;
        mockUser.smarts = 100;

        const spyMath = jest.spyOn(Math, 'random').mockReturnValue(0.01); // Win & Fatal Kill
        const attackRes = GameLogic.attackPrisonInmate(mockUser, 'cellmate', 'cellmate', 'fists');
        expect(attackRes.killed).toBe(true);
        expect(mockUser.cellmate).toBeNull();
        expect(mockUser.prisonStats.solitaryTurns).toBe(2);
        spyMath.mockRestore();

        // 1st Year in Solitary: Still no cellmate assigned
        const age1 = GameLogic.processPrisonAgeUp(mockUser);
        expect(mockUser.cellmate).toBeNull();
        expect(mockUser.prisonStats.solitaryTurns).toBe(1);
        expect(age1.newCellmate).toBeNull();

        // 2nd Year in Solitary: Still no cellmate assigned
        const age2 = GameLogic.processPrisonAgeUp(mockUser);
        expect(mockUser.cellmate).toBeNull();
        expect(mockUser.prisonStats.solitaryTurns).toBe(0);
        expect(age2.newCellmate).toBeNull();

        // 3rd Year: Back in Gen Pop! New cellmate assigned and returned in result
        const age3 = GameLogic.processPrisonAgeUp(mockUser);
        expect(mockUser.cellmate).not.toBeNull();
        expect(age3.newCellmate).not.toBeNull();
        expect(age3.newCellmate.name).toBe(mockUser.cellmate.name);
    });

    test('processPrisonAgeUp increments age of outside relationships every year', () => {
        const verdict = { verdict: 'guilty', fine: 500, sentenceYears: 5, crime: { id: 'gta', category: 'heist' } };
        GameLogic.initPrisonState(mockUser, verdict);

        mockUser.relationships = [
            { id: 'rel_mom', name: 'Mary Smith', type: 'Mother', age: 45, status: 80, category: 'family' },
            { id: 'rel_friend', name: 'Bob Jones', type: 'Friend', age: 25, status: 50, category: 'friend' }
        ];

        GameLogic.processPrisonAgeUp(mockUser);

        expect(mockUser.relationships.find(r => r.id === 'rel_mom').age).toBe(46);
        expect(mockUser.relationships.find(r => r.id === 'rel_friend').age).toBe(26);
    });

    test('interactCellmate supports both talk and chat actions', () => {
        const verdict = { verdict: 'guilty', fine: 500, sentenceYears: 3, crime: { id: 'gta', category: 'heist' } };
        GameLogic.initPrisonState(mockUser, verdict);

        const initialStatus = mockUser.cellmate.status;
        const talkRes = GameLogic.interactCellmate(mockUser, 'talk');
        expect(talkRes.success).toBe(true);
        expect(mockUser.cellmate.status).toBe(initialStatus + 8);

        const chatRes = GameLogic.interactCellmate(mockUser, 'chat');
        expect(chatRes.success).toBe(true);
        expect(mockUser.cellmate.status).toBe(initialStatus + 16);
    });

    test('interactYardInmate defensively delegates when passed a cellmate reference', () => {
        const verdict = { verdict: 'guilty', fine: 500, sentenceYears: 3, crime: { id: 'gta', category: 'heist' } };
        GameLogic.initPrisonState(mockUser, verdict);

        const initialStatus = mockUser.cellmate.status;

        // When passing 'cellmate' as ID
        const resByLiteral = GameLogic.interactYardInmate(mockUser, 'cellmate', 'chat');
        expect(resByLiteral.success).toBe(true);
        expect(mockUser.cellmate.status).toBe(initialStatus + 8);

        // When passing the cellmate's specific ID
        const resById = GameLogic.interactYardInmate(mockUser, mockUser.cellmate.id, 'chat');
        expect(resById.success).toBe(true);
        expect(mockUser.cellmate.status).toBe(initialStatus + 16);
    });

    test('All yard inmate roles and actions execute properly', () => {
        const verdict = { verdict: 'guilty', fine: 500, sentenceYears: 3, crime: { id: 'gta', category: 'heist' } };
        GameLogic.initPrisonState(mockUser, verdict);
        mockUser.prisonStats.canteenCash = 200;

        const boss = mockUser.yardInmates.find(i => i.role === 'Yard Boss');
        const recruiter = mockUser.yardInmates.find(i => i.role === 'Gang Recruiter');
        const snitch = mockUser.yardInmates.find(i => i.role === 'Prison Snitch');
        const dealer = mockUser.yardInmates.find(i => i.role === 'Contraband Dealer');

        // Chat with all yard inmates
        expect(GameLogic.interactYardInmate(mockUser, boss.id, 'chat').success).toBe(true);
        expect(GameLogic.interactYardInmate(mockUser, recruiter.id, 'chat').success).toBe(true);
        expect(GameLogic.interactYardInmate(mockUser, snitch.id, 'chat').success).toBe(true);
        expect(GameLogic.interactYardInmate(mockUser, dealer.id, 'chat').success).toBe(true);

        // Yard Boss Protection
        const protRes = GameLogic.interactYardInmate(mockUser, boss.id, 'protection');
        expect(protRes.success).toBe(true);
        expect(mockUser.prisonStats.canteenCash).toBe(150);

        // Gang Recruiter: Join Gang
        const joinRes = GameLogic.interactYardInmate(mockUser, recruiter.id, 'join_gang');
        expect(joinRes.success).toBe(true);
        expect(mockUser.prisonStats.gang).not.toBe('None');

        // Gang Recruiter: Gang Mission
        const missionRes = GameLogic.interactYardInmate(mockUser, recruiter.id, 'gang_mission');
        expect(missionRes.success).toBe(true);
        expect(mockUser.prisonStats.canteenCash).toBe(200);

        // Prison Snitch: Bribe Snitch
        const bribeRes = GameLogic.interactYardInmate(mockUser, snitch.id, 'bribe_snitch');
        expect(bribeRes.success).toBe(true);
        expect(mockUser.prisonStats.snitchPacified).toBe(true);
        expect(mockUser.prisonStats.canteenCash).toBe(175);

        // Prison Snitch: Confront Snitch
        const confrontRes = GameLogic.interactYardInmate(mockUser, snitch.id, 'confront_snitch');
        expect(confrontRes.success).toBe(true);
    });

    test('Lethal shank attack only removes 1 shank when player has multiple shanks', () => {
        const verdict = { verdict: 'guilty', fine: 500, sentenceYears: 3, crime: { id: 'gta', category: 'heist' } };
        GameLogic.initPrisonState(mockUser, verdict);

        mockUser.health = 100;
        mockUser.smarts = 100;
        mockUser.prisonStats.contraband = ['Handmade Shank', 'Handmade Shank'];

        const targetInmate = mockUser.yardInmates[0];
        const spyMath = jest.spyOn(Math, 'random').mockReturnValue(0.01); // Win & Fatal Kill

        const res = GameLogic.attackPrisonInmate(mockUser, 'yard_inmate', targetInmate.id, 'shank');

        expect(res.success).toBe(true);
        expect(res.killed).toBe(true);
        expect(mockUser.prisonStats.contraband).toEqual(['Handmade Shank']);

        spyMath.mockRestore();
    });

    test('applySentencing preserves negative debt balances and assesses fines correctly', () => {
        mockUser.money = -5000;
        const verdict = {
            verdict: 'guilty',
            fine: 2500,
            sentenceYears: 3,
            crime: { id: 'gta', name: 'Grand Theft Auto', category: 'heist' }
        };

        GameLogic.applySentencing(mockUser, verdict);

        expect(mockUser.money).toBe(-7500);
        expect(mockUser.inPrison).toBe(true);
        expect(mockUser.prisonStats.canteenCash).toBe(0); // Clamped to non-negative
    });

    test('processPrisonAgeUp adds $250 gate money upon full sentence completion while preserving debt balance', () => {
        mockUser.money = -7500;
        const verdict = {
            verdict: 'guilty',
            fine: 0,
            sentenceYears: 1,
            crime: { id: 'shoplift', name: 'Shoplifting', category: 'petty' }
        };

        GameLogic.initPrisonState(mockUser, verdict);
        expect(mockUser.prisonSentenceRemaining).toBe(1);

        const ageRes = GameLogic.processPrisonAgeUp(mockUser);
        expect(ageRes.released).toBe(true);
        expect(mockUser.inPrison).toBe(false);
        expect(mockUser.prisonSentenceRemaining).toBe(0);
        expect(mockUser.money).toBe(-7250); // -7500 + 250 gate money
        expect(ageRes.message).toContain('$250 in gate money');
    });

    test('attemptSentenceAppeal adds $250 gate money upon release', () => {
        mockUser.money = -3000;
        const verdict = { verdict: 'guilty', fine: 0, sentenceYears: 5, crime: { id: 'gta', category: 'heist' } };
        GameLogic.initPrisonState(mockUser, verdict);

        const spy = jest.spyOn(Math, 'random').mockReturnValue(0.01); // Overturn appeal
        const res = GameLogic.attemptSentenceAppeal(mockUser, 'self');

        expect(res.released).toBe(true);
        expect(mockUser.inPrison).toBe(false);
        expect(mockUser.prisonSentenceRemaining).toBe(0);
        expect(mockUser.money).toBe(-2750); // -3000 + 250 gate money

        spy.mockRestore();
    });

    test('attemptParoleBoard adds $250 gate money upon parole grant', () => {
        mockUser.money = -4000;
        const verdict = { verdict: 'guilty', fine: 0, sentenceYears: 4, crime: { id: 'gta', category: 'heist' } };
        GameLogic.initPrisonState(mockUser, verdict);
        mockUser.prisonSentenceRemaining = 2; // 50% served (2 of 4)
        mockUser.prisonStats.goodBehaviorPoints = 100;
        mockUser.prisonStats.guardRelation = 100;

        const spy = jest.spyOn(Math, 'random').mockReturnValue(0.01); // Grant parole
        const res = GameLogic.attemptParoleBoard(mockUser);

        expect(res.released).toBe(true);
        expect(mockUser.inPrison).toBe(false);
        expect(mockUser.prisonSentenceRemaining).toBe(0);
        expect(mockUser.money).toBe(-3750); // -4000 + 250 gate money

        spy.mockRestore();
    });

    test('Mafia members retain rank across incarceration, get +20 initial respect, and restore rank upon sentence completion, parole, appeal, and escape', () => {
        const makeMafiaUser = () => ({
            ...mockUser,
            careerTrack: 'mafia_syndicate',
            careerLevel: 3,
            jobTitle: 'Underboss',
            jobSalary: 185000,
            salary: 185000,
            yearsInRole: 4,
            yearsInCareer: 12,
            relationships: []
        });

        // 1. Non-prison felony conviction leaves Mafia career untouched
        const probationUser = makeMafiaUser();
        GameLogic.applySentencing(probationUser, {
            verdict: 'guilty',
            fine: 1000,
            sentenceYears: 0,
            crime: { id: 'bribe', name: 'Bribery', category: 'felony' }
        });
        expect(probationUser.inPrison).toBeFalsy();
        expect(probationUser.careerTrack).toBe('mafia_syndicate');
        expect(probationUser.jobTitle).toBe('Underboss');

        // 2. Sentence completion restores retained Mafia career
        const sentenceUser = makeMafiaUser();
        GameLogic.initPrisonState(sentenceUser, { sentenceYears: 1, crime: { id: 'heist', category: 'heist' } });
        expect(sentenceUser.prisonStats.respect).toBe(45); // 25 base + 20 underworld clout
        expect(sentenceUser.careerTrack).toBeNull();
        expect(sentenceUser.retainedMafiaCareer?.jobTitle).toBe('Underboss');

        const relRes = GameLogic.processPrisonAgeUp(sentenceUser);
        expect(relRes.released).toBe(true);
        expect(sentenceUser.careerTrack).toBe('mafia_syndicate');
        expect(sentenceUser.careerLevel).toBe(3);
        expect(sentenceUser.jobTitle).toBe('Underboss');
        expect(sentenceUser.jobSalary).toBe(185000);
        expect(sentenceUser.retainedMafiaCareer).toBeNull();
        expect(relRes.message).toContain('The Syndicate welcomed you back as a Underboss');

        // 3. Sentence appeal & parole & escape all restore Mafia career
        const appealUser = makeMafiaUser();
        GameLogic.initPrisonState(appealUser, { sentenceYears: 4, crime: { id: 'gta', category: 'heist' } });
        const spy = jest.spyOn(Math, 'random').mockReturnValue(0.01);
        const appRes = GameLogic.attemptSentenceAppeal(appealUser, 'top');
        expect(appRes.released).toBe(true);
        expect(appealUser.careerTrack).toBe('mafia_syndicate');
        expect(appealUser.jobTitle).toBe('Underboss');

        const paroleUser = makeMafiaUser();
        GameLogic.initPrisonState(paroleUser, { sentenceYears: 4, crime: { id: 'gta', category: 'heist' } });
        paroleUser.prisonSentenceRemaining = 2;
        paroleUser.prisonStats.goodBehaviorPoints = 100;
        paroleUser.prisonStats.guardRelation = 100;
        const parRes = GameLogic.attemptParoleBoard(paroleUser);
        expect(parRes.released).toBe(true);
        expect(paroleUser.careerTrack).toBe('mafia_syndicate');

        const escUser = makeMafiaUser();
        GameLogic.initPrisonState(escUser, { sentenceYears: 5, crime: { id: 'gta', category: 'heist' } });
        const escRes = GameLogic.attemptPrisonEscape(escUser, 'tunnel');
        expect(escRes.escaped).toBe(true);
        expect(escUser.careerTrack).toBe('mafia_syndicate');
        spy.mockRestore();
    });
});

