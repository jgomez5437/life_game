// Both Stripe IDs represent the same product. Keep the original IDs on
// payment records for refunds, but expose one entitlement to the game.
export function canonicalPackId(id) {
    return id === 'mafia_expansion' ? 'mafia_syndicate' : id;
}

export function uniquePackIds(ids) {
    return [...new Set(Array.from(ids, canonicalPackId))];
}
