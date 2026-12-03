/* (c) Copyright Frontify Ltd., all rights reserved. */

/// <reference types="vite/client" />

import {
    type ConvertLegacyRichTextResult,
    type LegacyRichTextDiagnostic,
    type LegacyRichTextTree,
    type MentionLookup,
    type ToLegacyPlainTextResult,
    type ToLegacyRichTextOptions,
    type ToLegacyRichTextResult,
} from './types';

const JSON_MODULES = import.meta.glob('./testCases/**/*.json', { eager: true, import: 'default' });
const CENSUS_PATH = './testCases/census.json';
const CASE_PATH_PATTERN = /^\.\/testCases\/([^/]+)\/([^/]+)\/([^/]+)\.json$/;

const ROW_TAGS = ['a-read-core', 'b-read-inline', 'c-write'] as const;
const PROOF_TAG = 'd-proofs';
const PROOF_KINDS = ['rollback', 'editor-probe'] as const;
const REVIEWED_OUTCOMES = ['requires-review', 'unsupported', 'invalid'] as const;
const REFUSED_OUTCOMES = ['unsupported', 'invalid'] as const;
const CONVERT_OUTCOMES = ['exact', ...REVIEWED_OUTCOMES] as const;
const TO_LEGACY_OUTCOMES = ['exact', 'lossy'] as const;
const CENSUS_LISTS = ['comments', 'theme'] as const;
const CENSUS_TREATMENTS = ['identity', 'normalised', 'approved-fallback'] as const;
const NORMALISATIONS = ['inline-edge-padding', 'text-style-p-leaf-merge', 'text-style-block-leaf-drop'] as const;

const ROW_KEYS = [
    'description',
    'legacy',
    'noValue',
    'mentions',
    'outcome',
    'document',
    'diagnostics',
    'plainText',
    'storedDocument',
    'columns',
    'written',
    'writeDiagnostics',
];
const WRITE_ONLY_KEYS = ['storedDocument', 'columns', 'writeDiagnostics'];
const READ_ONLY_KEYS = ['mentions', 'outcome', 'diagnostics', 'plainText'];
const MENTION_ANSWER_KEYS = ['username', 'name'];
const CENSUS_ENTRY_KEYS = ['feature', 'row', 'treatment'];
const NORMALISED_ENTRY_KEYS = [...CENSUS_ENTRY_KEYS, 'normalisation'];
const APPROVED_FALLBACK_ENTRY_KEYS = [...CENSUS_ENTRY_KEYS, 'reason'];
const ROLLBACK_KEYS = ['description', 'stored', 'convertOutcome', 'toLegacyOutcome', 'mentionedUserIds'];
const ROLLBACK_PROBE_KEYS = ['description', 'stored'];

export type RowTag = (typeof ROW_TAGS)[number];
export type Normalisation = (typeof NORMALISATIONS)[number];
export type CensusList = (typeof CENSUS_LISTS)[number];
type ProofKind = (typeof PROOF_KINDS)[number];

type ConvertOutcome = ConvertLegacyRichTextResult['outcome'];
type ToLegacyOutcome = ToLegacyRichTextResult['outcome'];
type CaseDiagnostic = LegacyRichTextDiagnostic<string>;
type StoredValue = string | null | LegacyRichTextTree;
type MentionAnswer = Omit<Extract<MentionLookup, { status: 'resolved' }>, 'status'>;

/** What the host passes to `convertLegacyRichText`: a stored value, or no value at all. */
export type ReadInput = { kind: 'stored'; legacy: StoredValue } | { kind: 'no-value' };

/** A stored legacy value and what `convertLegacyRichText` makes of it. */
export type ReadSide = {
    input: ReadInput;
    /** What the host's mention lookup answers, by mention id; an id not listed is unknown. Absent means no lookup. */
    mentions?: ReadonlyMap<string, MentionAnswer>;
    outcome: ConvertOutcome;
    /** The whole document, or null when the outcome refuses the value. */
    document: unknown;
    diagnostics: CaseDiagnostic[];
    /** What `toLegacyPlainText` reads from the stored value. Absent means the row does not check it. */
    plainText?: ToLegacyPlainTextResult;
};

