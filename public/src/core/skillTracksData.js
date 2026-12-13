// Skills & Instruments Progression Catalog (re-exported by constants.js)

export const SKILL_TRACKS = [
    {
        key: 'coding',
        category: 'general',
        name: 'Computer Programming & Software',
        shortName: 'Coding & Tech',
        icon: 'fa-laptop-code',
        color: 'indigo',
        minAge: 12,
        certificateTitle: 'Certified Software Architect',
        practiceStats: { smarts: 2, happiness: 1 },
        unlocksCareers: ['software_eng'],
        fastTrackCareers: [],
        boostsCareers: ['software_eng', 'banking', 'corp_finance'],
        impactSummary: 'Unlocks Software & IT career without a CS degree; boosts tech & finance pay.',
        courses: [
            { tier: 1, title: 'Intro to Python & Web Dev', cost: 400, xpGain: 25, minXp: 0, minAge: 12, stats: { smarts: 3 } },
            { tier: 2, title: 'Full-Stack Engineering Bootcamp', cost: 2500, xpGain: 35, minXp: 25, minAge: 16, stats: { smarts: 5 } },
            { tier: 3, title: 'Software Architect Certification', cost: 6000, xpGain: 40, minXp: 60, minAge: 18, stats: { smarts: 8 }, grantsCert: true }
        ]
    },
    {
        key: 'leadership',
        category: 'general',
        name: 'Public Speaking & Leadership',
        shortName: 'Leadership & Speaking',
        icon: 'fa-bullhorn',
        color: 'amber',
        minAge: 12,
        certificateTitle: 'Certified Executive Leader',
        practiceStats: { smarts: 1, looks: 1, happiness: 1 },
        unlocksCareers: ['marketing_track', 'banking', 'journalism', 'education_track'],
        fastTrackCareers: ['retail', 'real_estate'],
        boostsCareers: ['all'],
        impactSummary: 'Unlocks Business/Media/Teaching careers; fast-tracks Sales & Real Estate; boosts promotions in ALL jobs.',
        courses: [
            { tier: 1, title: 'Persuasion & Public Speaking Seminar', cost: 350, xpGain: 25, minXp: 0, minAge: 12, stats: { smarts: 2, looks: 2 } },
            { tier: 2, title: 'Executive Management & Negotiation', cost: 2000, xpGain: 35, minXp: 25, minAge: 16, stats: { smarts: 4, looks: 3 } },
            { tier: 3, title: 'Executive Leadership Certification', cost: 5500, xpGain: 40, minXp: 60, minAge: 18, stats: { smarts: 6, looks: 5 }, grantsCert: true }
        ]
    },
    {
        key: 'martial_arts',
        category: 'general',
        name: 'Martial Arts & Physical Defense',
        shortName: 'Martial Arts & Defense',
        icon: 'fa-hand-rock',
        color: 'red',
        minAge: 12,
        certificateTitle: 'Black Belt & Tactical Defense Master',
        practiceStats: { health: 2, looks: 1 },
        unlocksCareers: [],
        fastTrackCareers: ['law_enforcement', 'fire_service', 'military'],
        boostsCareers: ['law_enforcement', 'fire_service', 'military', 'mafia_syndicate'],
        impactSummary: 'Fast-tracks Police, Fire & Military careers; boosts Crime success (+15%), Police flee (+20%) & Prison fights.',
        courses: [
            { tier: 1, title: 'Self-Defense & Boxing Fundamentals', cost: 300, xpGain: 25, minXp: 0, minAge: 12, stats: { health: 4, looks: 2 } },
            { tier: 2, title: 'MMA & Tactical Combat Intensive', cost: 1800, xpGain: 35, minXp: 25, minAge: 15, stats: { health: 7, looks: 4 } },
            { tier: 3, title: 'Black Belt & Tactical Master Certification', cost: 4500, xpGain: 40, minXp: 60, minAge: 18, stats: { health: 10, looks: 6 }, grantsCert: true }
        ]
    },
    {
        key: 'culinary',
        category: 'general',
        name: 'Culinary Arts & Gastronomy',
        shortName: 'Culinary Arts',
        icon: 'fa-utensils',
        color: 'emerald',
        minAge: 12,
        certificateTitle: 'Master Chef & Hospitality Diploma',
        practiceStats: { happiness: 2, health: 1 },
        unlocksCareers: [],
        fastTrackCareers: ['food_service'],
        boostsCareers: ['food_service'],
        impactSummary: 'Fast-tracks Culinary & Hospitality career to Cook (+20% pay) and boosts Health & Happiness.',
        courses: [
            { tier: 1, title: 'Artisanal Cooking & Knife Skills', cost: 250, xpGain: 25, minXp: 0, minAge: 12, stats: { happiness: 4, health: 2 } },
            { tier: 2, title: 'Gastronomy & Pastry Intensive', cost: 1500, xpGain: 35, minXp: 25, minAge: 15, stats: { happiness: 6, health: 4 } },
            { tier: 3, title: 'Master Chef Diploma Certification', cost: 4500, xpGain: 40, minXp: 60, minAge: 18, stats: { happiness: 10, health: 6 }, grantsCert: true }
        ]
    },
    {
        key: 'design',
        category: 'general',
        name: 'Creative Design & Digital Media',
        shortName: 'Creative & Design',
        icon: 'fa-palette',
        color: 'purple',
        minAge: 12,
        certificateTitle: 'Certified Creative Director',
        practiceStats: { smarts: 1, happiness: 2 },
        unlocksCareers: ['graphic_design', 'marketing_track', 'journalism'],
        fastTrackCareers: [],
        boostsCareers: ['graphic_design', 'marketing_track', 'journalism'],
        impactSummary: 'Unlocks Design, Marketing & Media careers without a degree; boosts creative career performance.',
        courses: [
            { tier: 1, title: 'UI/UX & Graphic Design Workshop', cost: 350, xpGain: 25, minXp: 0, minAge: 12, stats: { smarts: 3, happiness: 3 } },
            { tier: 2, title: 'Brand Studio & Motion Bootcamp', cost: 2000, xpGain: 35, minXp: 25, minAge: 16, stats: { smarts: 5, happiness: 5 } },
            { tier: 3, title: 'Creative Director Portfolio Certification', cost: 5000, xpGain: 40, minXp: 60, minAge: 18, stats: { smarts: 7, happiness: 8 }, grantsCert: true }
        ]
    },
    {
        key: 'trades_tech',
        category: 'general',
        name: 'Skilled Trades & Mechanics',
        shortName: 'Trades & Mechanics',
        icon: 'fa-tools',
        color: 'cyan',
        minAge: 14,
        certificateTitle: 'Master Tradesman & Contractor License',
        practiceStats: { smarts: 2, health: 1 },
        unlocksCareers: [],
        fastTrackCareers: ['trades', 'logistics'],
        boostsCareers: ['trades', 'logistics'],
        impactSummary: 'Fast-tracks Skilled Trades & Logistics careers to Level 2 (+20% pay) and boosts promotion odds.',
        courses: [
            { tier: 1, title: 'Electrical, Plumbing & Carpentry Basics', cost: 300, xpGain: 25, minXp: 0, minAge: 14, stats: { smarts: 3, health: 2 } },
            { tier: 2, title: 'HVAC, Welding & Heavy Systems Bootcamp', cost: 1800, xpGain: 35, minXp: 25, minAge: 16, stats: { smarts: 5, health: 4 } },
            { tier: 3, title: 'Master Contractor License Exam', cost: 4500, xpGain: 40, minXp: 60, minAge: 18, stats: { smarts: 7, health: 5 }, grantsCert: true }
        ]
    },
    {
        key: 'conditioning',
        category: 'sports',
        name: 'Strength & Conditioning',
        shortName: 'Strength & Conditioning',
        icon: 'fa-dumbbell',
        color: 'orange',
        minAge: 12,
        certificateTitle: 'Certified Elite Athletic Trainer',
        practiceStats: { health: 3, looks: 1 },
        unlocksCareers: [],
        fastTrackCareers: [],
        boostsCareers: ['pro_athlete', 'military', 'fire_service', 'law_enforcement'],
        impactSummary: 'Maximizes physical conditioning, boosts Pro Sports Draft Combine odds, and speeds injury recovery.',
        courses: [
            { tier: 1, title: 'Speed, Agility & Plyometrics Clinic', cost: 250, xpGain: 25, minXp: 0, minAge: 12, stats: { health: 4, looks: 1 } },
            { tier: 2, title: 'Varsity Strength & Combine Conditioning', cost: 1200, xpGain: 35, minXp: 25, minAge: 15, stats: { health: 8, looks: 3 } },
            { tier: 3, title: 'Pro Athletic Performance & Biomechanics Cert', cost: 3500, xpGain: 40, minXp: 60, minAge: 18, stats: { health: 12, looks: 5 }, grantsCert: true }
        ]
    },
    {
        key: 'football',
        category: 'sports',
        name: 'Pro Football & Gridiron Skills',
        shortName: 'Pro Football',
        icon: 'fa-football-ball',
        color: 'emerald',
        minAge: 12,
        sportKey: 'football',
        certificateTitle: 'All-American Gridiron Prospect',
        practiceStats: { health: 2, happiness: 1 },
        unlocksCareers: ['pro_athlete'],
        fastTrackCareers: [],
        boostsCareers: ['pro_athlete'],
        impactSummary: 'Drills route running, tackling, and football IQ; directly increases Pro Football draft round & contract value.',
        courses: [
            { tier: 1, title: 'Youth Football Fundamentals Camp', cost: 300, xpGain: 25, minXp: 0, minAge: 12, stats: { health: 3, happiness: 2 } },
            { tier: 2, title: 'Varsity Scouting Showcase & Tournament', cost: 1500, xpGain: 35, minXp: 25, minAge: 15, stats: { health: 6, smarts: 3 } },
            { tier: 3, title: 'Elite Pro Gridiron Combine Certification', cost: 4000, xpGain: 40, minXp: 60, minAge: 18, stats: { health: 10, smarts: 5 }, grantsCert: true }
        ]
    },
    {
        key: 'basketball',
        category: 'sports',
        name: 'Basketball & Court Mastery',
        shortName: 'Pro Basketball',
        icon: 'fa-basketball-ball',
        color: 'amber',
        minAge: 12,
        sportKey: 'basketball',
        certificateTitle: 'All-American Court Prospect',
        practiceStats: { health: 2, happiness: 1 },
        unlocksCareers: ['pro_athlete'],
        fastTrackCareers: [],
        boostsCareers: ['pro_athlete'],
        impactSummary: 'Perfects shooting, handles, and court vision; directly increases Pro Basketball draft position & salary.',
        courses: [
            { tier: 1, title: 'Shooting Mechanics & Ball-Handling Clinic', cost: 300, xpGain: 25, minXp: 0, minAge: 12, stats: { health: 3, happiness: 2 } },
            { tier: 2, title: 'AAU Elite Summer Circuit', cost: 1500, xpGain: 35, minXp: 25, minAge: 15, stats: { health: 6, smarts: 3 } },
            { tier: 3, title: 'Pro Hardwood Combine Certification', cost: 4000, xpGain: 40, minXp: 60, minAge: 18, stats: { health: 10, smarts: 5 }, grantsCert: true }
        ]
    },
    {
        key: 'baseball',
        category: 'sports',
        name: 'Baseball & Diamond Skills',
        shortName: 'Pro Baseball',
        icon: 'fa-baseball-ball',
        color: 'blue',
        minAge: 12,
        sportKey: 'baseball',
        certificateTitle: 'Five-Tool Prospect Certification',
        practiceStats: { health: 2, happiness: 1 },
        unlocksCareers: ['pro_athlete'],
        fastTrackCareers: [],
        boostsCareers: ['pro_athlete'],
        impactSummary: 'Hones batting eye, pitching velocity, and fielding; increases Pro Baseball draft round & signing bonus.',
        courses: [
            { tier: 1, title: 'Batting Cage & Pitching Mechanics Clinic', cost: 300, xpGain: 25, minXp: 0, minAge: 12, stats: { health: 3, happiness: 2 } },
            { tier: 2, title: 'Summer Showcase League & Tournament', cost: 1500, xpGain: 35, minXp: 25, minAge: 15, stats: { health: 6, smarts: 3 } },
            { tier: 3, title: 'Pro Diamond Five-Tool Certification', cost: 4000, xpGain: 40, minXp: 60, minAge: 18, stats: { health: 10, smarts: 5 }, grantsCert: true }
        ]
    },
    {
        key: 'soccer',
        category: 'sports',
        name: 'Soccer & Pitch Tactics',
        shortName: 'Pro Soccer',
        icon: 'fa-futbol',
        color: 'teal',
        minAge: 12,
        sportKey: 'soccer',
        certificateTitle: 'Elite Youth Academy Graduate',
        practiceStats: { health: 2, happiness: 1 },
        unlocksCareers: ['pro_athlete'],
        fastTrackCareers: [],
        boostsCareers: ['pro_athlete'],
        impactSummary: 'Builds stamina, footwork, and tactical awareness; increases Pro Soccer contract value and trial success.',
        courses: [
            { tier: 1, title: 'Technical Footwork & Striker Clinic', cost: 300, xpGain: 25, minXp: 0, minAge: 12, stats: { health: 3, happiness: 2 } },
            { tier: 2, title: 'Premier Youth Academy Cup & Trial', cost: 1500, xpGain: 35, minXp: 25, minAge: 15, stats: { health: 6, smarts: 3 } },
            { tier: 3, title: 'FIFA Pro License & Trial Certification', cost: 4000, xpGain: 40, minXp: 60, minAge: 18, stats: { health: 10, smarts: 5 }, grantsCert: true }
        ]
    },
    {
        key: 'guitar',
        category: 'instruments',
        name: 'Guitar (Acoustic & Electric)',
        shortName: 'Guitar',
        icon: 'fa-guitar',
        color: 'amber',
        minAge: 6,
        lessonCost: 200,
        certificateTitle: 'Certified Guitar Virtuoso',
        practiceStats: { happiness: 2, smarts: 1 },
        unlocksCareers: ['artist'],
        fastTrackCareers: [],
        boostsCareers: ['artist'],
        impactSummary: 'Hones fingerpicking, chord progressions, and shredding; key skill for future Artist career.',
        courses: [
            { tier: 1, title: 'Grade 1 Guitar Recital & Chords', cost: 300, xpGain: 4, minXp: 25, minAge: 6, stats: { happiness: 2, smarts: 2 } },
            { tier: 2, title: 'Conservatory Intermediate Guitar Jury', cost: 1200, xpGain: 3, minXp: 60, minAge: 10, stats: { happiness: 4, smarts: 3 } },
            { tier: 3, title: 'Virtuoso Guitar Master Certification', cost: 3000, xpGain: 3, minXp: 90, minAge: 16, stats: { happiness: 6, smarts: 4 }, grantsCert: true }
        ]
    },
    {
        key: 'piano',
        category: 'instruments',
        name: 'Piano & Keyboard',
        shortName: 'Piano',
        icon: 'fa-music',
        color: 'indigo',
        minAge: 6,
        lessonCost: 200,
        certificateTitle: 'Concert Pianist Diploma',
        practiceStats: { smarts: 2, happiness: 1 },
        unlocksCareers: ['artist'],
        fastTrackCareers: [],
        boostsCareers: ['artist'],
        impactSummary: 'Master scales, sheet reading, and classical compositions; prized in music auditions.',
        courses: [
            { tier: 1, title: 'Grade 1 Piano Recital & Sight-Reading', cost: 300, xpGain: 4, minXp: 25, minAge: 6, stats: { smarts: 3, happiness: 2 } },
            { tier: 2, title: 'Conservatory Intermediate Piano Jury', cost: 1200, xpGain: 3, minXp: 60, minAge: 10, stats: { smarts: 5, happiness: 3 } },
            { tier: 3, title: 'Concert Pianist Virtuoso Diploma', cost: 3000, xpGain: 3, minXp: 90, minAge: 16, stats: { smarts: 7, happiness: 5 }, grantsCert: true }
        ]
    },
    {
        key: 'drums',
        category: 'instruments',
        name: 'Drums & Percussion',
        shortName: 'Drums',
        icon: 'fa-drum',
        color: 'red',
        minAge: 6,
        lessonCost: 200,
        certificateTitle: 'Master Percussionist Certificate',
        practiceStats: { health: 1, happiness: 2 },
        unlocksCareers: ['artist'],
        fastTrackCareers: [],
        boostsCareers: ['artist'],
        impactSummary: 'Develops rhythm, tempo control, and polyrhythms; powers bands and studio sessions.',
        courses: [
            { tier: 1, title: 'Grade 1 Rhythm & Rudiments Recital', cost: 300, xpGain: 4, minXp: 25, minAge: 6, stats: { health: 2, happiness: 2 } },
            { tier: 2, title: 'Conservatory Intermediate Drum Jury', cost: 1200, xpGain: 3, minXp: 60, minAge: 10, stats: { health: 3, happiness: 4 } },
            { tier: 3, title: 'Master Percussionist Virtuoso Cert', cost: 3000, xpGain: 3, minXp: 90, minAge: 16, stats: { health: 5, happiness: 6 }, grantsCert: true }
        ]
    },
    {
        key: 'violin',
        category: 'instruments',
        name: 'Violin & Strings',
        shortName: 'Violin',
        icon: 'fa-music',
        color: 'purple',
        minAge: 6,
        lessonCost: 200,
        certificateTitle: 'First-Chair Strings Virtuoso',
        practiceStats: { smarts: 2, looks: 1 },
        unlocksCareers: ['artist'],
        fastTrackCareers: [],
        boostsCareers: ['artist'],
        impactSummary: 'Perfection of intonation, bowing, and orchestral concertos; distinguished prestige.',
        courses: [
            { tier: 1, title: 'Grade 1 Violin Recital & Etudes', cost: 300, xpGain: 4, minXp: 25, minAge: 6, stats: { smarts: 3, looks: 1 } },
            { tier: 2, title: 'Conservatory Intermediate Strings Jury', cost: 1200, xpGain: 3, minXp: 60, minAge: 10, stats: { smarts: 5, looks: 2 } },
            { tier: 3, title: 'First-Chair Strings Virtuoso Diploma', cost: 3000, xpGain: 3, minXp: 90, minAge: 16, stats: { smarts: 7, looks: 4 }, grantsCert: true }
        ]
    },
    {
        key: 'vocals',
        category: 'instruments',
        name: 'Vocals & Singing',
        shortName: 'Vocals',
        icon: 'fa-microphone-alt',
        color: 'pink',
        minAge: 6,
        lessonCost: 200,
        certificateTitle: 'Master Vocalist & Recording Cert',
        practiceStats: { looks: 2, happiness: 1 },
        unlocksCareers: ['artist'],
        fastTrackCareers: [],
        boostsCareers: ['artist'],
        impactSummary: 'Vocal range, pitch control, and stage presence; essential for fronting musical acts.',
        courses: [
            { tier: 1, title: 'Grade 1 Vocal Recital & Breathing', cost: 300, xpGain: 4, minXp: 25, minAge: 6, stats: { looks: 2, happiness: 2 } },
            { tier: 2, title: 'Conservatory Intermediate Vocal Jury', cost: 1200, xpGain: 3, minXp: 60, minAge: 10, stats: { looks: 4, happiness: 3 } },
            { tier: 3, title: 'Master Vocalist Virtuoso Certification', cost: 3000, xpGain: 3, minXp: 90, minAge: 16, stats: { looks: 6, happiness: 5 }, grantsCert: true }
        ]
    },
    {
        key: 'saxophone',
        category: 'instruments',
        name: 'Saxophone & Brass',
        shortName: 'Saxophone',
        icon: 'fa-music',
        color: 'teal',
        minAge: 6,
        lessonCost: 200,
        certificateTitle: 'Master Jazz & Brass Soloist',
        practiceStats: { health: 1, looks: 1, happiness: 1 },
        unlocksCareers: ['artist'],
        fastTrackCareers: [],
        boostsCareers: ['artist'],
        impactSummary: 'Breath control, embouchure, and jazz improvisation; soul of jazz and big band ensembles.',
        courses: [
            { tier: 1, title: 'Grade 1 Brass Recital & Scales', cost: 300, xpGain: 4, minXp: 25, minAge: 6, stats: { health: 2, looks: 1 } },
            { tier: 2, title: 'Conservatory Intermediate Brass Jury', cost: 1200, xpGain: 3, minXp: 60, minAge: 10, stats: { health: 3, looks: 3 } },
            { tier: 3, title: 'Master Brass Soloist Virtuoso Cert', cost: 3000, xpGain: 3, minXp: 90, minAge: 16, stats: { health: 5, looks: 5 }, grantsCert: true }
        ]
    },
    {
        key: 'bass',
        category: 'instruments',
        name: 'Bass Guitar',
        shortName: 'Bass Guitar',
        icon: 'fa-guitar',
        color: 'cyan',
        minAge: 6,
        lessonCost: 200,
        certificateTitle: 'Master Bassist & Groove Cert',
        practiceStats: { smarts: 1, happiness: 2 },
        unlocksCareers: ['artist'],
        fastTrackCareers: [],
        boostsCareers: ['artist'],
        impactSummary: 'Slap bass, walking baselines, and pocket timing; the harmonic backbone of any band.',
        courses: [
            { tier: 1, title: 'Grade 1 Bass Recital & Groove', cost: 300, xpGain: 4, minXp: 25, minAge: 6, stats: { smarts: 2, happiness: 2 } },
            { tier: 2, title: 'Conservatory Intermediate Bass Jury', cost: 1200, xpGain: 3, minXp: 60, minAge: 10, stats: { smarts: 3, happiness: 4 } },
            { tier: 3, title: 'Master Bassist Virtuoso Certification', cost: 3000, xpGain: 3, minXp: 90, minAge: 16, stats: { smarts: 5, happiness: 6 }, grantsCert: true }
        ]
    }
];

