import { verifyAuth } from './_lib/verifyAuth.js';
import { checkRateLimit, checkPreAuthRateLimit } from './_lib/rateLimit.js';
import { getActivePurchases } from './_lib/purchasesDb.js';

export default async function handler(request, response) {
  if (typeof response.setHeader === 'function') {
    response.setHeader('Cache-Control', 'no-store');
  }

  if (request.method !== 'GET') {
    return response.status(405).json({ error: 'Method Not Allowed' });
  }

  if (!checkPreAuthRateLimit(request, response, 'getPurchases')) {
    return;
  }

  let authUserId;
  try {
    authUserId = await verifyAuth(request);
  } catch (error) {
    return response.status(401).json({ error: 'Unauthorized' });
  }

  // Enforce rate limiting: 60 requests / min per user
  if (!checkRateLimit(request, response, 'getPurchases', null, authUserId)) {
    return;
  }

  try {
    const purchases = await getActivePurchases(authUserId);
    return response.status(200).json({ purchases });
  } catch (error) {
    console.error('Database Error in getPurchases:', error);
    return response.status(500).json({ error: 'Failed to load purchases' });
  }
}
