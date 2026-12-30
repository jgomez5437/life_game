import { MAX_GAME_DATA_BYTES, MAX_SAVE_PAYLOAD_BYTES } from '../../../shared/saveLimits.js';

export const SIZE_WARNING = 'This save is too large to sync. Export your lives before signing out or switching devices. You can remove backed-up slots and try Save Now again.';

function measure(request) {
    const body = JSON.stringify(request);
    const bytes = typeof TextEncoder !== 'undefined'
        ? new TextEncoder().encode(body).byteLength
        : new Blob([body]).size;
    return { body, bytes };
}

function base64(bytes) {
    let binary = '';
    for (let i = 0; i < bytes.length; i += 8192) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    }
    return btoa(binary);
}

// Compress only when needed. The server and local storage still use ordinary
// game data, including every slot, annual snapshot and life log.
export async function prepareSaveRequest(request) {
    const plain = measure(request);
    if (plain.bytes <= MAX_SAVE_PAYLOAD_BYTES) return plain;

    const { game_data, ...metadata } = request;
    // The active slot already carries these legacy mirrors.
    const data = { ...game_data };
    if (data.slots?.[data.activeSlotId]?.data?.user) {
        delete data.user;
        delete data.history;
        delete data.assets;
    }
    const compact = measure({ ...metadata, game_data: data });
    if (compact.bytes <= MAX_SAVE_PAYLOAD_BYTES) return compact;
    const source = new Blob([JSON.stringify(data)]);
    if (source.size > MAX_GAME_DATA_BYTES) return { warning: SIZE_WARNING };
    let compressed;
    try {
        const stream = source.stream().pipeThrough(new CompressionStream('gzip'));
        compressed = new Uint8Array(await new Response(stream).arrayBuffer());
    } catch {
        return { warning: 'This browser could not compress the save. Export a backup before leaving and try again in an updated browser.' };
    }
    if (compressed.length > MAX_SAVE_PAYLOAD_BYTES * 3 / 4) return { warning: SIZE_WARNING };
    const encoded = measure({ ...metadata, game_data_gzip: base64(compressed) });
    return encoded.bytes <= MAX_SAVE_PAYLOAD_BYTES ? encoded : { warning: SIZE_WARNING };
}
