/**
 * Message frame encoding/decoding for audio transmission.
 * 
 * Frame format: <V><ID2><BODY><CK2>
 * - V: version char (literal "1")
 * - ID2: 2-char base36 message id (0-1295)
 * - BODY: message body (up to MAX_BODY chars)
 * - CK2: 2-char base36 checksum (sum of char codes mod 1296)
 * 
 * The checksum guards against cut or merged messages that evade ggwave's error correction.
 */

export const MAX_PAYLOAD = 140; // ggwave default payload limit
export const MAX_BODY = MAX_PAYLOAD - 5; // 1 version + 2 id + 2 checksum

const VERSION = '1';
const BASE36_RADIX = 36;
const CHECKSUM_MOD = 1296; // 36^2

/**
 * Encode a message into a frame.
 * @param id - Message ID (0-1295)
 * @param body - Message body (up to MAX_BODY chars)
 * @returns Encoded frame string
 * @throws Error if body is too long
 */
export function encode(id: number, body: string): string {
  if (body.length > MAX_BODY) {
    throw new Error(`Body too long: ${body.length} > ${MAX_BODY}`);
  }
  
  if (id < 0 || id >= CHECKSUM_MOD) {
    throw new Error(`Invalid id: ${id} (must be 0-${CHECKSUM_MOD - 1})`);
  }

  const idStr = id.toString(BASE36_RADIX).toUpperCase().padStart(2, '0');
  const frameWithoutChecksum = VERSION + idStr + body;
  
  // Calculate checksum: sum of all char codes mod 1296
  let checksum = 0;
  for (let i = 0; i < frameWithoutChecksum.length; i++) {
    checksum = (checksum + frameWithoutChecksum.charCodeAt(i)) % CHECKSUM_MOD;
  }
  
  const checksumStr = checksum.toString(BASE36_RADIX).toUpperCase().padStart(2, '0');
  
  return frameWithoutChecksum + checksumStr;
}

/**
 * Decode a frame into message ID and body.
 * @param frame - Encoded frame string
 * @returns Object with id and body, or null if invalid
 */
export function decode(frame: string): { id: number; body: string } | null {
  // Minimum frame: V(1) + ID(2) + CK(2) = 5 chars
  if (frame.length < 5) {
    return null;
  }
  
  // Check version
  if (frame[0] !== VERSION) {
    return null;
  }
  
  // Extract parts
  const idStr = frame.slice(1, 3);
  const checksumStr = frame.slice(-2);
  const body = frame.slice(3, -2);
  
  // FIX #7: Validate that ID and checksum are uppercase base36 exactly
  if (!/^[0-9A-Z]{2}$/.test(idStr)) {
    return null;
  }
  if (!/^[0-9A-Z]{2}$/.test(checksumStr)) {
    return null;
  }
  
  // Parse ID
  const id = parseInt(idStr, BASE36_RADIX);
  if (isNaN(id) || id < 0 || id >= CHECKSUM_MOD) {
    return null;
  }
  
  // Verify checksum
  const frameWithoutChecksum = frame.slice(0, -2);
  let expectedChecksum = 0;
  for (let i = 0; i < frameWithoutChecksum.length; i++) {
    expectedChecksum = (expectedChecksum + frameWithoutChecksum.charCodeAt(i)) % CHECKSUM_MOD;
  }
  
  const receivedChecksum = parseInt(checksumStr, BASE36_RADIX);
  if (isNaN(receivedChecksum) || receivedChecksum !== expectedChecksum) {
    return null;
  }
  
  return { id, body };
}
