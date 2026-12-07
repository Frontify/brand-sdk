/* (c) Copyright Frontify Ltd., all rights reserved. */

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { findUncoveredContent } from './findUncoveredContent';
import { type DeclaredRichTextContent, type OpenRichTextDocument, type UncoveredContent } from './types';

type CoverageRow = {
    description: string;
    document: OpenRichTextDocument['blocks'];
    declared: DeclaredRichTextContent;
    uncovered: UncoveredContent[];
};

const ROWS_FOLDER = join(import.meta.dirname, 'testCases', 'e-coverage');
const JSON_SUFFIX = '.json';
const ROW_KEYS = ['declared', 'description', 'document', 'uncovered'];
const CONTENT_KINDS = ['block', 'inline', 'mark', 'attribute', 'text'];

const isRecord = (value: unknown): value is Record<string, unknown> => {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
};

const isStringArray = (value: unknown): value is string[] => {
    return Array.isArray(value) && value.every((item) => typeof item === 'string');
};

const isDeclaredBlock = (value: unknown): boolean => {
    return (
        isRecord(value) && (value.content === 'text' || value.content === 'blocks') && isStringArray(value.attributes)
    );
};

const isDeclared = (value: unknown): value is DeclaredRichTextContent => {
    return (
        isRecord(value) &&
        isRecord(value.blocks) &&
        Object.values(value.blocks).every(isDeclaredBlock) &&
        isStringArray(value.marks) &&
        isStringArray(value.inlines) &&
        isStringArray(value.blockAttributes)
    );
};

const isUncoveredEntry = (value: unknown): value is UncoveredContent => {
    return (
        isRecord(value) &&
        typeof value.kind === 'string' &&
        CONTENT_KINDS.includes(value.kind) &&
        (value.kind === 'text' || typeof value.name === 'string') &&
        Array.isArray(value.path) &&
        value.path.every((index) => typeof index === 'number')
    );
};

const isCoverageRow = (value: unknown): value is CoverageRow => {
    return (
        isRecord(value) &&
        Object.keys(value).sort().join() === ROW_KEYS.join() &&
        typeof value.description === 'string' &&
        Array.isArray(value.document) &&
        value.document.every((block) => isRecord(block) && typeof block.type === 'string') &&
        isDeclared(value.declared) &&
        Array.isArray(value.uncovered) &&
        value.uncovered.every(isUncoveredEntry)
    );
};

const readRow = (file: string): CoverageRow => {
    const row: unknown = JSON.parse(readFileSync(join(ROWS_FOLDER, file), 'utf8'));
    if (!isCoverageRow(row)) {
        throw new Error(`Bad coverage row: ${file}`);
    }

    return row;
};

const rows = readdirSync(ROWS_FOLDER, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith(JSON_SUFFIX))
    .map(readRow);

describe('findUncoveredContent', () => {
    it('should find the coverage rows', () => {
        expect(rows.length).toBeGreaterThan(0);
    });

    it.each(rows)('should $description', ({ document: blocks, declared, uncovered }) => {
        expect(findUncoveredContent({ version: 1, blocks }, declared)).toEqual(uncovered);
    });
});
