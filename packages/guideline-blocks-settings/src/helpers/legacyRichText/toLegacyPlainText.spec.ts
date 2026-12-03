/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it, vi } from 'vitest';

import { toLegacyPlainText } from './toLegacyPlainText';
import { type MentionText, type ToLegacyPlainTextResult } from './types';

const BYTES_PER_MEBIBYTE = 1024 * 1024;
const OVER_LIMIT_MEBIBYTES = 6;
const NESTING_FAR_OVER_LIMIT = 100_000;
const NESTED_OPEN = '{"type":"p","children":[';
const NESTED_CLOSE = ']}';
const NODES_OVER_LIMIT = 50_001;
const SLOW_TEST_TIMEOUT_MS = 30_000;

const mentionText: MentionText = (kind, id) => `${kind ?? 'person'}:${id}`;

const read = (tree: unknown): ToLegacyPlainTextResult => {
    return toLegacyPlainText(JSON.stringify(tree), { mentionText });
};

const text = (value: string): ToLegacyPlainTextResult => {
    return { status: 'text', text: value };
};

describe('toLegacyPlainText', () => {
    it('should pass the id of a mention as a string', () => {
        const received = vi.fn<MentionText>(() => '@');

        toLegacyPlainText(JSON.stringify([{ type: 'mention', category: 'user', id: 7, children: [{ text: '' }] }]), {
            mentionText: received,
        });

        expect(received).toHaveBeenCalledExactlyOnceWith(undefined, '7');
    });

    it(
        'should read an array over 5 MiB that the converter refuses',
        () => {
            const longText = 'a'.repeat(OVER_LIMIT_MEBIBYTES * BYTES_PER_MEBIBYTE);

            expect(read([{ type: 'p', children: [{ text: longText }] }])).toEqual(text(longText));
        },
        SLOW_TEST_TIMEOUT_MS,
    );

    it('should read 100,000 nesting levels, which proves no depth cap and no recursion', () => {
        const nested = `[${NESTED_OPEN.repeat(NESTING_FAR_OVER_LIMIT)}{"text":"x"}${NESTED_CLOSE.repeat(NESTING_FAR_OVER_LIMIT)}]`;

        expect(toLegacyPlainText(nested, { mentionText })).toEqual(text('x'));
    });

    it('should read a tree of more nodes than the converter allows', () => {
        const leaves = Array.from({ length: NODES_OVER_LIMIT }, () => ({ text: 'a' }));

        expect(read(leaves)).toEqual(text('a'.repeat(NODES_OVER_LIMIT)));
    });
});
