// --- INVESTMENTS & STOCK MARKET SYSTEM ---
export const INITIAL_STOCKS = [
    {
        symbol: 'AETH',
        name: 'Aether Tech',
        sector: 'Technology',
        basePrice: 180,
        price: 180,
        prevPrice: 180,
        volatility: 0.22,
        dividendYield: 0.0,
        desc: 'Global AI, semiconductor, and hardware innovation pioneer.',
        icon: 'fa-microchip',
        color: 'text-cyan-400',
        priceHistory: [165, 172, 168, 175, 180]
    },
    {
        symbol: 'BYTE',
        name: 'Byte Dynamics',
        sector: 'Cybersecurity',
        basePrice: 95,
        price: 95,
        prevPrice: 95,
        volatility: 0.18,
        dividendYield: 0.005,
        desc: 'Enterprise cloud infrastructure and cybersecurity solutions.',
        icon: 'fa-shield-halved',
        color: 'text-indigo-400',
        priceHistory: [88, 90, 92, 91, 95]
    },
    {
        symbol: 'CURE',
        name: 'BioCure Labs',
        sector: 'Healthcare & Biotech',
        basePrice: 45,
        price: 45,
        prevPrice: 45,
        volatility: 0.32,
        dividendYield: 0.0,
        desc: 'Clinical biotech firm developing novel gene therapies.',
        icon: 'fa-dna',
        color: 'text-emerald-400',
        priceHistory: [38, 52, 41, 48, 45]
    },
    {
        symbol: 'VND',
        name: 'Vanguard Shield',
        sector: 'Financials',
        basePrice: 120,
        price: 120,
        prevPrice: 120,
        volatility: 0.10,
        dividendYield: 0.032,
        desc: 'Global investment banking, wealth management & insurance.',
        icon: 'fa-building-columns',
        color: 'text-amber-400',
        priceHistory: [112, 115, 117, 118, 120]
    },
    {
        symbol: 'SOLR',
        name: 'Solaris Energy',
        sector: 'Renewable Energy',
        basePrice: 65,
        price: 65,
        prevPrice: 65,
        volatility: 0.24,
        dividendYield: 0.010,
        desc: 'Solar panel manufacturer and grid battery storage operator.',
        icon: 'fa-sun',
        color: 'text-yellow-400',
        priceHistory: [55, 60, 58, 62, 65]
    },
    {
        symbol: 'APEX',
        name: 'Apex Petroleum',
        sector: 'Energy',
        basePrice: 110,
        price: 110,
        prevPrice: 110,
        volatility: 0.15,
        dividendYield: 0.045,
        desc: 'Multinational oil exploration, natural gas & refining conglomerate.',
        icon: 'fa-oil-well',
        color: 'text-orange-400',
        priceHistory: [102, 105, 108, 104, 110]
    },
    {
        symbol: 'SHOP',
        name: 'HyperCart Retail',
        sector: 'Consumer Goods',
        basePrice: 140,
        price: 140,
        prevPrice: 140,
        volatility: 0.12,
        dividendYield: 0.018,
        desc: 'E-commerce logistics powerhouse and omni-channel retail chain.',
        icon: 'fa-cart-shopping',
        color: 'text-blue-400',
        priceHistory: [130, 134, 136, 138, 140]
    },
    {
        symbol: 'ORBT',
        name: 'OrbitX Aerospace',
        sector: 'Aerospace & Defense',
        basePrice: 210,
        price: 210,
        prevPrice: 210,
        volatility: 0.16,
        dividendYield: 0.020,
        desc: 'Satellite launch systems and defense technology contractor.',
        icon: 'fa-rocket',
        color: 'text-purple-400',
        priceHistory: [195, 200, 204, 208, 210]
    },
    {
        symbol: 'PIX',
        name: 'Pixelverse Media',
        sector: 'Entertainment',
        basePrice: 75,
        price: 75,
        prevPrice: 75,
        volatility: 0.19,
        dividendYield: 0.012,
        desc: 'Global media franchise, video streaming network, and interactive gaming.',
        icon: 'fa-gamepad',
        color: 'text-pink-400',
        priceHistory: [68, 70, 72, 74, 75]
    },
    {
        symbol: 'APXS',
        name: 'Apex Semiconductor',
        sector: 'Technology',
        basePrice: 145,
        price: 145,
        prevPrice: 145,
        volatility: 0.25,
        dividendYield: 0.010,
        desc: 'Precision microchip fabrication and foundry partner for mobile & auto tech.',
        icon: 'fa-microchip',
        color: 'text-cyan-400',
        priceHistory: [132, 138, 140, 142, 145]
    },
    {
        symbol: 'NEUR',
        name: 'NeuralNet AI',
        sector: 'Technology',
        basePrice: 230,
        price: 230,
        prevPrice: 230,
        volatility: 0.30,
        dividendYield: 0.0,
        desc: 'Autonomous AI models, robotics intelligence, and enterprise automation.',
        icon: 'fa-brain',
        color: 'text-cyan-300',
        priceHistory: [190, 210, 205, 220, 230]
    },
    {
        symbol: 'ZTRS',
        name: 'ZeroTrust Systems',
        sector: 'Cybersecurity',
        basePrice: 82,
        price: 82,
        prevPrice: 82,
        volatility: 0.19,
        dividendYield: 0.0,
        desc: 'Identity verification and zero-trust perimeter protection software.',
        icon: 'fa-lock',
        color: 'text-indigo-400',
        priceHistory: [75, 78, 76, 80, 82]
    },
    {
        symbol: 'GENO',
        name: 'Genova Pharma',
        sector: 'Healthcare & Biotech',
        basePrice: 115,
        price: 115,
        prevPrice: 115,
        volatility: 0.16,
        dividendYield: 0.022,
        desc: 'Pharmaceutical giant specializing in rare immunology & cardiology treatments.',
        icon: 'fa-pills',
        color: 'text-emerald-400',
        priceHistory: [108, 110, 112, 114, 115]
    },
    {
        symbol: 'PLSE',
        name: 'Pulse Medical',
        sector: 'Healthcare & Biotech',
        basePrice: 78,
        price: 78,
        prevPrice: 78,
        volatility: 0.14,
        dividendYield: 0.015,
        desc: 'Surgical robotics, cardiac implants, and diagnostic monitoring systems.',
        icon: 'fa-heart-pulse',
        color: 'text-emerald-300',
        priceHistory: [72, 74, 75, 76, 78]
    },
    {
        symbol: 'PRUD',
        name: 'Prudential Trust',
        sector: 'Financials',
        basePrice: 155,
        price: 155,
        prevPrice: 155,
        volatility: 0.08,
        dividendYield: 0.038,
        desc: 'Commercial insurance underwriting and institutional asset management.',
        icon: 'fa-vault',
        color: 'text-amber-400',
        priceHistory: [148, 150, 152, 153, 155]
    },
    {
        symbol: 'FTG',
        name: 'FinTech Global',
        sector: 'Financials',
        basePrice: 62,
        price: 62,
        prevPrice: 62,
        volatility: 0.21,
        dividendYield: 0.008,
        desc: 'Digital payment gateway, merchant acquiring, and mobile banking app.',
        icon: 'fa-credit-card',
        color: 'text-amber-300',
        priceHistory: [54, 58, 56, 60, 62]
    },
    {
        symbol: 'HYDR',
        name: 'HydroPower Systems',
        sector: 'Renewable Energy',
        basePrice: 42,
        price: 42,
        prevPrice: 42,
        volatility: 0.20,
        dividendYield: 0.012,
        desc: 'Hydroelectric dam turbines and green hydrogen fuel storage solutions.',
        icon: 'fa-water',
        color: 'text-yellow-400',
        priceHistory: [36, 38, 40, 39, 42]
    },
    {
        symbol: 'TITN',
        name: 'Titan Power & Gas',
        sector: 'Energy',
        basePrice: 88,
        price: 88,
        prevPrice: 88,
        volatility: 0.11,
        dividendYield: 0.042,
        desc: 'Regulated electric power utility and regional natural gas pipelines.',
        icon: 'fa-bolt',
        color: 'text-orange-400',
        priceHistory: [82, 84, 85, 86, 88]
    },
    {
        symbol: 'WEAR',
        name: 'OmniWear Apparel',
        sector: 'Consumer Goods',
        basePrice: 55,
        price: 55,
        prevPrice: 55,
        volatility: 0.15,
        dividendYield: 0.025,
        desc: 'Global athletic footwear, sportswear brands, and outdoor gear.',
        icon: 'fa-shirt',
        color: 'text-blue-400',
        priceHistory: [50, 52, 51, 53, 55]
    },
    {
        symbol: 'FBITE',
        name: 'FreshBite Foods',
        sector: 'Consumer Goods',
        basePrice: 68,
        price: 68,
        prevPrice: 68,
        volatility: 0.09,
        dividendYield: 0.030,
        desc: 'Packaged organic foods, beverage distribution, and grocery brand portfolio.',
        icon: 'fa-utensils',
        color: 'text-blue-300',
        priceHistory: [64, 65, 66, 67, 68]
    },
    {
        symbol: 'STEL',
        name: 'Stellar Propulsion',
        sector: 'Aerospace & Defense',
        basePrice: 175,
        price: 175,
        prevPrice: 175,
        volatility: 0.17,
        dividendYield: 0.018,
        desc: 'Jet engines, hypersonic test vehicles, and military flight systems.',
        icon: 'fa-plane',
        color: 'text-purple-400',
        priceHistory: [160, 166, 168, 172, 175]
    },
    {
        symbol: 'STRM',
        name: 'StreamMax Global',
        sector: 'Entertainment',
        basePrice: 52,
        price: 52,
        prevPrice: 52,
        volatility: 0.22,
        dividendYield: 0.005,
        desc: 'Subscription video-on-demand platform and live sports broadcasting.',
        icon: 'fa-tv',
        color: 'text-pink-400',
        priceHistory: [45, 48, 47, 50, 52]
    }
];

