/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it, vi } from 'vitest';

import { convertLegacyRichText } from './convertLegacyRichText';
import { isSafeHref } from './link';
import { toLegacyRichText } from './toLegacyRichText';
import { type ConvertLegacyRichTextResult, type ToLegacyRichTextResult } from './types';

const BYTES_PER_MEBIBYTE = 1024 * 1024;
const OVER_LIMIT_MEBIBYTES = 6;
const NESTING_OVER_LIMIT = 70;
const NESTING_SIZE = 25_000;
const NODES_OVER_LIMIT = 60_000;
const TEXT_LENGTH_OVER_LIMIT = 1_000_001;
const LINE_BREAKS = 249_999;
const SCALE_FACTOR = 4;
/** Linear work gives a ratio of about SCALE_FACTOR, quadratic work about its square. */
const MAX_LINEAR_RATIO = 8;
const RUNS_PER_SIZE = 3;
const MIN_MEASURED_MILLISECONDS = 1;
const SLOW_TEST_TIMEOUT_MS = 30_000;
const MICROSECONDS_PER_MILLISECOND = 1000;
const NESTED_OPEN = '{"type":"p","children":[';
const NESTED_CLOSE = ']}';
const LEAF = '{"text":"Lorem"}';
const MARK_NESTING = 50_000;
const COLOR_DIGITS = 1_000_000;
const LINES_PER_LEAF = 125_000;
const LINE_COUNT = 1000;
const MANY_MARKS = 5000;
const KEYS_PER_LEAF = 6_000;
const REPEATED_PARTS = 125_000;
const LARGE_MARK_LENGTH = 1000;
const MAX_CHECK_LEVEL = 64;
const CHECK_LEVELS_FAR_OVER_LIMIT = 12_500;

const LIMIT_EXCEEDED: ConvertLegacyRichTextResult = {
    outcome: 'unsupported',
    document: null,
    diagnostics: [{ code: 'limit-exceeded', path: [] }],
};

type ScalingOptions = {
    createValue: (size: number) => string;
    size: number;
};

type CpuMeasurement<TResult> = { result: TResult; cpuMilliseconds: number };

type ScalingResult = {
    small: ConvertLegacyRichTextResult;
    large: ConvertLegacyRichTextResult;
    ratio: number;
};

type WriteScalingOptions = {
    createDocument: (size: number) => Parameters<typeof toLegacyRichText>[0];
    size: number;
};

type WriteScalingResult = {
    small: ToLegacyRichTextResult;
    large: ToLegacyRichTextResult;
    ratio: number;
};

const createNestedValue = (depth: number): string => {
    return `[${NESTED_OPEN.repeat(depth)}${LEAF}${NESTED_CLOSE.repeat(depth)}]`;
};

const createNestedArray = (depth: number): unknown[] => {
    let nested: unknown[] = [];
    for (let level = 0; level < depth; level++) {
        nested = [nested];
    }

    return nested;
};

const createCheckItems = (levels: number): string => {
    const items = Array.from({ length: levels }, (_, index) => ({
        type: 'checkbox-item',
        indent: index,
        children: [{ text: 'a' }],
    }));

    return JSON.stringify(items);
};

const collectLinkHrefs = (document: unknown): unknown[] => {
    const hrefs: unknown[] = [];
    const pending: unknown[] = [document];

    while (pending.length > 0) {
        const current = pending.pop();
        if (typeof current !== 'object' || current === null) {
            continue;
        }

        for (const key of Object.keys(current)) {
            const child: unknown = Reflect.get(current, key);
            if (key === 'link' && typeof child === 'object' && child !== null && 'href' in child) {
                hrefs.push(child.href);
            }

            pending.push(child);
        }
    }

    return hrefs;
};

/** Measures the CPU time of this process, so other processes on a loaded machine do not decide the result. */
const measureCpu = <TResult>(run: () => TResult): CpuMeasurement<TResult> => {
    const start = process.cpuUsage();
    const result = run();
    const { user, system } = process.cpuUsage(start);

    return { result, cpuMilliseconds: (user + system) / MICROSECONDS_PER_MILLISECOND };
};

