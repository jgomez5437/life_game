export const PROPERTIES_FOR_SALE = [
    { id: 1, name: "Cozy Studio Apartment", type: "apartment", price: 120000, desc: "A modest starter studio in the city." },
    { id: 2, name: "Suburban Townhouse", type: "townhouse", price: 280000, desc: "A cozy 2-bedroom townhouse with a garage." },
    { id: 3, name: "Family Suburban House", type: "house", price: 450000, desc: "Spacious 4-bedroom house with a backyard." },
    { id: 4, name: "Downtown Luxury Condo", type: "condo", price: 850000, desc: "High-rise condo with skyline views." },
    { id: 5, name: "Executive Hillside Villa", type: "villa", price: 2200000, desc: "Gated villa with a private pool." },
    { id: 6, name: "Beachfront Estate", type: "estate", market: "beach", price: 6500000, desc: "Sprawling oceanfront luxury property." },
    { id: 7, name: "Penthouse Skyscraper", type: "penthouse", price: 15000000, desc: "The peak of luxury overlooking the entire city." },
    { id: 8, name: "Seaside Cottage", type: "cottage", market: "beach", price: 360000, desc: "A breezy cottage with a covered porch and a short path to the sand." },
    { id: 9, name: "Oceanview Condo", type: "oceanview", market: "beach", price: 1250000, desc: "A corner unit with a wraparound balcony overlooking the beach." },
    { id: 10, name: "Lakeside Cabin", type: "cabin", market: "lake", price: 325000, desc: "A timber cabin with a private dock and a wood-burning stove." },
    { id: 11, name: "Desert Adobe", type: "adobe", market: "desert", price: 245000, desc: "A sun-baked adobe home with shaded terraces and a cactus garden." },
    { id: 12, name: "Mountain Chalet", type: "chalet", market: "mountain", price: 780000, desc: "A steep-roofed hillside retreat with a stone hearth and a view of the peaks." },
    { id: 13, name: "Riverside Loft", type: "loft", market: "river", price: 525000, desc: "A converted brick warehouse with tall windows along the riverwalk." },
    { id: 14, name: "Canal House", type: "canal", market: "canal", price: 930000, desc: "A narrow three-story home with arched windows and a waterside entrance." },
    { id: 15, name: "Courtyard Home", type: "courtyard", market: "courtyard", price: 390000, desc: "A tiled-roof home wrapped around a leafy private garden." },
    { id: 16, name: "City Brownstone", type: "brownstone", market: "historic", price: 1050000, desc: "A restored brick row house with a raised stoop and a garden apartment." }
];

// Regional markets include the surrounding area. Some cities have several.
const markets = {
    beach: ['Miami', 'Los Angeles', 'San Francisco', 'New York', 'Edinburgh', 'Marseille', 'Barcelona', 'Rome', 'Venice', 'Tokyo', 'Osaka', 'Vancouver', 'Shenzhen', 'Busan', 'Sydney', 'Melbourne', 'Brisbane', 'Mumbai', 'Rio de Janeiro', 'Cape Town', 'Dubai', 'Abu Dhabi', 'Singapore', 'Bandar Seri Begawan'],
    lake: ['Chicago', 'Toronto', 'Stockholm', 'Berlin', 'Munich', 'Montreal', 'Vancouver', 'Guadalajara', 'Bengaluru', 'Milan', 'Kyoto'],
    desert: ['Tucson', 'Dubai', 'Abu Dhabi', 'Cairo'],
    mountain: ['Tucson', 'Los Angeles', 'Edinburgh', 'Munich', 'Lyon', 'Madrid', 'Milan', 'Vancouver', 'Mexico City', 'Guadalajara', 'Beijing', 'Kyoto', 'Seoul', 'Busan', 'Cape Town', 'Johannesburg', 'Rio de Janeiro'],
    river: ['New York', 'Chicago', 'Houston', 'London', 'Manchester', 'Tokyo', 'Osaka', 'Kyoto', 'Berlin', 'Munich', 'Frankfurt', 'Paris', 'Lyon', 'Rome', 'Montreal', 'Shanghai', 'Seoul', 'Melbourne', 'Brisbane', 'New Delhi', 'São Paulo', 'Singapore', 'Bandar Seri Begawan', 'Cairo', 'Buenos Aires'],
    canal: ['Venice', 'London', 'Manchester', 'Berlin', 'Milan', 'Osaka', 'Stockholm', 'Dubai', 'Miami'],
    courtyard: ['Houston', 'Los Angeles', 'Tucson', 'Miami', 'Kyoto', 'Paris', 'Lyon', 'Marseille', 'Madrid', 'Barcelona', 'Rome', 'Milan', 'Mexico City', 'Guadalajara', 'Beijing', 'Shanghai', 'Shenzhen', 'New Delhi', 'Bengaluru', 'Mumbai', 'São Paulo', 'Johannesburg', 'Cairo', 'Buenos Aires', 'Abu Dhabi'],
    historic: ['New York', 'Chicago', 'San Francisco', 'London', 'Manchester', 'Edinburgh', 'Toronto', 'Montreal']
};

export function getPropertyCatalog(city) {
    return PROPERTIES_FOR_SALE
        .filter(property => !property.market || markets[property.market].includes(city))
        .sort((a, b) => a.price - b.price);
}

// Legacy properties have no recorded location. Never infer it from a later move.
export function propertyLabel(property) {
    return property.city ? `${property.name} (${property.city})` : property.name;
}