export const BLOG_TEMPLATES = [
    {
        symbol: 'AETH',
        bullish: {
            title: 'Aether Tech AI Chip Leak Crushes Benchmarks',
            author: 'TechInsider Blog',
            excerpt: 'Insiders report Aether Tech’s next-gen neural processing units are outperforming competitors by 40%. Wall Street analysts are raising target estimates ahead of release.',
            impact: 0.28
        },
        bearish: {
            title: 'Supply Shortages Cripple Aether Tech Production',
            author: 'Silicon Wire',
            excerpt: 'Global wafer shortages and fabrication delays are projected to push back Aether Tech’s major product rollout, triggering analyst downgrades.',
            impact: -0.25
        }
    },
    {
        symbol: 'BYTE',
        bullish: {
            title: 'Cybersecurity Surge: Byte Dynamics Signs Multi-Billion Enterprise Deals',
            author: 'Cloud & Security Journal',
            excerpt: 'A surge in enterprise security mandates has led Byte Dynamics to record high recurring revenue growth this quarter.',
            impact: 0.22
        },
        bearish: {
            title: 'Price War Threatens Byte Dynamics Margins',
            author: 'Enterprise Tech Watch',
            excerpt: 'Aggressive price discounting by cloud rivals is putting pressure on Byte Dynamics’ software subscription margins.',
            impact: -0.20
        }
    },
    {
        symbol: 'CURE',
        bullish: {
            title: 'FDA Grants Breakthrough Status to BioCure Oncology Drug',
            author: 'BioPharma Daily',
            excerpt: 'BioCure Labs received expedited FDA review approval for its promising gene therapy treatment, sparking immense investor optimism.',
            impact: 0.40
        },
        bearish: {
            title: 'BioCure Labs Phase 3 Trial Fails Efficacy Thresholds',
            author: 'Biotech Clinical Review',
            excerpt: 'Trial data for BioCure’s lead candidate fell short of primary endpoints, causing concerns over trial continuation.',
            impact: -0.38
        }
    },
    {
        symbol: 'VND',
        bullish: {
            title: 'Vanguard Shield Posts Record Trading Income',
            author: 'Wall Street Chronicle',
            excerpt: 'Higher interest margins and robust investment banking activity drove net profits to historic highs for Vanguard Shield.',
            impact: 0.15
        },
        bearish: {
            title: 'Commercial Credit Defaults Drag Vanguard Shield Profits',
            author: 'Financial Times',
            excerpt: 'Vanguard Shield announced increased provisions for loan losses due to stress in commercial property portfolios.',
            impact: -0.16
        }
    },
    {
        symbol: 'SOLR',
        bullish: {
            title: 'Solaris Energy Awarded Massive Federal Grid Grant',
            author: 'Green Energy Outlook',
            excerpt: 'Solaris Energy will supply battery storage systems for a state-wide clean energy overhaul, bolstering long-term revenue backlog.',
            impact: 0.30
        },
        bearish: {
            title: 'Tariff Escalation Hits Solaris Energy Supply Chain',
            author: 'Renewable Business Weekly',
            excerpt: 'Raw material import tariffs on rare earth minerals threaten solar cell production costs for Solaris Energy.',
            impact: -0.24
        }
    },
    {
        symbol: 'APEX',
        bullish: {
            title: 'OPEC Output Cuts Rally Crude Prices; Apex Petroleum Outperforms',
            author: 'Commodity Trader Monthly',
            excerpt: 'Tight global crude supplies and new offshore strikes position Apex Petroleum for strong free cash flow and dividend hikes.',
            impact: 0.20
        },
        bearish: {
            title: 'Regulatory Crackdowns Target Apex Petroleum Offshore Drilling',
            author: 'Energy Market Monitor',
            excerpt: 'Environmental compliance costs and offshore drilling restrictions are pressuring Apex Petroleum’s exploration guidance.',
            impact: -0.18
        }
    },
    {
        symbol: 'SHOP',
        bullish: {
            title: 'HyperCart Retail Reports Monster Holiday Shopping Figures',
            author: 'Consumer Retail Digest',
            excerpt: 'Record e-commerce order volumes and same-day delivery expansion drove HyperCart’s quarterly earnings past consensus.',
            impact: 0.18
        },
        bearish: {
            title: 'Consumer Spending Slowdown Bites HyperCart Logistics',
            author: 'Retail Analyst Weekly',
            excerpt: 'Softening consumer confidence and elevated freight expenditures weigh heavily on HyperCart Retail’s operating outlook.',
            impact: -0.17
        }
    },
    {
        symbol: 'ORBT',
        bullish: {
            title: 'OrbitX Aerospace Secures $4.5B Defense Satellite Contract',
            author: 'Defense Tech Insider',
            excerpt: 'The Department of Defense awarded OrbitX Aerospace a massive contract for next-gen satellite launch infrastructure.',
            impact: 0.25
        },
        bearish: {
            title: 'Payload Anomaly Triggers Delay for OrbitX Orbital Launch',
            author: 'Space Operations Journal',
            excerpt: 'Pre-flight technical glitches have grounded OrbitX’s flagship rocket booster, delaying lucrative commercial missions.',
            impact: -0.22
        }
    },
    {
        symbol: 'PIX',
        bullish: {
            title: 'Pixelverse Media Franchise Launch Breaks Entertainment Records',
            author: 'Hollywood & Gaming Review',
            excerpt: 'Pixelverse Media’s blockbuster game release and companion streaming series drove unprecedented subscriber growth.',
            impact: 0.26
        },
        bearish: {
            title: 'Streaming Subscriber Churn Hits Pixelverse Media',
            author: 'Digital Media Trends',
            excerpt: 'Heightened competition in digital streaming led to unexpected subscriber cancellations for Pixelverse Media.',
            impact: -0.21
        }
    },
    {
        symbol: 'APXS',
        bullish: {
            title: 'Apex Semiconductor 2nm Node Yield Surpasses Forecasts',
            author: 'Foundry Weekly',
            excerpt: 'Leading-edge wafer yields at Apex Semiconductor are ahead of schedule, attracting major hyperscaler chip orders.',
            impact: 0.27
        },
        bearish: {
            title: 'Fab Expansion Delays Pressure Apex Semiconductor CapEx',
            author: 'Silicon Wire',
            excerpt: 'Rising foundry construction costs and tooling delays have forced Apex Semiconductor to trim margin guidance.',
            impact: -0.22
        }
    },
    {
        symbol: 'NEUR',
        bullish: {
            title: 'NeuralNet AI Enterprise Copilot Adoption Explodes',
            author: 'AI Frontier Digest',
            excerpt: 'Fortune 500 deployments of NeuralNet AI’s autonomous workflow engine tripled year-over-year.',
            impact: 0.34
        },
        bearish: {
            title: 'AI Compute Costs Squeeze NeuralNet AI Gross Margins',
            author: 'TechInsider Blog',
            excerpt: 'Ballooning GPU training expenses and open-source competition are weighing on NeuralNet AI’s profitability.',
            impact: -0.29
        }
    },
    {
        symbol: 'ZTRS',
        bullish: {
            title: 'ZeroTrust Systems Wins Federal Zero-Trust Mandate',
            author: 'Cloud & Security Journal',
            excerpt: 'Government agencies standardized identity protection on ZeroTrust Systems’ flagship security cloud.',
            impact: 0.24
        },
        bearish: {
            title: 'Zero-Day Vulnerability Rattles ZeroTrust Systems',
            author: 'Cyber Defense Wire',
            excerpt: 'Security researchers disclosed an exploit in legacy ZeroTrust appliances, prompting emergency customer patches.',
            impact: -0.23
        }
    },
    {
        symbol: 'GENO',
        bullish: {
            title: 'Genova Pharma Immunology Blockbuster Clears European Approval',
            author: 'BioPharma Daily',
            excerpt: 'Regulators greenlit Genova Pharma’s flagship autoimmune drug, unlocking billions in addressable revenue.',
            impact: 0.21
        },
        bearish: {
            title: 'Patent Cliff Looms Over Genova Pharma Top Seller',
            author: 'Pharma Investor Monitor',
            excerpt: 'Generic competitors won an accelerated ruling challenging Genova Pharma’s primary cardiology patent.',
            impact: -0.19
        }
    },
    {
        symbol: 'PLSE',
        bullish: {
            title: 'Pulse Medical Surgical Robot Cleared for Outpatient Centers',
            author: 'MedTech Review',
            excerpt: 'Hospital networks accelerated orders for Pulse Medical’s next-gen minimally invasive surgical suite.',
            impact: 0.20
        },
        bearish: {
            title: 'Elective Procedure Slowdown Hits Pulse Medical Orders',
            author: 'Healthcare Markets',
            excerpt: 'Tight hospital capital budgets slowed quarterly equipment installations across Pulse Medical’s core regions.',
            impact: -0.16
        }
    },
    {
        symbol: 'PRUD',
        bullish: {
            title: 'Prudential Trust Boosts Dividend on Strong Underwriting',
            author: 'Wall Street Chronicle',
            excerpt: 'Lower catastrophe claims and solid bond yields lifted Prudential Trust’s return on equity above 16%.',
            impact: 0.14
        },
        bearish: {
            title: 'Severe Storm Losses Weigh on Prudential Trust Reserves',
            author: 'Insurance Insider',
            excerpt: 'Elevated coastal storm payouts forced Prudential Trust to bolster casualty loss reserves.',
            impact: -0.14
        }
    },
    {
        symbol: 'FTG',
        bullish: {
            title: 'FinTech Global Payment Volume Crosses $1 Trillion',
            author: 'Payments & Banking Today',
            excerpt: 'Cross-border merchant adoption and instant peer transfers propelled FinTech Global’s take rate higher.',
            impact: 0.25
        },
        bearish: {
            title: 'Interchange Fee Cap Threatens FinTech Global Revenue',
            author: 'Financial Times',
            excerpt: 'Proposed merchant fee regulations could compress FinTech Global’s domestic card processing spreads.',
            impact: -0.21
        }
    },
    {
        symbol: 'HYDR',
        bullish: {
            title: 'HydroPower Systems Signs Utility Green Hydrogen Deal',
            author: 'Clean Grid Journal',
            excerpt: 'Regional power grids contracted HydroPower Systems to build grid-scale electrolysis storage hubs.',
            impact: 0.26
        },
        bearish: {
            title: 'Drought Conditions Curb HydroPower Turbine Output',
            author: 'Energy Market Monitor',
            excerpt: 'Below-average reservoir levels reduced hydroelectric generation margins for HydroPower Systems.',
            impact: -0.20
        }
    },
    {
        symbol: 'TITN',
        bullish: {
            title: 'Data Center Power Demand Lifts Titan Power Rate Base',
            author: 'Utility Finance Weekly',
            excerpt: 'Hyperscale industrial load growth drove constructive rate approvals for Titan Power & Gas.',
            impact: 0.16
        },
        bearish: {
            title: 'Grid Modernization Mandates Lift Titan Power Debt',
            author: 'Infrastructure Wire',
            excerpt: 'Regulators rejected Titan Power’s proposed surcharge to offset wildfire-hardening capital outlays.',
            impact: -0.15
        }
    },
    {
        symbol: 'WEAR',
        bullish: {
            title: 'OmniWear Running Line Sells Out Globally',
            author: 'Consumer Retail Digest',
            excerpt: 'Direct-to-consumer sneaker drops lifted OmniWear Apparel’s full-price sell-through to multi-year highs.',
            impact: 0.20
        },
        bearish: {
            title: 'Inventory Glut Forces OmniWear Discounts',
            author: 'Retail Analyst Weekly',
            excerpt: 'Bloated wholesale apparel inventories pushed OmniWear Apparel toward margin-eroding clearance sales.',
            impact: -0.18
        }
    },
    {
        symbol: 'FBITE',
        bullish: {
            title: 'FreshBite Organic Snacks Expand Into 4,000 Stores',
            author: 'Grocery & CPG Monitor',
            excerpt: 'National supermarket distribution gains boosted FreshBite Foods’ shelf space and pricing power.',
            impact: 0.15
        },
        bearish: {
            title: 'Commodity Inflation Squeezes FreshBite Margins',
            author: 'Consumer Staples Journal',
            excerpt: 'Rising grain and cold-chain freight costs outpaced FreshBite Foods’ retail price increases.',
            impact: -0.14
        }
    },
    {
        symbol: 'STEL',
        bullish: {
            title: 'Stellar Propulsion Wins Next-Gen Commercial Engine Order',
            author: 'Aviation Week Digest',
            excerpt: 'Major international carriers ordered 300 fuel-efficient turbines from Stellar Propulsion.',
            impact: 0.23
        },
        bearish: {
            title: 'Supply Chain Bottleneck Slows Stellar Jet Deliveries',
            author: 'Aerospace Market Watch',
            excerpt: 'Titanium forging shortages delayed engine handovers and triggered late-delivery penalties for Stellar.',
            impact: -0.19
        }
    },
    {
        symbol: 'STRM',
        bullish: {
            title: 'StreamMax Live Sports Tier Ignites Subscriber Surge',
            author: 'Digital Media Trends',
            excerpt: 'Exclusive weekend sports rights drove StreamMax Global’s highest net subscriber additions in years.',
            impact: 0.28
        },
        bearish: {
            title: 'Password Crackdown Triggers StreamMax Cancellations',
            author: 'Hollywood & Gaming Review',
            excerpt: 'Rising subscription prices and sports licensing costs weighed on StreamMax Global’s guidance.',
            impact: -0.24
        }
    }
];