/** Converts the value RUNS_PER_SIZE times and keeps the fastest run, so the first run only warms up the JIT. */
const measureFastest = (value: string): CpuMeasurement<ConvertLegacyRichTextResult> => {
    let fastest = measureCpu(() => convertLegacyRichText(value));

    for (let run = 1; run < RUNS_PER_SIZE; run++) {
        const current = measureCpu(() => convertLegacyRichText(value));
        if (current.cpuMilliseconds < fastest.cpuMilliseconds) {
            fastest = current;
        }
    }

    return fastest;
};

const measureScaling = ({ createValue, size }: ScalingOptions): ScalingResult => {
    const smallValue = createValue(size);
    const largeValue = createValue(size * SCALE_FACTOR);

    const small = measureFastest(smallValue);
    const large = measureFastest(largeValue);

    return {
        small: small.result,
        large: large.result,
        ratio: large.cpuMilliseconds / Math.max(small.cpuMilliseconds, MIN_MEASURED_MILLISECONDS),
    };
};

/** Writes the document RUNS_PER_SIZE times and keeps the fastest run, so the first run only warms up the JIT. */
const measureFastestWrite = (
    document: Parameters<typeof toLegacyRichText>[0],
): CpuMeasurement<ToLegacyRichTextResult> => {
    let fastest = measureCpu(() => toLegacyRichText(document));

    for (let run = 1; run < RUNS_PER_SIZE; run++) {
        const current = measureCpu(() => toLegacyRichText(document));
        if (current.cpuMilliseconds < fastest.cpuMilliseconds) {
            fastest = current;
        }
    }

    return fastest;
};

const measureWriteScaling = ({ createDocument, size }: WriteScalingOptions): WriteScalingResult => {
    const smallDocument = createDocument(size);
    const largeDocument = createDocument(size * SCALE_FACTOR);

    const small = measureFastestWrite(smallDocument);
    const large = measureFastestWrite(largeDocument);

    return {
        small: small.result,
        large: large.result,
        ratio: large.cpuMilliseconds / Math.max(small.cpuMilliseconds, MIN_MEASURED_MILLISECONDS),
    };
};

