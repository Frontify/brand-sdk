/* (c) Copyright Frontify Ltd., all rights reserved. */

/// <reference types="vite/client" />

import {
    type ConvertLegacyRichTextResult,
    type LegacyRichTextDiagnostic,
    type LegacyRichTextTree,
    type MentionLookup,
    type ToLegacyRichTextOptions,
    type ToLegacyRichTextResult,
} from './types';

const CASE_MODULES = import.meta.glob('./testCases/**/*.json', { eager: true, import: 'default' });
const CASE_PATH_PATTERN = /^\.\/testCases\/([^/]+)\/([^/]+)\.json$/;

const AREAS = [
    'convert',
    'convert-edge',
    'toLegacy',
    'census-comments',
    'census-theme',
    'rollback',
    'rollback-probe',
] as const;
const CONVERT_OUTCOMES = ['exact', 'requires-review', 'unsupported', 'invalid'] as const;
const EXACT_OUTCOMES = ['exact'] as const;
const TO_LEGACY_OUTCOMES = ['exact', 'lossy'] as const;
const CENSUS_KINDS = ['identity', 'normalised', 'approved-fallback'] as const;
const NORMALISATIONS = ['inline-edge-padding', 'text-style-p-leaf-merge', 'text-style-block-leaf-drop'] as const;

const CONVERT_KEYS = ['description', 'stored', 'outcome', 'document', 'diagnostics'];
const TO_LEGACY_KEYS = ['description', 'stored', 'columns', 'outcome', 'legacy', 'diagnostics'];
const CENSUS_KEYS = ['description', 'kind', 'stored', 'mentions', 'outcome', 'document', 'diagnostics', 'legacy'];
const NORMALISED_CENSUS_KEYS = [...CENSUS_KEYS, 'normalisation'];
const APPROVED_FALLBACK_CENSUS_KEYS = [...CENSUS_KEYS, 'reason'];
const MENTION_ANSWER_KEYS = ['username', 'name'];
const ROLLBACK_KEYS = ['description', 'stored', 'convertOutcome', 'toLegacyOutcome', 'mentionedUserIds'];
const ROLLBACK_PROBE_KEYS = ['description', 'stored'];

export type TestCaseArea = (typeof AREAS)[number];
export type ConvertArea = Extract<TestCaseArea, 'convert' | 'convert-edge'>;
export type CensusArea = Extract<TestCaseArea, 'census-comments' | 'census-theme'>;
export type Normalisation = (typeof NORMALISATIONS)[number];

type ConvertOutcome = ConvertLegacyRichTextResult['outcome'];
type ToLegacyOutcome = ToLegacyRichTextResult['outcome'];
type CaseDiagnostic = LegacyRichTextDiagnostic<string>;
type StoredValue = string | null | LegacyRichTextTree;
type CensusMention = Omit<Extract<MentionLookup, { status: 'resolved' }>, 'status'>;

/** A stored legacy value and what `convertLegacyRichText` makes of it. */
export type ConvertCase = {
    id: string;
    description: string;
    stored: StoredValue;
    outcome: ConvertOutcome;
    document: unknown;
    diagnostics: CaseDiagnostic[];
};

/** A stored document and what `toLegacyRichText` makes of it. The stored value is any JSON, on purpose. */
export type ToLegacyCase = {
    id: string;
    description: string;
    stored: unknown;
    columns?: ToLegacyRichTextOptions['columns'];
    outcome: ToLegacyOutcome;
    legacy: LegacyRichTextTree;
    diagnostics: CaseDiagnostic[];
};

type CensusCommon = {
    id: string;
    description: string;
    /** Absent for a row whose settings key is missing, so the host passes no value. */
    stored?: StoredValue;
    /** What the host's mention lookup answers, by mention id; an id not listed is unknown. Absent means no lookup. */
    mentions?: ReadonlyMap<string, CensusMention>;
    document: unknown;
    diagnostics: CaseDiagnostic[];
    /** The legacy tree the document writes back exactly, or null when there is no document. */
    legacy: LegacyRichTextTree | null;
};

