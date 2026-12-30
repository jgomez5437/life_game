/** @jest-environment node */
import { jest } from '@jest/globals';

const sql = jest.fn();
jest.unstable_mockModule('@vercel/postgres', () => ({ sql }));
jest.unstable_mockModule('../../api/_lib/verifyAuth.js', () => ({ verifyAuth: async () => 'player' }));
jest.unstable_mockModule('../../api/_lib/purchasesDb.js', () => ({ getActivePurchases: async () => [] }));
const { default: save } = await import('../../api/saveGame.js');
const { default: load } = await import('../../api/load.js');

async function send(body, handler = save) {
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    await handler({ method: handler === save ? 'POST' : 'GET', body, headers: {} }, res);
    return { status: res.status.mock.calls[0][0], data: res.json.mock.calls[0][0] };
}

beforeEach(() => sql.mockReset());

test('unversioned writes cannot replace a save', async () => {
    const result = await send({ game_data: { user: { age: 1 } } });
    expect(result.status).toBe(428);
    expect(sql).not.toHaveBeenCalled();
});

test.each([null, 'legacy', 'revision-1'])('a lost race returns 409 without an unconditional retry (base %s)', async baseRevision => {
    sql.mockResolvedValue({ rows: [] });
    const result = await send({ game_data: { user: { age: 22 } }, baseRevision });
    expect(result.status).toBe(409);
    expect(sql).toHaveBeenCalledTimes(2);
    const [query, ...params] = sql.mock.calls[1];
    if (baseRevision === null) {
        expect(query.join('?')).toMatch(/ON CONFLICT \(auth0_id\) DO NOTHING/);
    } else {
        expect(query.join('?')).toMatch(/UPDATE users[\s\S]*WHERE auth0_id = \?[\s\S]*COALESCE\(game_data->>'_saveRevision', 'legacy'\) = \?/);
        expect(params.slice(-2)).toEqual(['player', baseRevision]);
    }
});

test('server issues the revision, and load returns the same value for the next write', async () => {
    sql.mockResolvedValueOnce({ rows: [] }).mockResolvedValueOnce({ rows: [{ auth0_id: 'player' }] });
    const result = await send({ baseRevision: 'legacy', game_data: { _saveRevision: 'client', user: { age: 44 } } });
    expect(result.status).toBe(200);
    expect(result.data.revision).toBeTruthy();
    expect(result.data.revision).not.toBe('client');
    const stored = sql.mock.calls[1][1];
    sql.mockResolvedValueOnce({ rows: [{ auth0_id: 'player', game_data: stored }] });
    const loaded = await send(null, load);
    expect(loaded.data.game_data._saveRevision).toBe(result.data.revision);
});

