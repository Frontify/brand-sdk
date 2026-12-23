/* (c) Copyright Frontify Ltd., all rights reserved. */

const ALPHABET = '0123456789abcdefghij';
// The largest multiple of the alphabet length that fits in a byte. Bytes above it are skipped, so that every
// character is equally likely.
const UNBIASED_BYTE_LIMIT = 256 - (256 % ALPHABET.length);

/**
 * Returns a random string from a cryptographically secure source.
 */
export const generateRandomString = (length = 6): string => {
    let randomString = '';

    while (randomString.length < length) {
        for (const byte of crypto.getRandomValues(new Uint8Array(length))) {
            if (byte < UNBIASED_BYTE_LIMIT && randomString.length < length) {
                randomString += ALPHABET[byte % ALPHABET.length];
            }
        }
    }

    return randomString;
};