type CensusTreatment =
    | { kind: 'identity'; outcome: 'exact' }
    | { kind: 'normalised'; outcome: 'exact'; normalisation: Normalisation }
    | { kind: 'approved-fallback'; outcome: ConvertOutcome; reason: string };

export type CensusCase = CensusCommon & CensusTreatment;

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

const readText = (id: string, record: CaseRecord, key: string): string => {
    const value = record[key];
    if (typeof value !== 'string' || value === '') {
        return fail(id, `"${key}" must be a non-empty string`);
    }

    return value;
};

const readStored = (id: string, record: CaseRecord): StoredValue => {
    const value = record.stored;
    if (!isStoredValue(value)) {
        return fail(id, '"stored" must be a string, null or a list');
    }

    return value;
};

const readCensusStored = (id: string, record: CaseRecord): StoredValue | undefined => {
    if (!('stored' in record)) {
        return undefined;
    }

    return readStored(id, record);
};

const readTree = (id: string, record: CaseRecord, key: string): LegacyRichTextTree => {
    const value = record[key];
    if (!isTree(value)) {
        return fail(id, `"${key}" must be a list`);
    }

    return value;
};

const readDiagnostics = (id: string, record: CaseRecord): CaseDiagnostic[] => {
    const value = record.diagnostics;
    if (!Array.isArray(value) || !value.every(isDiagnostic)) {
        return fail(id, '"diagnostics" must be a list of objects with a text "code" and a "path" of integers');
    }

    return value;
};

const readOptionalOneOf = <TValue extends string>(
    id: string,
    record: CaseRecord,
    key: string,
    values: readonly TValue[],
): TValue | undefined => {
    const value = record[key];
    if (value === undefined) {
        return undefined;
    }

    if (!isOneOf(values, value)) {
        return fail(id, `"${key}" must be one of ${values.join(', ')}`);
    }

    return value;
};

const readOneOf = <TValue extends string>(
    id: string,
    record: CaseRecord,
    key: string,
    values: readonly TValue[],
): TValue => {
    const value = readOptionalOneOf(id, record, key, values);
    if (value === undefined) {
        return fail(id, `"${key}" must be one of ${values.join(', ')}`);
    }

    return value;
};

const isCensusMention = (value: unknown): value is CensusMention => {
    return isRecord(value) && typeof value.username === 'string' && typeof value.name === 'string';
};

const readMentions = (id: string, record: CaseRecord): ReadonlyMap<string, CensusMention> | undefined => {
    const value = record.mentions;
    if (value === undefined) {
        return undefined;
    }

    if (!isRecord(value)) {
        return fail(id, '"mentions" must be an object of answers by mention id');
    }

    const mentions = new Map<string, CensusMention>();

    for (const [mentionId, answer] of Object.entries(value)) {
        const answerProblem = `"mentions" answer for ${mentionId} must have a text "username" and a text "name"`;
        if (!isRecord(answer)) {
            return fail(id, answerProblem);
        }

        assertKnownKeys(`${id} "mentions" answer for ${mentionId}`, answer, MENTION_ANSWER_KEYS);

        if (!isCensusMention(answer)) {
            return fail(id, answerProblem);
        }

        mentions.set(mentionId, { username: answer.username, name: answer.name });
    }

    return mentions;
};