describe('large saves', () => {
    const metadata = { baseRevision: 'revision-1', auth0_id: 'player', slotId: 'slot_1' };

    test('ten lives with five snapshots each survive upload and reload, with the usual revision and purchase checks', async () => {
        const { prepareSaveRequest } = await import('../../public/src/core/saveTransport.js');
        const { MAX_SAVE_PAYLOAD_BYTES } = await import('../../shared/saveLimits.js');
        const slots = {};
        for (let i = 1; i <= 10; i++) {
            const id = 'slot_' + i;
            const life = age => ({
                user: { username: 'Player ' + i, age, purchases: ['god_mode'] },
                lifeLog: Array.from({ length: 80 }, (_, year) => ({
                    age: year, events: [{ msg: '🏡 Home sweet home '.repeat(10) + i + '-' + year }]
                }))
            });
            slots[id] = { id, data: { ...life(85), snapshots: Array.from({ length: 5 }, (_, j) => ({
                age: 80 + j, data: life(80 + j)
            })) } };
        }
        const request = { ...metadata, game_data: { slots, activeSlotId: 'slot_1', user: slots.slot_1.data.user } };
        expect(Buffer.byteLength(JSON.stringify(request))).toBeGreaterThan(MAX_SAVE_PAYLOAD_BYTES);
        const { body, bytes } = await prepareSaveRequest(request);
        expect(bytes).toBe(Buffer.byteLength(body));
        expect(bytes).toBeLessThanOrEqual(MAX_SAVE_PAYLOAD_BYTES);
        const upload = JSON.parse(body);
        expect(upload).toMatchObject(metadata);
        expect(upload.game_data_gzip).toBeTruthy();
        sql.mockResolvedValueOnce({ rows: [] }).mockResolvedValueOnce({ rows: [{ auth0_id: 'player' }] });
        const result = await send(upload);
        expect(result.status).toBe(200);
        const stored = sql.mock.calls[1][1];
        expect(sql.mock.calls[1].at(-1)).toBe(metadata.baseRevision);
        sql.mockResolvedValueOnce({ rows: [{ auth0_id: 'player', game_data: stored }] });
        const { data } = await send(null, load);
        expect(data.game_data._saveRevision).toBe(result.data.revision);
        expect(Object.keys(data.game_data.slots)).toEqual(Object.keys(slots));
        for (const [id, slot] of Object.entries(slots)) {
            const loaded = data.game_data.slots[id].data;
            expect(loaded.user.purchases).toEqual([]);
            expect(loaded.lifeLog).toEqual(slot.data.lifeLog);
            expect(loaded.snapshots.map(s => s.data.lifeLog)).toEqual(slot.data.snapshots.map(s => s.data.lifeLog));
        }
    });

    test('invalid, ambiguous, oversized and malformed slot payloads fail before any database writes', async () => {
        const { gzipSync } = await import('node:zlib');
        const { MAX_GAME_DATA_BYTES, MAX_SAVE_PAYLOAD_BYTES } = await import('../../shared/saveLimits.js');
        const packed = data => ({ ...metadata, game_data_gzip: gzipSync(JSON.stringify(data)).toString('base64') });
        expect((await send({ ...metadata, game_data_gzip: 'invalid' })).status).toBe(400);
        expect((await send({ ...packed({}), game_data: {} })).status).toBe(400);
        expect((await send(packed({ slots: { bad: {} } }))).status).toBe(400);
        expect((await send(packed({ slots: { slot_1: { data: { snapshots: [{}] } } } }))).status).toBe(400);
        expect((await send(packed({ user: { constructor: 'invalid' } }))).status).toBe(400);
        expect((await send(packed({ x: 'a'.repeat(MAX_GAME_DATA_BYTES) }))).status).toBe(413);
        expect((await send({ ...metadata, game_data_gzip: 'a'.repeat(MAX_SAVE_PAYLOAD_BYTES) })).status).toBe(413);
        expect(sql).not.toHaveBeenCalled();
    });

    test('removing duplicate mirrors alone can fit the budget, without modifying original data', async () => {
        const { prepareSaveRequest } = await import('../../public/src/core/saveTransport.js');
        const user = { username: 'Player', notes: '🌳'.repeat(70000) };
        const game_data = { user, activeSlotId: 'slot_1', slots: { slot_1: { data: { user } } } };
        const { body } = await prepareSaveRequest({ ...metadata, game_data });
        expect(JSON.parse(body).game_data.slots.slot_1.data.user).toEqual(user);
        expect(game_data.user).toBe(user);
    });
});

test('the client refuses rather than truncates a save above the expanded limit', async () => {
    const { prepareSaveRequest } = await import('../../public/src/core/saveTransport.js');
    const { MAX_GAME_DATA_BYTES } = await import('../../shared/saveLimits.js');
    const data = { user: { age: 28 }, lifeLog: [{ msg: 'a'.repeat(MAX_GAME_DATA_BYTES) }] };
    const game_data = { activeSlotId: 'slot_1', slots: { slot_1: { data } } };
    const result = await prepareSaveRequest({ game_data, baseRevision: 'rev' });
    expect(result.warning).toMatch(/too large/);
    expect(result.body).toBeUndefined();
    expect(data.lifeLog[0].msg).toHaveLength(MAX_GAME_DATA_BYTES);
});
