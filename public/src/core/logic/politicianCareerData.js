/**
 * Politician & Head of State Expansion Pack Data
 *
 * Defines 6 progression tiers (School Board -> City Council -> Mayor ->
 * Senator / MP -> Governor / Premier -> Head of State) with titles localized
 * across all 21 COUNTRIES_DATA nations, political parties, legislation bills,
 * 3-choice live debate prompts, and diplomatic summits.
 */

export const POLITICAL_OFFICES = [
    {
        key: 'school_board',
        tier: 1,
        isLocal: true,
        isNational: false,
        defaultTitle: 'School Board Director',
        minAge: 21,
        termLength: 2,
        maxConsecutiveTerms: null,
        filingFee: 5000,
        salary: 25000,
        pension: 0,
        recommendedWarChest: 15000,
        requiredPriorTier: 0,
        icon: 'fa-school',
        summary: 'Local governance overseeing district schools, budgets, and curriculum.'
    },
    {
        key: 'city_council',
        tier: 2,
        isLocal: true,
        isNational: false,
        defaultTitle: 'City Council Member',
        minAge: 22,
        termLength: 2,
        maxConsecutiveTerms: null,
        filingFee: 15000,
        salary: 55000,
        pension: 0,
        recommendedWarChest: 45000,
        requiredPriorTier: 0,
        icon: 'fa-city',
        summary: 'Municipal legislator voting on zoning laws, transit, and local taxes.'
    },
    {
        key: 'mayor',
        tier: 3,
        isLocal: true,
        isNational: false,
        defaultTitle: 'Mayor',
        minAge: 25,
        termLength: 4,
        maxConsecutiveTerms: null,
        filingFee: 60000,
        salary: 140000,
        pension: 0,
        recommendedWarChest: 180000,
        requiredPriorTier: 0,
        icon: 'fa-building',
        summary: 'Chief municipal executive directing city services, policing, and urban growth.'
    },
    {
        key: 'legislator',
        tier: 4,
        isLocal: false,
        isNational: true,
        defaultTitle: 'Senator',
        minAge: 28,
        termLength: 4,
        maxConsecutiveTerms: null,
        filingFee: 350000,
        salary: 190000,
        pension: 0,
        recommendedWarChest: 750000,
        requiredPriorTier: 1,
        icon: 'fa-university',
        summary: 'National lawmaker debating national budgets, healthcare, and economic statutes.'
    },
    {
        key: 'regional_exec',
        tier: 5,
        isLocal: false,
        isNational: true,
        defaultTitle: 'Governor',
        minAge: 30,
        termLength: 4,
        maxConsecutiveTerms: null,
        filingFee: 750000,
        salary: 235000,
        pension: 0,
        recommendedWarChest: 1500000,
        requiredPriorTier: 2,
        icon: 'fa-flag',
        summary: 'Regional executive managing state-level economies, trade missions, and clinics.'
    },
    {
        key: 'head_of_state',
        tier: 6,
        isLocal: false,
        isNational: true,
        defaultTitle: 'President',
        minAge: 35,
        termLength: 4,
        maxConsecutiveTerms: 2,
        filingFee: 5000000,
        salary: 450000,
        pension: 200000,
        recommendedWarChest: 8000000,
        requiredPriorTier: 4,
        icon: 'fa-landmark',
        summary: 'Supreme elected national leader directing national policy and global summits.'
    }
];