const readDocument = (id: string, record: CaseRecord, outcome: ConvertOutcome): unknown => {
    const value = record.document;
    const refused = outcome === 'unsupported' || outcome === 'invalid';
    if (refused && value !== null) {
        return fail(id, `an ${outcome} outcome has no document, so "document" must be null`);
    }

    if (!refused && !isRecord(value)) {
        return fail(id, `a ${outcome} outcome has a document, so "document" must be an object`);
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

export const parseConvertCase = (id: string, record: CaseRecord): ConvertCase => {
    assertKnownKeys(id, record, CONVERT_KEYS);
    const outcome = readOneOf(id, record, 'outcome', CONVERT_OUTCOMES);

    return {
        id,
        description: readText(id, record, 'description'),
        stored: readStored(id, record),
        outcome,
        document: readDocument(id, record, outcome),
        diagnostics: readDiagnostics(id, record),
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

export const parseToLegacyCase = (id: string, record: CaseRecord): ToLegacyCase => {
    assertKnownKeys(id, record, TO_LEGACY_KEYS);
    if (!('stored' in record)) {
        return fail(id, '"stored" is missing');
    }

    return {
        id,
        description: readText(id, record, 'description'),
        stored: record.stored,
        columns: readColumns(id, record),
        outcome: readOneOf(id, record, 'outcome', TO_LEGACY_OUTCOMES),
        legacy: readTree(id, record, 'legacy'),
        diagnostics: readDiagnostics(id, record),
    };
};

const parseCensusCommon = (id: string, record: CaseRecord, outcome: ConvertOutcome): CensusCommon => {
    const legacy = record.legacy;
    if (legacy !== null && !isTree(legacy)) {
        return fail(id, '"legacy" must be a list or null');
    }

    return {
        id,
        description: readText(id, record, 'description'),
        stored: readCensusStored(id, record),
        mentions: readMentions(id, record),
        document: readDocument(id, record, outcome),
        diagnostics: readDiagnostics(id, record),
        legacy,
    };
};

export const parseCensusCase = (id: string, record: CaseRecord): CensusCase => {
    const kind = readOneOf(id, record, 'kind', CENSUS_KINDS);

    switch (kind) {
        case 'identity': {
            assertKnownKeys(id, record, CENSUS_KEYS);
            const outcome = readOneOf(id, record, 'outcome', EXACT_OUTCOMES);

            return { ...parseCensusCommon(id, record, outcome), kind, outcome };
        }
        case 'normalised': {
            assertKnownKeys(id, record, NORMALISED_CENSUS_KEYS);
            const outcome = readOneOf(id, record, 'outcome', EXACT_OUTCOMES);

            return {
                ...parseCensusCommon(id, record, outcome),
                kind,
                outcome,
                normalisation: readOneOf(id, record, 'normalisation', NORMALISATIONS),
            };
        }
        case 'approved-fallback': {
            assertKnownKeys(id, record, APPROVED_FALLBACK_CENSUS_KEYS);
            const outcome = readOneOf(id, record, 'outcome', CONVERT_OUTCOMES);

            return {
                ...parseCensusCommon(id, record, outcome),
                kind,
                outcome,
                reason: readText(id, record, 'reason'),
            };
        }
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

const readCases = <TCase>(area: TestCaseArea, parse: (id: string, record: CaseRecord) => TCase): TCase[] => {
    const cases: TCase[] = [];

    const files = Object.entries(CASE_MODULES).sort(([first], [second]) => first.localeCompare(second));

    for (const [path, content] of files) {
        const match = CASE_PATH_PATTERN.exec(path);
        if (match === null || !isOneOf(AREAS, match[1])) {
            throw new Error(`Test case file ${path} is not at testCases/<area>/<name>.json with a known area`);
        }

        if (match[1] !== area) {
            continue;
        }

        const id = `${match[1]}/${match[2]}`;
        if (!isRecord(content)) {
            throw new Error(`Test case ${id}: the file must hold one JSON object`);
        }

        cases.push(parse(id, content));
    }

    return cases;
};

/** The value as the host stores it: a list is stored as its JSON text. */
export const toStoredValue = (stored: StoredValue): string | null => {
    if (Array.isArray(stored)) {
        return JSON.stringify(stored);
    }

    return stored;
};

export const readConvertCases = (area: ConvertArea): ConvertCase[] => readCases(area, parseConvertCase);

export const readToLegacyCases = (): ToLegacyCase[] => readCases('toLegacy', parseToLegacyCase);

export const readCensusCases = (area: CensusArea): CensusCase[] => readCases(area, parseCensusCase);

export const readRollbackCases = (): RollbackCase[] => readCases('rollback', parseRollbackCase);

export const readRollbackProbeCases = (): RollbackProbeCase[] => readCases('rollback-probe', parseRollbackProbeCase);
