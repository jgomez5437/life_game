import { gunzipSync } from 'node:zlib';
import { MAX_GAME_DATA_BYTES } from '../../shared/saveLimits.js';

// Only the game_data field can be compressed. Identity, slot and revision
// checks stay on the outer request, and both forms use the same validator.
export function readSaveData(body) {
  const encoded = body?.game_data_gzip;
  if (encoded === undefined) return { data: body?.game_data };
  if (typeof encoded !== 'string' || body.game_data !== undefined) {
    return { status: 400, error: 'Expected one game data format' };
  }
  try {
    const bytes = gunzipSync(Buffer.from(encoded, 'base64'), { maxOutputLength: MAX_GAME_DATA_BYTES });
    return { data: JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)) };
  } catch (error) {
    if (error.code === 'ERR_BUFFER_TOO_LARGE') {
      return { status: 413, error: 'Expanded game data too large' };
    }
    return { status: 400, error: 'Invalid compressed game data' };
  }
}