export const COUNTRY_POLITICAL_TITLES = {
    'United States': {
        school_board: 'School Board Director',
        city_council: 'City Council Member',
        mayor: 'Mayor',
        legislator: 'Senator',
        regional_exec: 'Governor',
        head_of_state: 'President'
    },
    'United Kingdom': {
        school_board: 'School Governor',
        city_council: 'Local Councillor',
        mayor: 'Mayor',
        legislator: 'Member of Parliament (MP)',
        regional_exec: 'First Minister',
        head_of_state: 'Prime Minister'
    },
    'Japan': {
        school_board: 'Board of Education Member',
        city_council: 'City Assembly Member',
        mayor: 'Mayor',
        legislator: 'Diet Member',
        regional_exec: 'Prefectural Governor',
        head_of_state: 'Prime Minister'
    },
    'Germany': {
        school_board: 'School Committee Member',
        city_council: 'City Councillor',
        mayor: 'Oberbürgermeister',
        legislator: 'Bundestag MP',
        regional_exec: 'Minister-President',
        head_of_state: 'Chancellor'
    },
    'France': {
        school_board: 'School Board Representative',
        city_council: 'Municipal Councillor',
        mayor: 'Maire',
        legislator: 'National Assembly Deputy',
        regional_exec: 'Regional President',
        head_of_state: 'President'
    },
    'Spain': {
        school_board: 'School Council Member',
        city_council: 'Town Councillor',
        mayor: 'Alcalde (Mayor)',
        legislator: 'Congress Deputy',
        regional_exec: 'Regional President',
        head_of_state: 'Prime Minister'
    },
    'Italy': {
        school_board: 'School Council Member',
        city_council: 'City Councillor',
        mayor: 'Sindaco (Mayor)',
        legislator: 'Chamber Deputy',
        regional_exec: 'Regional President',
        head_of_state: 'Prime Minister'
    },
    'Canada': {
        school_board: 'School Board Trustee',
        city_council: 'City Councillor',
        mayor: 'Mayor',
        legislator: 'Member of Parliament (MP)',
        regional_exec: 'Premier',
        head_of_state: 'Prime Minister'
    },
    'Mexico': {
        school_board: 'School Board Director',
        city_council: 'Regidor (Council Member)',
        mayor: 'Presidente Municipal',
        legislator: 'Federal Senator',
        regional_exec: 'Governor',
        head_of_state: 'President'
    },
    'China': {
        school_board: 'Education Committee Member',
        city_council: 'Municipal Committee Member',
        mayor: 'Mayor',
        legislator: "People's Congress Deputy",
        regional_exec: 'Provincial Governor',
        head_of_state: 'President'
    },
    'South Korea': {
        school_board: 'Education Committee Member',
        city_council: 'City Council Member',
        mayor: 'Mayor',
        legislator: 'National Assembly Member',
        regional_exec: 'Provincial Governor',
        head_of_state: 'President'
    },
    'Australia': {
        school_board: 'School Council Member',
        city_council: 'Local Councillor',
        mayor: 'Mayor',
        legislator: 'Member of Parliament (MP)',
        regional_exec: 'Premier',
        head_of_state: 'Prime Minister'
    },
    'India': {
        school_board: 'School Management Member',
        city_council: 'Municipal Corporator',
        mayor: 'Mayor',
        legislator: 'Member of Parliament (MP)',
        regional_exec: 'Chief Minister',
        head_of_state: 'Prime Minister'
    },
    'Brazil': {
        school_board: 'School Council Director',
        city_council: 'Vereador (Council Member)',
        mayor: 'Prefeito (Mayor)',
        legislator: 'Federal Senator',
        regional_exec: 'Governor',
        head_of_state: 'President'
    },
    'South Africa': {
        school_board: 'School Governing Member',
        city_council: 'Ward Councillor',
        mayor: 'Executive Mayor',
        legislator: 'Member of Parliament (MP)',
        regional_exec: 'Premier',
        head_of_state: 'President'
    },
    'United Arab Emirates': {
        school_board: 'Education Council Member',
        city_council: 'Municipal Council Member',
        mayor: 'Civic Governor',
        legislator: 'Federal Council Member',
        regional_exec: "Emirate Ruler's Deputy",
        head_of_state: 'Prime Minister'
    },
    'Singapore': {
        school_board: 'School Advisory Member',
        city_council: 'Town Councillor',
        mayor: 'District Mayor',
        legislator: 'Member of Parliament (MP)',
        regional_exec: 'Senior Minister',
        head_of_state: 'Prime Minister'
    },
    'Sweden': {
        school_board: 'School Board Member',
        city_council: 'Municipal Councillor',
        mayor: 'Municipal Commissioner',
        legislator: 'Riksdag MP',
        regional_exec: 'County Governor',
        head_of_state: 'Prime Minister'
    },
    'Brunei': {
        school_board: 'Education Board Member',
        city_council: 'District Council Member',
        mayor: 'District Officer',
        legislator: 'Legislative Council Member',
        regional_exec: 'Senior Minister',
        head_of_state: 'Prime Minister'
    },
    'Egypt': {
        school_board: 'Education Board Member',
        city_council: 'Local Council Member',
        mayor: 'City Executive Chief',
        legislator: 'Parliament Member',
        regional_exec: 'Provincial Governor',
        head_of_state: 'President'
    },
    'Argentina': {
        school_board: 'School Board Advisor',
        city_council: 'Concejal (Council Member)',
        mayor: 'Intendente (Mayor)',
        legislator: 'National Senator',
        regional_exec: 'Governor',
        head_of_state: 'President'
    }
};

export function getCountryPoliticalTitles(country = 'United States') {
    if (country && typeof country === 'string' && COUNTRY_POLITICAL_TITLES[country]) {
        return COUNTRY_POLITICAL_TITLES[country];
    }
    return COUNTRY_POLITICAL_TITLES['United States'];
}

export function getPoliticalOfficeByKey(officeKey) {
    return POLITICAL_OFFICES.find(o => o.key === officeKey) || null;
}