/** A stored document and what `toLegacyRichText` makes of it. The stored document is any JSON, on purpose. */
export type WriteSide = {
    storedDocument: unknown;
    columns?: ToLegacyRichTextOptions['columns'];
    outcome: ToLegacyOutcome;
    written: LegacyRichTextTree;
    diagnostics: CaseDiagnostic[];
};

/** One rule of the converter: what it reads from a legacy value, what it writes back, or both. */
export type TestCaseRow =
    | { id: string; description: string; kind: 'read'; read: ReadSide }
    | { id: string; description: string; kind: 'write'; write: WriteSide }
    | { id: string; description: string; kind: 'read-and-write'; read: ReadSide; write: WriteSide };

type CensusEntryCommon = { list: CensusList; feature: string; row: string };

/** A feature of the production census and the row that covers it. */
export type CensusEntry = CensusEntryCommon &
    (
        | { treatment: 'identity' }
        | { treatment: 'normalised'; normalisation: Normalisation }
        | { treatment: 'approved-fallback'; reason: string }
    );

/** A comment tree the legacy editor must keep through a rollback. */
export type RollbackCase = {
    id: string;
    description: string;
    stored: LegacyRichTextTree;
    convertOutcome: ConvertOutcome;
    toLegacyOutcome: ToLegacyOutcome;
    mentionedUserIds: string[];
};

export type RollbackProbeCase = {
    id: string;
    description: string;
    stored: LegacyRichTextTree;
};

type CaseRecord = Record<string, unknown>;

type CaseFile = { id: string; folder: string; record: CaseRecord };

const isRecord = (value: unknown): value is CaseRecord => {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
};

const isOneOf = <TValue extends string>(values: readonly TValue[], candidate: unknown): candidate is TValue => {
    return values.some((value) => value === candidate);
};

const isTree = (value: unknown): value is LegacyRichTextTree => Array.isArray(value);

const isDiagnostic = (value: unknown): value is CaseDiagnostic => {
    return (
        isRecord(value) &&
        typeof value.code === 'string' &&
        Array.isArray(value.path) &&
        value.path.every((segment) => Number.isInteger(segment))
    );
};

const isStoredValue = (value: unknown): value is StoredValue => {
    return typeof value === 'string' || value === null || isTree(value);
};

const fail = (id: string, problem: string): never => {
    throw new Error(`Test case ${id}: ${problem}`);
};

const assertKnownKeys = (id: string, record: CaseRecord, allowedKeys: readonly string[]): void => {
    const unknownKeys = Object.keys(record).filter((key) => !allowedKeys.includes(key));
    if (unknownKeys.length > 0) {
        fail(id, `unknown keys ${unknownKeys.join(', ')}; allowed keys are ${allowedKeys.join(', ')}`);
    }
};

const assertAbsent = (id: string, record: CaseRecord, keys: readonly string[], reason: string): void => {
    const presentKeys = keys.filter((key) => key in record);
    if (presentKeys.length > 0) {
        fail(id, `${presentKeys.join(', ')} must be absent ${reason}`);
    }
};

const readText = (id: string, record: CaseRecord, key: string): string => {
    const value = record[key];
    if (typeof value !== 'string' || value === '') {
        return fail(id, `"${key}" must be a non-empty string`);
    }

    return value;
};

const readTree = (id: string, record: CaseRecord, key: string): LegacyRichTextTree => {
    const value = record[key];
    if (!isTree(value)) {
        return fail(id, `"${key}" must be a list`);
    }

    return value;
};

const readOneOf = <TValue extends string>(
    id: string,
    record: CaseRecord,
    key: string,
    values: readonly TValue[],
): TValue => {
    const value = record[key];
    if (!isOneOf(values, value)) {
        return fail(id, `"${key}" must be one of ${values.join(', ')}`);
    }

    return value;
};

