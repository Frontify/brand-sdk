/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it } from 'vitest';

import { convertLegacyRichText } from './convertLegacyRichText';
import { type ConvertLegacyRichTextResult } from './types';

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

const createNestedValue = (depth: number): string => {
    return `[${NESTED_OPEN.repeat(depth)}${LEAF}${NESTED_CLOSE.repeat(depth)}]`;
};

const createNestedLeafChildren = (depth: number): string => {
    return `[{"type":"p","children":[{"text":"Lorem","children":[${NESTED_OPEN.repeat(depth)}${LEAF}${NESTED_CLOSE.repeat(depth)}]}]}]`;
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

describe('convertLegacyRichText with hostile input', { timeout: SLOW_TEST_TIMEOUT_MS }, () => {
    it.each([
        { name: 'elements', value: createNestedValue(NESTING_OVER_LIMIT) },
        { name: 'the children of a text leaf', value: createNestedLeafChildren(NESTING_OVER_LIMIT) },
    ])('should refuse $name nested just over the limit without recursing', ({ value }) => {
        expect(convertLegacyRichText(value)).toEqual(LIMIT_EXCEEDED);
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

    it('should leave no link in any output', () => {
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

        expect(collectLinkHrefs(convertLegacyRichText(value).document)).toEqual([]);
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

    it('should refuse long texts whose parts would each carry marks and a colour in linear time', () => {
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
                JSON.stringify([{ type: 'p', children: [createLeaf(size), createLeaf(size), createLeaf(size)] }]),
            size: LINES_PER_LEAF,
        });

        expect(small).toEqual(LIMIT_EXCEEDED);
        expect(large).toEqual(LIMIT_EXCEEDED);
        expect(ratio).toBeLessThan(MAX_LINEAR_RATIO);
    });

    it('should keep a thousand-line text with marks and a colour exact', () => {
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
        const result = convertLegacyRichText(JSON.stringify([{ type: 'p', children: [leaf] }]));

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