export function getLocalizedOfficeTitle(officeKey, country = 'United States') {
    const titles = getCountryPoliticalTitles(country);
    if (titles && titles[officeKey]) return titles[officeKey];
    const office = getPoliticalOfficeByKey(officeKey);
    return office?.defaultTitle || 'Public Official';
}

export const OFFICE_JURISDICTIONS = {
    school_board: {
        tier: 1,
        scopeTag: 'School District',
        getLocationLabel: (city) => `${city} School District`,
        getEnactedPhrase: (city) => `District policies updated across ${city}'s schools.`,
        blockedBody: 'the school board',
        impeachBody: 'the school district board',
        getElectionPlace: (city) => `in ${city}`,
        townHallLabel: 'School District Town Hall',
        pressLabel: 'District Press Briefing',
        galaLabel: 'Community School Benefit',
        legislationHeader: 'District Measures & Policies',
        summitHeader: 'Regional Summits'
    },
    city_council: {
        tier: 2,
        scopeTag: 'Municipal',
        getLocationLabel: (city, country) => `${city}, ${country}`,
        getEnactedPhrase: (city) => `Municipal ordinances updated across ${city}.`,
        blockedBody: 'the city council',
        impeachBody: 'the city council',
        getElectionPlace: (city) => `in ${city}`,
        townHallLabel: 'City Hall Town Hall',
        pressLabel: 'Local Press Conference',
        galaLabel: 'Municipal Fundraiser',
        legislationHeader: 'Sponsor Municipal Ordinances',
        summitHeader: 'Regional Summits'
    },
    mayor: {
        tier: 3,
        scopeTag: 'Citywide',
        getLocationLabel: (city, country) => `${city}, ${country}`,
        getEnactedPhrase: (city) => `Citywide policies updated across ${city}.`,
        blockedBody: 'the city council',
        impeachBody: 'the city council',
        getElectionPlace: (city) => `of ${city}`,
        townHallLabel: 'Citywide Town Hall',
        pressLabel: 'City Hall Press Conference',
        galaLabel: 'Civic Charity Gala',
        legislationHeader: 'Sponsor City Legislation',
        summitHeader: 'Regional Summits'
    },
    legislator: {
        tier: 4,
        scopeTag: 'National',
        getLocationLabel: (_city, country) => country,
        getEnactedPhrase: (_city, country) => `National statutes updated across ${country}.`,
        blockedBody: 'national chamber voting',
        impeachBody: 'the legislature',
        getElectionPlace: (_city, country) => `in ${country}`,
        townHallLabel: 'Constituent Town Hall',
        pressLabel: 'Televised Press Conference',
        galaLabel: 'Civic Charity Gala',
        legislationHeader: 'Sponsor National Legislation',
        summitHeader: 'Diplomatic Summits'
    },
    regional_exec: {
        tier: 5,
        scopeTag: 'Regional',
        getLocationLabel: (_city, country) => `Regional · ${country}`,
        getEnactedPhrase: (_city, country) => `Regional laws updated across your region of ${country}.`,
        blockedBody: 'the regional assembly',
        impeachBody: 'the regional legislature',
        getElectionPlace: (_city, country) => `for your region in ${country}`,
        townHallLabel: 'Regional Town Hall',
        pressLabel: 'Regional Press Conference',
        galaLabel: 'Regional Charity Gala',
        legislationHeader: 'Sponsor Regional Legislation',
        summitHeader: 'Trade Missions & Summits'
    },
    head_of_state: {
        tier: 6,
        scopeTag: 'National',
        getLocationLabel: (_city, country) => country,
        getEnactedPhrase: (_city, country) => `Active national laws updated across ${country}.`,
        blockedBody: 'national chamber voting',
        impeachBody: 'the national legislature',
        getElectionPlace: (_city, country) => `of ${country}`,
        townHallLabel: 'National Town Hall',
        pressLabel: 'National Televised Press Conference',
        galaLabel: 'State Charity Gala',
        legislationHeader: 'Sponsor National Legislation',
        summitHeader: 'Diplomatic Summits'
    }
};

export function getOfficeJurisdictionMeta(officeKey, user = {}) {
    const city = (user && typeof user.city === 'string' && user.city.trim()) ? user.city.trim() : 'your city';
    const country = (user && typeof user.country === 'string' && user.country.trim()) ? user.country.trim() : 'your nation';
    const spec = OFFICE_JURISDICTIONS[officeKey] || OFFICE_JURISDICTIONS.city_council;
    return {
        tier: spec.tier,
        scopeTag: spec.scopeTag,
        locationLabel: spec.getLocationLabel(city, country),
        enactedPhrase: spec.getEnactedPhrase(city, country),
        blockedBody: spec.blockedBody,
        impeachBody: spec.impeachBody,
        electionPlace: spec.getElectionPlace(city, country),
        townHallLabel: spec.townHallLabel,
        pressLabel: spec.pressLabel,
        galaLabel: spec.galaLabel,
        legislationHeader: spec.legislationHeader,
        summitHeader: spec.summitHeader
    };
}