const readTextList = (id: string, record: CaseRecord, key: string): string[] => {
    const value = record[key];
    if (!Array.isArray(value) || !value.every((entry) => typeof entry === 'string')) {
        return fail(id, `"${key}" must be a list of text`);
    }

    return value;
};

/** Reads diagnostics that a row leaves out when there are none, so a present list holds at least one. */
const readOptionalDiagnostics = (id: string, record: CaseRecord, key: string): CaseDiagnostic[] => {
    const value = record[key];
    if (value === undefined) {
        return [];
    }

    if (!Array.isArray(value) || value.length === 0 || !value.every(isDiagnostic)) {
        return fail(id, `"${key}" must be left out or list objects with a text "code" and a "path" of integers`);
    }

    return value;
};

const isMentionAnswer = (value: unknown): value is MentionAnswer => {
    return isRecord(value) && typeof value.username === 'string' && typeof value.name === 'string';
};

const readMentions = (id: string, record: CaseRecord): ReadonlyMap<string, MentionAnswer> | undefined => {
    const value = record.mentions;
    if (value === undefined) {
        return undefined;
    }

    if (!isRecord(value)) {
        return fail(id, '"mentions" must be an object of answers by mention id');
    }

    const mentions = new Map<string, MentionAnswer>();

    for (const [mentionId, answer] of Object.entries(value)) {
        const answerProblem = `"mentions" answer for ${mentionId} must have a text "username" and a text "name"`;
        if (!isRecord(answer)) {
            return fail(id, answerProblem);
        }

        assertKnownKeys(`${id} "mentions" answer for ${mentionId}`, answer, MENTION_ANSWER_KEYS);

        if (!isMentionAnswer(answer)) {
            return fail(id, answerProblem);
        }

        mentions.set(mentionId, { username: answer.username, name: answer.name });
    }

    return mentions;
};

const readInput = (id: string, record: CaseRecord): ReadInput => {
    if ('noValue' in record) {
        if (record.noValue !== true) {
            return fail(id, '"noValue" must be true');
        }

        assertAbsent(id, record, ['legacy'], 'beside "noValue"');

        return { kind: 'no-value' };
    }

    const legacy = record.legacy;
    if (!isStoredValue(legacy)) {
        return fail(id, '"legacy" must be a string, null or a list');
    }

    return { kind: 'stored', legacy };
};

/** A row leaves the outcome exact out, so a present outcome is one that is not exact. */
const readOutcome = (id: string, record: CaseRecord): ConvertOutcome => {
    if (!('outcome' in record)) {
        return 'exact';
    }

    return readOneOf(id, record, 'outcome', REVIEWED_OUTCOMES);
};

const wrapBlocks = (blocks: LegacyRichTextTree): unknown => ({ version: 1, blocks });

const readDocument = (id: string, record: CaseRecord, outcome: ConvertOutcome): unknown => {
    if (isOneOf(REFUSED_OUTCOMES, outcome)) {
        assertAbsent(id, record, ['document'], `for the outcome ${outcome}, which has no document`);

        return null;
    }

    return wrapBlocks(readTree(id, record, 'document'));
};

/** A row writes the text as a string and no legacy tree as null. */
const readPlainText = (id: string, record: CaseRecord): ToLegacyPlainTextResult | undefined => {
    const value = record.plainText;
    if (value === undefined) {
        return undefined;
    }

    if (value === null) {
        return { status: 'no-legacy-tree' };
    }

    if (typeof value !== 'string') {
        return fail(id, '"plainText" must be a string, or null for no legacy tree');
    }

    return { status: 'text', text: value };
};

const readReadSide = (id: string, record: CaseRecord): ReadSide => {
    const outcome = readOutcome(id, record);

    return {
        input: readInput(id, record),
        mentions: readMentions(id, record),
        outcome,
        document: readDocument(id, record, outcome),
        diagnostics: readOptionalDiagnostics(id, record, 'diagnostics'),
        plainText: readPlainText(id, record),
    };
};