describe('convertLegacyRichText with hostile input', { timeout: SLOW_TEST_TIMEOUT_MS }, () => {
    it('should refuse a tree nested just over the limit without recursing', () => {
        expect(convertLegacyRichText(createNestedValue(NESTING_OVER_LIMIT))).toEqual(LIMIT_EXCEEDED);
    });

    it('should refuse a tree nested far over the limit in linear time', () => {
        const { small, large, ratio } = measureScaling({ createValue: createNestedValue, size: NESTING_SIZE });

        expect(small).toEqual(LIMIT_EXCEEDED);
        expect(large).toEqual(LIMIT_EXCEEDED);
        expect(ratio).toBeLessThan(MAX_LINEAR_RATIO);
    });

    it('should refuse a tree with more nodes than the limit in linear time', () => {
        const { small, large, ratio } = measureScaling({
            createValue: (size) => `[${Array.from({ length: size }, () => LEAF).join(',')}]`,
            size: NODES_OVER_LIMIT,
        });

        expect(small.outcome).toBe('unsupported');
        expect(small.diagnostics).toEqual(LIMIT_EXCEEDED.diagnostics);
        expect(large.outcome).toBe('unsupported');
        expect(large.diagnostics).toEqual(LIMIT_EXCEEDED.diagnostics);
        expect(ratio).toBeLessThan(MAX_LINEAR_RATIO);
    });

    it('should refuse a text leaf longer than the limit in linear time', () => {
        const { small, large, ratio } = measureScaling({
            createValue: (size) => JSON.stringify([{ type: 'p', children: [{ text: 'a'.repeat(size) }] }]),
            size: TEXT_LENGTH_OVER_LIMIT,
        });

        expect(small.outcome).toBe('unsupported');
        expect(large.outcome).toBe('unsupported');
        expect(ratio).toBeLessThan(MAX_LINEAR_RATIO);
    });

    it('should refuse a string over 5 MiB in linear time', () => {
        const { small, large, ratio } = measureScaling({
            createValue: (size) => 'x'.repeat(size),
            size: OVER_LIMIT_MEBIBYTES * BYTES_PER_MEBIBYTE,
        });

        expect(small).toEqual(LIMIT_EXCEEDED);
        expect(large).toEqual(LIMIT_EXCEEDED);
        expect(ratio).toBeLessThan(MAX_LINEAR_RATIO);
    });

    it('should convert a text leaf with a million line breaks in linear time', () => {
        const { small, large, ratio } = measureScaling({
            createValue: (size) => JSON.stringify([{ type: 'p', children: [{ text: '\n'.repeat(size) }] }]),
            size: LINE_BREAKS,
        });

        expect(small.outcome).toBe('exact');
        expect(large.outcome).toBe('exact');
        expect(ratio).toBeLessThan(MAX_LINEAR_RATIO);
    });

    it.each([
        'javascript:alert(1)',
        'JAVASCRIPT:alert(1)',
        'data:text/html,<script>alert(1)</script>',
        'vbscript:msgbox(1)',
        'java\tscript:alert(1)',
        'https://user:secret@example.com/path',
        'http://user@example.com',
        '/path"onmouseover="alert(1)',
        '/path<script>alert(1)',
        '/path>',
    ])('should drop the unsafe href %j and report the link', (url) => {
        const value = JSON.stringify([
            {
                type: 'p',
                children: [
                    { type: 'a', url, children: [{ text: 'Anchor' }] },
                    { type: 'button', url, buttonStyle: 'primary', children: [{ text: 'Button' }] },
                    {
                        type: 'a',
                        url: '/safe',
                        chosenLink: { searchResult: { link: url } },
                        children: [{ text: 'Chosen' }],
                    },
                ],
            },
        ]);
        const result = convertLegacyRichText(value);

        expect(result.outcome).toBe('requires-review');
        expect(result.diagnostics).toEqual([
            { code: 'link-unsafe', path: [0, 0] },
            { code: 'link-unsafe', path: [0, 1] },
            { code: 'link-unsafe', path: [0, 2] },
        ]);
        expect(collectLinkHrefs(result.document)).toEqual([]);
    });

    it('should leave no link in any output whose href fails the safety check', () => {
        const value = JSON.stringify([
            {
                type: 'p',
                children: [
                    { type: 'a', url: 'https://example.com', children: [{ text: 'Safe' }] },
                    { type: 'a', url: 'javascript:alert(1)', children: [{ text: 'Unsafe' }] },
                    { text: 'Leaf', link: { href: 'javascript:alert(1)' } },
                ],
            },
        ]);
        const hrefs = collectLinkHrefs(convertLegacyRichText(value).document);

        expect(hrefs).toEqual(['https://example.com']);
        for (const href of hrefs) {
            expect(isSafeHref(href)).toBe(true);
        }
    });

    it.each(['__proto__', 'constructor', 'prototype', 'toString'])(
        'should keep the key %s as plain data and leave prototypes untouched',
        (key) => {
            const value = `[{"type":"p","${key}":{"polluted":true},"children":[{"text":"Lorem","${key}":{"polluted":true}}]}]`;
            const result = convertLegacyRichText(value);
            const block = result.document?.blocks[0];

            expect(result.outcome).toBe('requires-review');
            expect(result.diagnostics).toEqual([
                { code: 'unknown-property', path: [0] },
                { code: 'unknown-property', path: [0, 0] },
            ]);
            expect(block).toBeDefined();
            expect(Object.getPrototypeOf(block)).toBe(Object.prototype);
            expect(Object.keys(block ?? {})).toContain(key);
            expect(Reflect.get({}, 'polluted')).toBeUndefined();
        },
    );

    it('should keep a __proto__ key inside an unknown element as plain data', () => {
        const value = '[{"type":"emoji","__proto__":{"polluted":true},"children":[{"text":""}]}]';
        const block = convertLegacyRichText(value).document?.blocks[0];

        expect(Object.getPrototypeOf(block)).toBe(Object.prototype);
        expect(Object.keys(block ?? {})).toEqual(['type', '__proto__', 'children']);
        expect(Reflect.get({}, 'polluted')).toBeUndefined();
    });

    it.each([
        { name: 'a number', value: '[1]', path: [0] },
        { name: 'a string', value: '["Lorem"]', path: [0] },
        { name: 'null', value: '[null]', path: [0] },
        { name: 'a boolean', value: '[true]', path: [0] },
        { name: 'a nested list', value: '[[]]', path: [0] },
        { name: 'an object without a type', value: '[{"children":[]}]', path: [0] },
        { name: 'an element without children', value: '[{"type":"p"}]', path: [0] },
        { name: 'an element whose children are not a list', value: '[{"type":"p","children":{}}]', path: [0] },
        { name: 'an element whose type is not a string', value: '[{"type":1,"children":[]}]', path: [0] },
        { name: 'a nested number', value: '[{"type":"p","children":[1]}]', path: [0, 0] },
        { name: 'text that is not a string', value: '[{"type":"p","children":[{"text":5}]}]', path: [0, 0] },
        { name: 'text that is null', value: '[{"type":"p","children":[{"text":null}]}]', path: [0, 0] },
        { name: 'a later bad node', value: '[{"text":"a"},{"text":"b"},{"text":{}}]', path: [2] },
    ])('should report $name as an invalid node at its path', ({ value, path }) => {
        expect(convertLegacyRichText(value)).toEqual({
            outcome: 'invalid',
            document: null,
            diagnostics: [{ code: 'invalid-node', path }],
        });
    });

    it.each(['{', '[', '[1,', 'undefined', '\u0000', '\uD800', '<'])('should not throw on the string %j', (value) => {
        expect(() => convertLegacyRichText(value)).not.toThrow();
    });

    it('should convert a deeply nested property value without recursing in linear time', () => {
        const { small, large, ratio } = measureScaling({
            createValue: (size) => {
                const deep = `${'['.repeat(size)}${']'.repeat(size)}`;

                return `[{"type":"p","extra":${deep},"children":[{"text":"Lorem"}]}]`;
            },
            size: NESTING_SIZE,
        });

        expect(small.outcome).toBe('requires-review');
        expect(large.outcome).toBe('requires-review');
        expect(ratio).toBeLessThan(MAX_LINEAR_RATIO);
    });

    it('should compare deeply nested undeclared marks of adjacent leaves without recursing in linear time', () => {
        const { small, large, ratio } = measureScaling({
            createValue: (size) => {
                const deep = `${'['.repeat(size)}${']'.repeat(size)}`;

                return `[{"type":"p","children":[{"text":"a","x":${deep}},{"text":"b","x":${deep}}]}]`;
            },
            size: MARK_NESTING,
        });

        expect(small.outcome).toBe('requires-review');
        expect(Reflect.get(small.document?.blocks[0] ?? {}, 'children')).toHaveLength(1);
        expect(large.outcome).toBe('requires-review');
        expect(Reflect.get(large.document?.blocks[0] ?? {}, 'children')).toHaveLength(1);
        expect(ratio).toBeLessThan(MAX_LINEAR_RATIO);
    });

    it('should refuse a leaf whose many line parts would each copy a large unknown mark in linear time', () => {
        const mark = Array.from({ length: LARGE_MARK_LENGTH }, (_, index) => index);
        const { small, large, ratio } = measureScaling({
            createValue: (size) => JSON.stringify([{ type: 'p', children: [{ text: 'a\n'.repeat(size), x: mark }] }]),
            size: REPEATED_PARTS,
        });

        expect(small).toEqual(LIMIT_EXCEEDED);
        expect(large).toEqual(LIMIT_EXCEEDED);
        expect(ratio).toBeLessThan(MAX_LINEAR_RATIO);
    });

    it('should refuse a leaf whose many line parts would each copy many small unknown marks in linear time', () => {
        const { small, large, ratio } = measureScaling({
            createValue: (size) => {
                const leaf: Record<string, unknown> = { text: 'a\n'.repeat(size) };
                for (let index = 0; index < MANY_MARKS; index++) {
                    leaf[`mark${index}`] = index;
                }

                return JSON.stringify([{ type: 'p', children: [leaf] }]);
            },
            size: REPEATED_PARTS,
        });

        expect(small.outcome).toBe('unsupported');
        expect(large.outcome).toBe('unsupported');
        expect(ratio).toBeLessThan(MAX_LINEAR_RATIO);
    });

    it('should compare the key sets of adjacent leaves with many unknown marks in linear time', () => {
        const createLeaf = (text: string, keys: number): Record<string, unknown> => {
            const leaf: Record<string, unknown> = { text };
            for (let index = 0; index < keys; index++) {
                leaf[`mark${index}`] = 1;
            }

            return leaf;
        };
        const { small, large, ratio } = measureScaling({
            createValue: (size) =>
                JSON.stringify([{ type: 'p', children: [createLeaf('a', size), createLeaf('b', size)] }]),
            size: KEYS_PER_LEAF,
        });

        expect(small.outcome).toBe('requires-review');
        expect(Reflect.get(small.document?.blocks[0] ?? {}, 'children')).toHaveLength(1);
        expect(large.outcome).toBe('requires-review');
        expect(Reflect.get(large.document?.blocks[0] ?? {}, 'children')).toHaveLength(1);
        expect(ratio).toBeLessThan(MAX_LINEAR_RATIO);
    });

    it('should refuse long texts whose parts would each carry marks, a colour and a link in linear time', () => {
        const createLeaf = (lines: number): Record<string, unknown> => ({
            text: 'a\n'.repeat(lines),
            bold: true,
            italic: true,
            underline: true,
            strikethrough: true,
            code: true,
            subscript: true,
            color: 'rgb(255, 0, 0)',
        });
        const { small, large, ratio } = measureScaling({
            createValue: (size) =>
                JSON.stringify([
                    {
                        type: 'p',
                        children: [
                            {
                                type: 'a',
                                url: '/page',
                                children: [createLeaf(size), createLeaf(size), createLeaf(size)],
                            },
                        ],
                    },
                ]),
            size: LINES_PER_LEAF,
        });

        expect(small).toEqual(LIMIT_EXCEEDED);
        expect(large).toEqual(LIMIT_EXCEEDED);
        expect(ratio).toBeLessThan(MAX_LINEAR_RATIO);
    });

    it('should keep a thousand-line text with marks, a colour and a link exact', () => {
        const leaf = {
            text: 'a\n'.repeat(LINE_COUNT),
            bold: true,
            italic: true,
            underline: true,
            strikethrough: true,
            code: true,
            subscript: true,
            color: 'rgb(255, 0, 0)',
        };
        const result = convertLegacyRichText(
            JSON.stringify([{ type: 'p', children: [{ type: 'a', url: '/page', children: [leaf] }] }]),
        );

        expect(result.outcome).toBe('exact');
    });

    it('should refuse a long unparsable colour without backtracking in linear time', () => {
        const { small, large, ratio } = measureScaling({
            createValue: (size) => {
                const color = `rgba(0,0,0,${'1'.repeat(size)}x`;

                return JSON.stringify([{ type: 'p', children: [{ text: 'Lorem', color }] }]);
            },
            size: COLOR_DIGITS,
        });

        expect(small.diagnostics).toEqual([{ code: 'color-unparsed', path: [0, 0] }]);
        expect(large.diagnostics).toEqual([{ code: 'color-unparsed', path: [0, 0] }]);
        expect(ratio).toBeLessThan(MAX_LINEAR_RATIO);
    });

    it('should refuse check items nested just over the limit', () => {
        expect(convertLegacyRichText(createCheckItems(MAX_CHECK_LEVEL + 1))).toEqual(LIMIT_EXCEEDED);
    });

    it('should refuse check items nested far over the limit in linear time', () => {
        const { small, large, ratio } = measureScaling({
            createValue: createCheckItems,
            size: CHECK_LEVELS_FAR_OVER_LIMIT,
        });

        expect(small).toEqual(LIMIT_EXCEEDED);
        expect(large).toEqual(LIMIT_EXCEEDED);
        expect(ratio).toBeLessThan(MAX_LINEAR_RATIO);
    });

    it('should still convert check items nested as deep as the limit', () => {
        expect(convertLegacyRichText(createCheckItems(MAX_CHECK_LEVEL)).outcome).toBe('exact');
    });
});

