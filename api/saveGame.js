import { readSaveData } from './_lib/readSaveData.js';
import { randomUUID } from 'node:crypto';
import { sql } from '@vercel/postgres';
import { verifyAuth } from './_lib/verifyAuth.js';
import { checkRateLimit, checkPreAuthRateLimit } from './_lib/rateLimit.js';
import { getActivePurchases } from './_lib/purchasesDb.js';
import { isValidSlotId, hasDangerousKeys, isValidSnapshotsArray, isValidSlotsObject, sanitizeEntitlements, injectVerifiedPurchases, sanitizeAccountAchievements, mergeServerAchievements, checkPayloadSize, MAX_SAVE_PAYLOAD_BYTES } from './_lib/validation.js';

export { isValidSlotId, hasDangerousKeys, isValidSnapshotsArray, isValidSlotsObject, sanitizeEntitlements, injectVerifiedPurchases, sanitizeAccountAchievements, mergeServerAchievements, checkPayloadSize, MAX_SAVE_PAYLOAD_BYTES };

export default async function handler(request, response) {
  // 1. Only allow POST requests
  if (request.method !== 'POST') {
    return response.status(405).json({ error: 'Method Not Allowed' });
  }

  if (!checkPreAuthRateLimit(request, response, 'saveGame')) {
    return;
  }

  let authUserId;
  try {
    authUserId = await verifyAuth(request);
  } catch (error) {
    return response.status(401).json({ error: 'Unauthorized' });
  }

  // Enforce rate limiting: 60 saves / min per authenticated user
  if (!checkRateLimit(request, response, 'saveGame', null, authUserId)) {
    return;
  }

  try {
    // 2. Payload size guard: reject oversized requests (max 512 KB)
    const sizeCheck = checkPayloadSize(request);
    if (!sizeCheck.ok) {
      return response.status(413).json({
        error: `Payload too large: ${(sizeCheck.size / 1024).toFixed(0)} KB exceeds ${MAX_SAVE_PAYLOAD_BYTES / 1024} KB limit`
      });
    }

    // 3. Grab the data sent from the frontend
    const { email, slotId: bodySlotId } = request.body || {};
    // A different tab may have switched the Auth0 session since this save was queued.
    // Only the verified token selects the row. Reject a stale client instead of
    // writing the previous player's progress to the newly signed-in account.
    if (request.body?.auth0_id != null && request.body.auth0_id !== authUserId) {
      return response.status(409).json({ error: 'Account changed. Reload before saving.' });
    }
    const safeEmail = (typeof email === 'string' && email.length <= 254 && !/[\r\n]/.test(email)) ? email.trim() : null;

    // 3. Validation: Structure & prototype pollution checks
    const { data: game_data, status, error } = readSaveData(request.body);
    if (status) return response.status(status).json({ error });
    if (!game_data || typeof game_data !== 'object' || Array.isArray(game_data)) {
      return response.status(400).json({ error: 'Missing or invalid game_data: must be an object' });
    }

    if (hasDangerousKeys(game_data)) {
      return response.status(400).json({ error: 'Security validation failed: forbidden keys detected in payload' });
    }

    const slotId = bodySlotId ?? game_data._slotId ?? game_data.slotId ?? game_data.activeSlotId;
    if (slotId !== undefined && slotId !== null && !isValidSlotId(slotId)) {
      return response.status(400).json({ error: 'Invalid slotId' });
    }

    if (game_data.activeSlotId !== undefined && game_data.activeSlotId !== null && !isValidSlotId(game_data.activeSlotId)) {
      return response.status(400).json({ error: 'Invalid activeSlotId' });
    }

    if (game_data.slots !== undefined && !isValidSlotsObject(game_data.slots, 10, { skipDangerousKeysCheck: true })) {
      return response.status(400).json({ error: 'Invalid or oversized slots object' });
    }

    if (game_data.snapshots !== undefined && !isValidSnapshotsArray(game_data.snapshots, 10)) {
      return response.status(400).json({ error: 'Invalid or oversized snapshots array' });
    }

    // null is create-only (a confirmed 404). "legacy" is an existing row
    // written before revisions were introduced. Neither permits a blind upsert.
    const { baseRevision } = request.body;
    if (baseRevision === undefined) {
      return response.status(428).json({ error: 'Reload the game before saving.' });
    }
    if (baseRevision !== null && (typeof baseRevision !== 'string' || !baseRevision || baseRevision.length > 64)) {
      return response.status(400).json({ error: 'Invalid save revision' });
    }

    // 4. Entitlement enforcement: strip client-sent purchases and replace
    //    with DB-authoritative active entitlements from user_purchases table.
    //    This prevents players from self-granting paid features via DevTools.
    sanitizeEntitlements(game_data);

    const verifiedPurchases = await getActivePurchases(authUserId);

    injectVerifiedPurchases(game_data, verifiedPurchases);

    // 4b. Account-wide achievements union merge: preserve existing server trophies
    let existingAchievements = {};
    try {
      const achResult = await sql`
        SELECT game_data->'accountAchievements' AS existing_achievements
        FROM users
        WHERE auth0_id = ${authUserId}
        LIMIT 1;
      `;
      if (achResult?.rows?.[0]?.existing_achievements) {
        existingAchievements = achResult.rows[0].existing_achievements;
      }
    } catch (achErr) {
      if (achErr?.code !== '42P01') {
        throw achErr;
      }
    }

    const incomingAchievementMaps = [
      game_data.accountAchievements,
      game_data.achievements
    ];
    if (game_data.slots && typeof game_data.slots === 'object' && !Array.isArray(game_data.slots)) {
      for (const slotKey of Object.keys(game_data.slots)) {
        const slotAch = game_data.slots[slotKey]?.data?.achievements;
        if (slotAch && typeof slotAch === 'object') {
          incomingAchievementMaps.push(slotAch);
        }
      }
    }
    game_data.accountAchievements = mergeServerAchievements(existingAchievements, ...incomingAchievementMaps);

    // Check and replace atomically, including the achievement merge above.
    // A competing write changes the revision and invalidates this entire save.
    const revision = randomUUID();
    game_data._saveRevision = revision;
    const result = baseRevision === null
      ? await sql`
          INSERT INTO users (auth0_id, email, game_data, last_played_at)
          VALUES (${authUserId}, ${safeEmail}, ${game_data}, NOW())
          ON CONFLICT (auth0_id) DO NOTHING
          RETURNING auth0_id
        `
      : await sql`
          UPDATE users SET game_data = ${game_data}, last_played_at = NOW()
          WHERE auth0_id = ${authUserId}
            AND COALESCE(game_data->>'_saveRevision', 'legacy') = ${baseRevision}
          RETURNING auth0_id
        `;
    if (!result.rows.length) {
      return response.status(409).json({ error: 'Save changed on another device. Reload before saving.' });
    }
    return response.status(200).json({ message: 'Game Saved Successfully', revision });

  } catch (error) {
    console.error('Database Error:', error);
    return response.status(500).json({ error: 'Internal Server Error' });
  }
}