const readColumns = (id: string, record: CaseRecord): number | undefined => {
    const value = record.columns;
    if (value === undefined) {
        return undefined;
    }

    if (typeof value !== 'number' || !Number.isInteger(value)) {
        return fail(id, '"columns" must be an integer');
    }

    return value;
};

/** A write-only row stores its input as the blocks of a document, or as any JSON when that is no document. */
const readStoredDocument = (id: string, record: CaseRecord): unknown => {
    if ('storedDocument' in record) {
        assertAbsent(id, record, ['document'], 'beside "storedDocument"');

        return record.storedDocument;
    }

    return wrapBlocks(readTree(id, record, 'document'));
};

const readWriteSide = (id: string, record: CaseRecord, storedDocument: unknown): WriteSide => {
    const diagnostics = readOptionalDiagnostics(id, record, 'writeDiagnostics');
    let outcome: ToLegacyOutcome = 'exact';
    if (diagnostics.length > 0) {
        outcome = 'lossy';
    }

    return {
        storedDocument,
        columns: readColumns(id, record),
        outcome,
        written: readTree(id, record, 'written'),
        diagnostics,
    };
};

const parseReadRow = (id: string, description: string, record: CaseRecord): TestCaseRow => {
    assertAbsent(id, record, ['storedDocument'], 'on a row with a read side, whose document is the write input');
    const read = readReadSide(id, record);
    if (!('written' in record)) {
        assertAbsent(id, record, WRITE_ONLY_KEYS, 'without "written"');

        return { id, description, kind: 'read', read };
    }

    if (read.document === null) {
        return fail(id, `"written" needs a document, and the outcome ${read.outcome} has none`);
    }

    return { id, description, kind: 'read-and-write', read, write: readWriteSide(id, record, read.document) };
};

export const parseRow = (id: string, record: CaseRecord): TestCaseRow => {
    assertKnownKeys(id, record, ROW_KEYS);
    const description = readText(id, record, 'description');
    if ('legacy' in record || 'noValue' in record) {
        return parseReadRow(id, description, record);
    }

    if (!('written' in record)) {
        return fail(id, 'a row needs a read side, "legacy" or "noValue", or a write side, "written"');
    }

    assertAbsent(id, record, READ_ONLY_KEYS, 'without a read side');

    return { id, description, kind: 'write', write: readWriteSide(id, record, readStoredDocument(id, record)) };
};

/** The read side of a row, if it has one. */
export const readSideOf = (row: TestCaseRow): ReadSide | undefined => {
    switch (row.kind) {
        case 'read':
        case 'read-and-write':
            return row.read;
        case 'write':
            return undefined;
    }
};

/** The write side of a row, if it has one. */
export const writeSideOf = (row: TestCaseRow): WriteSide | undefined => {
    switch (row.kind) {
        case 'write':
        case 'read-and-write':
            return row.write;
        case 'read':
            return undefined;
    }
};

const parseRollbackCase = (id: string, record: CaseRecord): RollbackCase => {
    assertKnownKeys(id, record, ROLLBACK_KEYS);

    return {
        id,
        description: readText(id, record, 'description'),
        stored: readTree(id, record, 'stored'),
        convertOutcome: readOneOf(id, record, 'convertOutcome', CONVERT_OUTCOMES),
        toLegacyOutcome: readOneOf(id, record, 'toLegacyOutcome', TO_LEGACY_OUTCOMES),
        mentionedUserIds: readTextList(id, record, 'mentionedUserIds'),
    };
};

const parseRollbackProbeCase = (id: string, record: CaseRecord): RollbackProbeCase => {
    assertKnownKeys(id, record, ROLLBACK_PROBE_KEYS);

    return {
        id,
        description: readText(id, record, 'description'),
        stored: readTree(id, record, 'stored'),
    };
};

