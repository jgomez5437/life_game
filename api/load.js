import { sql } from '@vercel/postgres';
import { verifyAuth } from './_lib/verifyAuth.js';
import { checkRateLimit, checkPreAuthRateLimit } from './_lib/rateLimit.js';
import { getActivePurchases } from './_lib/purchasesDb.js';

import { sanitizeEntitlements, injectVerifiedPurchases, sanitizeAccountAchievements } from './_lib/validation.js';

export default async function handler(request, response) {
  if (typeof response.setHeader === 'function') {
    response.setHeader('Cache-Control', 'no-store');
  }

  if (request.method !== 'GET') {
    return response.status(405).json({ error: 'Method Not Allowed' });
  }

  if (!checkPreAuthRateLimit(request, response, 'load')) {
    return;
  }

  let authUserId;
  try {
    authUserId = await verifyAuth(request);
  } catch (error) {
    return response.status(401).json({ error: 'Unauthorized' });
  }

  // Enforce rate limiting: 60 loads / min per authenticated user
  if (!checkRateLimit(request, response, 'load', null, authUserId)) {
    return;
  }

  try {
    const result = await sql`
      SELECT * FROM users 
      WHERE auth0_id = ${authUserId}
      LIMIT 1;
    `;

    if (result.rows.length === 0) {
      return response.status(404).json({ error: 'User not found' });
    }

    const userData = result.rows[0];

    // Authoritative entitlement enforcement from user_purchases table
    const dbPurchases = await getActivePurchases(authUserId);

    if (userData.game_data) {
      sanitizeEntitlements(userData.game_data);
      injectVerifiedPurchases(userData.game_data, dbPurchases);
      if (userData.game_data.accountAchievements) {
        userData.game_data.accountAchievements = sanitizeAccountAchievements(userData.game_data.accountAchievements);
      }
    }

    return response.status(200).json(userData);

  } catch (error) {
    console.error('Load API Error:', error);
    return response.status(500).json({ error: 'Internal Server Error' });
  }
}