export const POLITICAL_PARTIES = [
    { key: 'Independent', name: 'Independent', badge: 'bg-slate-700 text-slate-200 border-slate-500/40' },
    { key: 'Progressive Alliance', name: 'Progressive Alliance', badge: 'bg-sky-900/50 text-sky-300 border-sky-500/40' },
    { key: 'Liberty Conservative', name: 'Liberty Conservative', badge: 'bg-rose-900/50 text-rose-300 border-rose-500/40' },
    { key: 'Centrist Coalition', name: 'Centrist Coalition', badge: 'bg-amber-900/50 text-amber-300 border-amber-500/40' },
    { key: 'Green Future', name: 'Green Future', badge: 'bg-emerald-900/50 text-emerald-300 border-emerald-500/40' }
];

export const POLITICAL_BILLS = [
    {
        id: 'youth_clinic_grant',
        title: 'Local Youth & Family Clinic Grant',
        minTier: 1,
        maxTier: 3,
        description: 'Expands preventive community checkup subsidies by 15% and lifts public approval.',
        effects: { taxModifier: 0.01, healthSubsidy: 0.15, businessBoom: 0 },
        approvalDelta: 6,
        scandalDelta: 0
    },
    {
        id: 'school_stem_modernization',
        title: 'District STEM & Classroom Upgrade',
        minTier: 1,
        maxTier: 3,
        description: 'Modernizes school labs and STEM workshops across local campuses (+3% local workforce demand).',
        effects: { taxModifier: 0, healthSubsidy: 0, businessBoom: 0.03 },
        approvalDelta: 5,
        scandalDelta: 0
    },
    {
        id: 'small_biz_permitting_reform',
        title: 'Main Street Permitting Fast-Track',
        minTier: 2,
        maxTier: 3,
        description: 'Cuts red tape for local enterprises (+6% consumer business demand).',
        effects: { taxModifier: 0, healthSubsidy: 0, businessBoom: 0.06 },
        approvalDelta: 4,
        scandalDelta: 0
    },
    {
        id: 'neighborhood_transit_ordinance',
        title: 'Neighborhood Transit & Revitalization Ordinance',
        minTier: 2,
        maxTier: 3,
        description: 'Funds safer crosswalks, local transit stops, and main street storefronts (+4% business demand, +1% tax).',
        effects: { taxModifier: 0.01, healthSubsidy: 0, businessBoom: 0.04 },
        approvalDelta: 6,
        scandalDelta: 0
    },
    {
        id: 'municipal_tax_relief',
        title: 'Middle-Class Municipal Tax Cut',
        minTier: 3,
        maxTier: 3,
        description: 'Reduces effective local tax burden (-3%) and boosts popularity with city families.',
        effects: { taxModifier: -0.03, healthSubsidy: 0, businessBoom: 0.02 },
        approvalDelta: 8,
        scandalDelta: 0
    },
    {
        id: 'civic_transparency_act',
        title: 'Civic Ethics & Transparency Act',
        minTier: 1,
        description: 'Audits public procurement contracts to cool scandal heat (-12) and bolster trust.',
        effects: { taxModifier: 0, healthSubsidy: 0, businessBoom: 0 },
        approvalDelta: 5,
        scandalDelta: -12
    },
    {
        id: 'universal_clinic_subsidy',
        title: 'Universal Primary Care Subsidy',
        minTier: 4,
        description: 'Subsidizes medical visits by +30% across your jurisdiction while modestly raising top tax revenue (+2%).',
        effects: { taxModifier: 0.02, healthSubsidy: 0.30, businessBoom: 0 },
        approvalDelta: 9,
        scandalDelta: 0
    },
    {
        id: 'corporate_growth_charter',
        title: 'Enterprise & Innovation Stimulus Act',
        minTier: 4,
        description: 'Trims taxes (-2%) and fuels strong business demand (+8%).',
        effects: { taxModifier: -0.02, healthSubsidy: 0, businessBoom: 0.08 },
        approvalDelta: 5,
        scandalDelta: 2
    },
    {
        id: 'regional_hospital_network',
        title: 'Public Hospital Modernization Bill',
        minTier: 5,
        description: 'Expands healthcare clinic subsidy by +20% and drives strong public confidence.',
        effects: { taxModifier: 0.01, healthSubsidy: 0.20, businessBoom: 0.02 },
        approvalDelta: 7,
        scandalDelta: 0
    },
    {
        id: 'national_tax_reform',
        title: 'Broad Tax Simplification Act',
        minTier: 5,
        description: 'Lowers tax burden by -3% and stimulates +5% market demand across businesses.',
        effects: { taxModifier: -0.03, healthSubsidy: 0, businessBoom: 0.05 },
        approvalDelta: 6,
        scandalDelta: 0
    },
    {
        id: 'national_prosperity_act',
        title: 'National Prosperity & Healthcare Charter',
        minTier: 6,
        description: 'Signature national bill adding +10% business demand and +25% clinic subsidies.',
        effects: { taxModifier: -0.02, healthSubsidy: 0.25, businessBoom: 0.10 },
        approvalDelta: 11,
        scandalDelta: 0
    },
    {
        id: 'national_clean_energy_pact',
        title: 'National Clean Energy & Grid Act',
        minTier: 6,
        maxTier: 6,
        description: 'Expands clean grid capacity and preventive health grants (+6% business demand, +10% clinic subsidies).',
        effects: { taxModifier: 0, healthSubsidy: 0.10, businessBoom: 0.06 },
        approvalDelta: 8,
        scandalDelta: 0
    },
    {
        id: 'emergency_austerity_levy',
        title: 'Sovereign Debt Stabilization Levy',
        minTier: 6,
        description: 'Raises revenue (+4% tax factor) to stabilize deficits at the cost of business demand (-4%) and approval (-6).',
        effects: { taxModifier: 0.04, healthSubsidy: 0, businessBoom: -0.04 },
        approvalDelta: -6,
        scandalDelta: 0
    }
];