const readCaseFiles = (): CaseFile[] => {
    const files = Object.entries(JSON_MODULES).sort(([first], [second]) => first.localeCompare(second));
    const caseFiles: CaseFile[] = [];

    for (const [path, content] of files) {
        if (path === CENSUS_PATH) {
            continue;
        }

        const match = CASE_PATH_PATTERN.exec(path);
        if (match === null || !(isOneOf(ROW_TAGS, match[1]) || match[1] === PROOF_TAG)) {
            throw new Error(`Test case file ${path} is not at testCases/<tag>/<rule>/<name>.json with a known tag`);
        }

        const id = `${match[1]}/${match[2]}/${match[3]}`;
        if (!isRecord(content)) {
            throw new Error(`Test case ${id}: the file must hold one JSON object`);
        }

        caseFiles.push({ id, folder: `${match[1]}/${match[2]}`, record: content });
    }

    return caseFiles;
};

const isRowFile = (caseFile: CaseFile): boolean => !caseFile.folder.startsWith(`${PROOF_TAG}/`);

const readProofCases = <TCase>(kind: ProofKind, parse: (id: string, record: CaseRecord) => TCase): TCase[] => {
    const proofFiles = readCaseFiles().filter((caseFile) => caseFile.folder === `${PROOF_TAG}/${kind}`);

    return proofFiles.map(({ id, record }) => parse(id, record));
};

/** Every row of the tags a, b and c. */
export const readRows = (): TestCaseRow[] => {
    return readCaseFiles()
        .filter(isRowFile)
        .map(({ id, record }) => parseRow(id, record));
};

export const readRowsOfTag = (tag: RowTag): TestCaseRow[] => {
    return readRows().filter((row) => row.id.startsWith(`${tag}/`));
};

/** The value as the host stores it: a list is stored as its JSON text, and no value stays undefined. */
export const toStoredValue = (input: ReadInput): string | null | undefined => {
    switch (input.kind) {
        case 'no-value':
            return undefined;
        case 'stored':
            if (Array.isArray(input.legacy)) {
                return JSON.stringify(input.legacy);
            }

            return input.legacy;
    }
};

export const parseCensusEntry = (list: CensusList, index: number, record: CaseRecord): CensusEntry => {
    const id = `census ${list} ${index}`;
    const common: CensusEntryCommon = {
        list,
        feature: readText(id, record, 'feature'),
        row: readText(id, record, 'row'),
    };
    const treatment = readOneOf(id, record, 'treatment', CENSUS_TREATMENTS);

    switch (treatment) {
        case 'identity':
            assertKnownKeys(id, record, CENSUS_ENTRY_KEYS);

            return { ...common, treatment };
        case 'normalised':
            assertKnownKeys(id, record, NORMALISED_ENTRY_KEYS);

            return { ...common, treatment, normalisation: readOneOf(id, record, 'normalisation', NORMALISATIONS) };
        case 'approved-fallback':
            assertKnownKeys(id, record, APPROVED_FALLBACK_ENTRY_KEYS);

            return { ...common, treatment, reason: readText(id, record, 'reason') };
    }
};

/** The census checklist: each production feature and the row that covers it. */
export const readCensus = (): CensusEntry[] => {
    const census = JSON_MODULES[CENSUS_PATH];
    if (!isRecord(census)) {
        throw new Error('The census must be one JSON object');
    }

    assertKnownKeys('census', census, CENSUS_LISTS);
    const entries: CensusEntry[] = [];

    for (const list of CENSUS_LISTS) {
        const records = census[list];
        if (!Array.isArray(records)) {
            throw new TypeError(`The census list ${list} must be a list`);
        }

        for (const [index, record] of records.entries()) {
            if (!isRecord(record)) {
                throw new Error(`The census entry ${list} ${index} must be an object`);
            }

            entries.push(parseCensusEntry(list, index, record));
        }
    }

    return entries;
};

export const readRollbackCases = (): RollbackCase[] => readProofCases('rollback', parseRollbackCase);

export const readRollbackProbeCases = (): RollbackProbeCase[] => readProofCases('editor-probe', parseRollbackProbeCase);
