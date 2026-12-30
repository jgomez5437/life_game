// Keep the complete JSON request (including base64 and revision) bounded.
// Leave room for server metadata and purchases in the uncompressed load response.
export const MAX_SAVE_PAYLOAD_BYTES = 512 * 1024;
export const MAX_GAME_DATA_BYTES = 3 * 1024 * 1024;