export const DEBATE_QUESTIONS = [
    {
        id: 'tax_vs_services',
        prompt: 'Rivals claim households feel squeezed by rising costs. What is your signature fiscal plan?',
        choices: [
            { label: 'Targeted middle-class tax relief paired with waste audits', supportDelta: 6, approvalDelta: 4, smartsReq: 55, feedback: 'Voters applauded your disciplined, balanced tax message.' },
            { label: 'Expand clinic and transit subsidies funded by top earners', supportDelta: 5, approvalDelta: 3, smartsReq: 45, feedback: 'Working families rallied behind your healthcare focus.' },
            { label: 'Promise everything for free without explaining the budget', supportDelta: -3, approvalDelta: -4, smartsReq: 0, feedback: 'Moderators pressed hard on your missing budget math.' }
        ]
    },
    {
        id: 'housing_crisis',
        prompt: 'Rents and mortgages have jumped across neighborhoods. How do you unlock housing supply?',
        choices: [
            { label: 'Fast-track zoning permits near transit corridors', supportDelta: 6, approvalDelta: 3, smartsReq: 50, feedback: 'Economists and commuters praised your practical reform.' },
            { label: 'Subsidize first-time homebuyers with strict rent caps', supportDelta: 4, approvalDelta: 2, smartsReq: 40, feedback: 'Tenants cheered, though landlords warned of slower supply.' },
            { label: 'Dodge the question and blame neighboring towns', supportDelta: -4, approvalDelta: -3, smartsReq: 0, feedback: 'The audience groaned at the deflection.' }
        ]
    },
    {
        id: 'healthcare_access',
        prompt: 'Local clinics report long waitlists and high out-of-pocket bills. Your prescription?',
        choices: [
            { label: 'Cap routine visit copays and fund rural clinic hiring', supportDelta: 6, approvalDelta: 5, smartsReq: 45, feedback: 'A concrete, empathetic policy answer won the room.' },
            { label: 'Cut private insurance paperwork to speed approvals', supportDelta: 4, approvalDelta: 2, smartsReq: 50, feedback: 'Small business owners nodded along with your plan.' },
            { label: 'Insist clinic prices are totally fine as they are', supportDelta: -5, approvalDelta: -5, smartsReq: 0, feedback: 'Voters viewed the dismissal as out of touch.' }
        ]
    },
    {
        id: 'pac_money_attack',
        minTier: 2,
        prompt: 'Your opponent accuses you of catering to wealthy donors instead of everyday citizens. How do you respond?',
        choices: [
            { label: 'Cite real small-donor support and release full disclosures', supportDelta: 5, approvalDelta: 4, smartsReq: 50, feedback: 'Calling for full transparency neutralized the attack.' },
            { label: 'Pivot to your opponent’s stalled legislative record', supportDelta: 4, approvalDelta: 1, smartsReq: 45, feedback: 'A sharp counter-punch put your rival on the defensive.' },
            { label: 'Lose your temper and insult the moderator', supportDelta: -6, approvalDelta: -5, smartsReq: 0, feedback: 'Headline writers immediately seized on the outburst.' }
        ]
    },
    {
        id: 'small_business',
        prompt: 'Main Street shops are struggling with licensing delays and thin margins. What changes on Day One?',
        choices: [
            { label: 'Create a 48-hour digital permit portal for new founders', supportDelta: 6, approvalDelta: 4, smartsReq: 50, feedback: 'Entrepreneurs loved your concrete regulatory fix.' },
            { label: 'Offer payroll tax rebates for companies hiring apprentices', supportDelta: 5, approvalDelta: 3, smartsReq: 45, feedback: 'Labor and commerce leaders both found common ground.' },
            { label: 'Tell struggling owners to simply raise prices', supportDelta: -5, approvalDelta: -4, smartsReq: 0, feedback: 'Your tone-deaf remark echoed across nightly news.' }
        ]
    },
    {
        id: 'education_investment',
        prompt: 'Parents demand better classrooms while taxpayers worry about wasted administration. Your priority?',
        choices: [
            { label: 'Raise teacher pay while auditing non-classroom bureaucracy', supportDelta: 6, approvalDelta: 5, smartsReq: 50, feedback: 'Parents and fiscal watchdogs both endorsed your plan.' },
            { label: 'Expand vocational trades and coding labs in high schools', supportDelta: 5, approvalDelta: 4, smartsReq: 45, feedback: 'Career-focused reforms earned wide applause.' },
            { label: 'Cut library funding to build a VIP box at the stadium', supportDelta: -7, approvalDelta: -6, smartsReq: 0, feedback: 'Voters gasped in disbelief at the proposal.' }
        ]
    },
    {
        id: 'clean_energy',
        prompt: 'Grid blackouts hit during peak heat waves. How will you modernize infrastructure?',
        choices: [
            { label: 'Pair grid battery storage with modernized transmission lines', supportDelta: 6, approvalDelta: 4, smartsReq: 55, feedback: 'Your detailed engineering grasp stood out on stage.' },
            { label: 'Speed up emergency backup generators while phasing clean power', supportDelta: 4, approvalDelta: 3, smartsReq: 40, feedback: 'A pragmatic all-of-the-above answer steadied voters.' },
            { label: 'Suggest citizens buy flashlights and deal with it', supportDelta: -6, approvalDelta: -5, smartsReq: 0, feedback: 'The flippant quip sank your post-debate focus groups.' }
        ]
    },
    {
        id: 'crime_safety',
        prompt: 'Voters rank neighborhood safety as a top concern. What strategy balances trust and security?',
        choices: [
            { label: 'Community policing plus youth job mentorship programs', supportDelta: 6, approvalDelta: 4, smartsReq: 45, feedback: 'Combining prevention with accountability resonated broadly.' },
            { label: 'Increase rapid-response patrols in high-crime corridors', supportDelta: 4, approvalDelta: 3, smartsReq: 40, feedback: 'Shopkeepers appreciated the clear commitment.' },
            { label: 'Declare that crime statistics are completely fabricated', supportDelta: -5, approvalDelta: -4, smartsReq: 0, feedback: 'Fact-checkers immediately debunked the claim.' }
        ]
    },
    {
        id: 'ethics_pledge',
        prompt: 'Public trust in officials has eroded after recent scandals. What ethics reform will you sign?',
        choices: [
            { label: 'Mandatory blind trusts and open calendar disclosures', supportDelta: 6, approvalDelta: 5, smartsReq: 50, feedback: 'Good-government groups rated your pledge best on stage.' },
            { label: 'Strict cooling-off periods before officials can lobby', supportDelta: 5, approvalDelta: 4, smartsReq: 45, feedback: 'Clear, enforceable guardrails earned respect.' },
            { label: 'Laugh off ethics rules as unnecessary red tape', supportDelta: -7, approvalDelta: -6, smartsReq: 0, feedback: 'Voters took that as a giant red flag.' }
        ]
    },
    {
        id: 'trade_policy',
        minTier: 4,
        prompt: 'Domestic manufacturers face steep foreign tariffs and supply chain shocks. How do you respond?',
        choices: [
            { label: 'Negotiate reciprocal trade pacts and domestic R&D credits', supportDelta: 6, approvalDelta: 4, smartsReq: 60, feedback: 'Executive presence and policy depth won undecided voters.' },
            { label: 'Protect strategic local industries with targeted incentives', supportDelta: 4, approvalDelta: 3, smartsReq: 45, feedback: 'Factory towns responded strongly to your message.' },
            { label: 'Start an unprompted trade feud over social media', supportDelta: -5, approvalDelta: -4, smartsReq: 0, feedback: 'Markets wobbled and rivals mocked the brinkmanship.' }
        ]
    },
    {
        id: 'transit_traffic',
        prompt: 'Gridlocked highways cost commuters hours every week. Where does transit money go?',
        choices: [
            { label: 'Synchronize smart traffic lights and expand rapid bus/rail lanes', supportDelta: 6, approvalDelta: 4, smartsReq: 50, feedback: 'Smart, fast commuter upgrades earned enthusiastic applause.' },
            { label: 'Widen bottlenecks near freight hubs to help logistics', supportDelta: 4, approvalDelta: 2, smartsReq: 40, feedback: 'Suburban drivers nodded along.' },
            { label: 'Sell off public transit buses to balance one quarter', supportDelta: -5, approvalDelta: -5, smartsReq: 0, feedback: 'Commuters feared worse gridlock under your plan.' }
        ]
    },
    {
        id: 'civic_unity',
        prompt: 'Closing statement: Why should undecided voters trust you to lead across party lines?',
        choices: [
            { label: 'I judge results by household well-being, not partisan slogans', supportDelta: 6, approvalDelta: 5, smartsReq: 45, feedback: 'Your warm, unifying closing note capped a strong night.' },
            { label: 'Give me one term to earn your trust through measurable action', supportDelta: 5, approvalDelta: 4, smartsReq: 40, feedback: 'Humility and accountability struck the right chord.' },
            { label: 'Anyone voting against me clearly hates progress', supportDelta: -6, approvalDelta: -5, smartsReq: 0, feedback: 'Divisive rhetoric alienated swing voters.' }
        ]
    },
    {
        id: 'inflation_groceries',
        prompt: 'Food and utility bills jumped this year. How can government ease household inflation?',
        choices: [
            { label: 'Boost domestic supply competition and crack down on price gouging', supportDelta: 6, approvalDelta: 4, smartsReq: 50, feedback: 'A sharp, consumer-first plan landed well.' },
            { label: 'Trim fuel and utility fees for lower-income families', supportDelta: 5, approvalDelta: 3, smartsReq: 40, feedback: 'Seniors and young families applauded.' },
            { label: 'Print more rebate checks with zero budget offsets', supportDelta: -4, approvalDelta: -3, smartsReq: 0, feedback: 'Economists warned it would only stoke prices higher.' }
        ]
    },
    {
        id: 'digital_privacy',
        minTier: 4,
        prompt: 'Tech firms face scrutiny over personal data leaks. What regulation will you champion?',
        choices: [
            { label: 'Require explicit opt-in consent and steep breach penalties', supportDelta: 6, approvalDelta: 4, smartsReq: 55, feedback: 'Voters praised standing up for digital rights.' },
            { label: 'Create a voluntary cybersecurity seal with tax credits', supportDelta: 4, approvalDelta: 2, smartsReq: 40, feedback: 'A mild, business-friendly stance drew modest support.' },
            { label: 'Claim nobody cares about online privacy anymore', supportDelta: -5, approvalDelta: -4, smartsReq: 0, feedback: 'Younger voters blasted the dismissive stance.' }
        ]
    },
    {
        id: 'crisis_leadership',
        minTier: 5,
        prompt: 'If a major storm or economic downturn strikes next winter, how will your administration lead?',
        choices: [
            { label: 'Pre-fund emergency reserves and coordinate with local mayors daily', supportDelta: 6, approvalDelta: 5, smartsReq: 50, feedback: 'Calm preparedness looked genuinely executive-ready.' },
            { label: 'Form an emergency business-labor recovery task force', supportDelta: 4, approvalDelta: 3, smartsReq: 45, feedback: 'Stakeholders welcomed collaborative planning.' },
            { label: 'Wait to see how poll numbers look before acting', supportDelta: -6, approvalDelta: -6, smartsReq: 0, feedback: 'Your answer confirmed voters’ worst fears about hesitation.' }
        ]
    },
    {
        id: 'school_bus_safety',
        minTier: 1,
        maxTier: 3,
        prompt: 'Parents report aging school buses and overcrowded morning routes. How do you fix student transit?',
        choices: [
            { label: 'Phase in clean buses with route tracking and hire trained drivers', supportDelta: 6, approvalDelta: 5, smartsReq: 45, feedback: 'Parents applauded the practical student safety upgrade.' },
            { label: 'Partner with local garages to speed up maintenance turnarounds', supportDelta: 4, approvalDelta: 3, smartsReq: 40, feedback: 'Fiscally cautious residents backed the partnership.' },
            { label: 'Tell families to carpool and cancel outer bus routes', supportDelta: -6, approvalDelta: -5, smartsReq: 0, feedback: 'Working parents immediately pushed back at the plan.' }
        ]
    },
    {
        id: 'neighborhood_parks_roads',
        minTier: 1,
        maxTier: 3,
        prompt: 'Sidewalks are cracked and neighborhood parks need upkeep. Where should local maintenance dollars go first?',
        choices: [
            { label: 'Publish a transparent pothole & park repair schedule by neighborhood', supportDelta: 6, approvalDelta: 4, smartsReq: 45, feedback: 'Voters loved clear accountability for everyday services.' },
            { label: 'Prioritize busy school zones and senior crosswalks first', supportDelta: 5, approvalDelta: 4, smartsReq: 40, feedback: 'Families and retirees welcomed the safety-first focus.' },
            { label: 'Spend the park fund on a ceremonial granite monument at City Hall', supportDelta: -6, approvalDelta: -5, smartsReq: 0, feedback: 'Neighborhood associations mocked the vanity project.' }
        ]
    },
    {
        id: 'downtown_zoning_shops',
        minTier: 2,
        maxTier: 3,
        prompt: 'Empty storefronts sit beside stalled apartment permits downtown. How do you revive the city core?',
        choices: [
            { label: 'Allow mixed-use ground-floor retail with fast storefront grants', supportDelta: 6, approvalDelta: 4, smartsReq: 50, feedback: 'Local merchants and young renters rallied behind your vision.' },
            { label: 'Host weekend street markets while cutting sidewalk cafe fees', supportDelta: 5, approvalDelta: 3, smartsReq: 40, feedback: 'Low-cost placemaking drew warm neighborhood support.' },
            { label: 'Freeze all new permits indefinitely until traffic vanishes', supportDelta: -5, approvalDelta: -4, smartsReq: 0, feedback: 'Builders and shopkeepers warned it would stall the city.' }
        ]
    },
    {
        id: 'library_youth_budget',
        minTier: 1,
        maxTier: 3,
        prompt: 'After-school tutoring and public library hours are facing tight budget pressure. What is your call?',
        choices: [
            { label: 'Protect library hours and expand free after-school STEM tutoring', supportDelta: 6, approvalDelta: 5, smartsReq: 45, feedback: 'Educators and parents cheered your investment in youth.' },
            { label: 'Recruit local college mentors and business sponsors to share costs', supportDelta: 5, approvalDelta: 3, smartsReq: 45, feedback: 'Smart community pooling won pragmatic praise.' },
            { label: 'Close neighborhood branches every Friday to save paper costs', supportDelta: -6, approvalDelta: -5, smartsReq: 0, feedback: 'Residents bristled at cutting vital community spaces.' }
        ]
    }
];