describe('toLegacyRichText with hostile input', { timeout: SLOW_TEST_TIMEOUT_MS }, () => {
    it('should compare deeply nested undeclared marks of adjacent leaves without recursing in linear time', () => {
        const { small, large, ratio } = measureWriteScaling({
            createDocument: (depth) => ({
                version: 1,
                blocks: [
                    {
                        type: 'paragraph',
                        children: [
                            { text: 'a', x: createNestedArray(depth) },
                            { text: 'b', x: createNestedArray(depth) },
                        ],
                    },
                ],
            }),
            size: MARK_NESTING,
        });

        expect(small.outcome).toBe('exact');
        expect(large).toMatchObject({ outcome: 'exact', value: [{ children: [expect.any(Object)] }] });
        expect(ratio).toBeLessThan(MAX_LINEAR_RATIO);
    });

    it('should not write a long unparsable font colour, without backtracking, in linear time', () => {
        const { small, large, ratio } = measureWriteScaling({
            createDocument: (digits) => ({
                version: 1,
                blocks: [
                    {
                        type: 'paragraph',
                        children: [{ text: 'a', fontColor: { color: `rgba(0,0,0,${'1'.repeat(digits)}x` } }],
                    },
                ],
            }),
            size: COLOR_DIGITS,
        });

        expect(small.outcome).toBe('lossy');
        expect(large.outcome).toBe('lossy');
        expect(ratio).toBeLessThan(MAX_LINEAR_RATIO);
    });

    it('should not write a link whose href fails the safety check', () => {
        const result = toLegacyRichText({
            version: 1,
            blocks: [{ type: 'paragraph', children: [{ text: 'Click', link: { href: 'javascript:alert(1)' } }] }],
        });

        expect(result).toEqual({
            outcome: 'lossy',
            value: [{ type: 'p', children: [{ text: 'Click' }] }],
            diagnostics: [{ code: 'lost-mark', path: [0, 0] }],
        });
    });

    it.each([null, 42, 'text', true, {}, { version: 1 }, { version: 1, blocks: 'text' }])(
        'should refuse the document %j that is not an object with blocks without throwing',
        (document) => {
            const result: unknown = Reflect.apply(toLegacyRichText, undefined, [document]);

            expect(result).toEqual({ outcome: 'not-reversible', diagnostics: [{ code: 'lost-document', path: [] }] });
        },
    );
});

describe('isSafeHref with hostile input', () => {
    it('should read credentials from the authority without URL.canParse', () => {
        vi.spyOn(URL, 'canParse').mockImplementation(() => {
            throw new Error('URL.canParse is unavailable');
        });

        expect(isSafeHref('https://user:secret@example.com/path')).toBe(false);
        expect(isSafeHref('https:user@example.com')).toBe(false);
        expect(isSafeHref('https:/\\user@example.com')).toBe(false);
        expect(isSafeHref('https://example.com/path?next=a@b#c@d')).toBe(true);
    });
});