export const DIPLOMATIC_SUMMITS = [
    {
        id: 'g20_economic_forum',
        title: 'Global Trade & Commerce Summit',
        minTier: 5,
        summary: 'Negotiates export corridors that boost domestic business demand (+3%).',
        approvalDelta: 6,
        smartsDelta: 2,
        happinessDelta: 3,
        businessBoost: 0.03
    },
    {
        id: 'climate_infrastructure_accord',
        title: 'Clean Energy & Resilience Accord',
        minTier: 5,
        summary: 'Co-funds regional grid modernization and builds statesman credibility.',
        approvalDelta: 5,
        smartsDelta: 2,
        happinessDelta: 4,
        businessBoost: 0.01
    },
    {
        id: 'global_health_coalition',
        title: 'International Medical Research Pact',
        minTier: 5,
        summary: 'Secures shared vaccine and clinic supply agreements (-5% clinic costs).',
        approvalDelta: 6,
        smartsDelta: 2,
        happinessDelta: 3,
        healthBoost: 0.05
    },
    {
        id: 'bilateral_security_treaty',
        title: 'Sovereign Defense & Peace Treaty',
        minTier: 6,
        summary: 'Cements diplomatic stature with world leaders, surging national approval.',
        approvalDelta: 8,
        smartsDelta: 2,
        happinessDelta: 4,
        businessBoost: 0.02
    },
    {
        id: 'tech_semiconductor_alliance',
        title: 'Semiconductor & Innovation Alliance',
        minTier: 6,
        summary: 'Attracts flagship factories and tech investment (+4% business demand).',
        approvalDelta: 7,
        smartsDelta: 3,
        happinessDelta: 3,
        businessBoost: 0.04
    },
    {
        id: 'cultural_heritage_expo',
        title: 'World Cultural & Tourism Expo',
        minTier: 5,
        summary: 'Showcases regional & national heritage globally and lifts civic pride.',
        approvalDelta: 5,
        smartsDelta: 1,
        happinessDelta: 5,
        businessBoost: 0.02
    }
];
