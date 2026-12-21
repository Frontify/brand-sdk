/* (c) Copyright Frontify Ltd., all rights reserved. */

import { definePlugin, type RtePlugin } from '@frontify/fondue/rich-text-editor';

type TextInputRule = Extract<NonNullable<RtePlugin['inputRules']>[number], { kind: 'text' }>;
type LegacyReplacement = readonly [match: string, replace: string];

const LEGACY_REPLACEMENTS: readonly LegacyReplacement[] = [
    ['--', '—'],
    ['...', '…'],
    ['>>', '»'],
    ['<<', '«'],

    ['->', '→'],
    ['<-', '←'],
    ['=>', '⇒'],
    ['<=', '⇐'],

    ['(tm)', '™'],
    ['(TM)', '™'],
    ['(r)', '®'],
    ['(R)', '®'],
    ['(c)', '©'],
    ['(C)', '©'],

    ['~0', '₀'],
    ['~1', '₁'],
    ['~2', '₂'],
    ['~3', '₃'],
    ['~4', '₄'],
    ['~5', '₅'],
    ['~6', '₆'],
    ['~7', '₇'],
    ['~8', '₈'],
    ['~9', '₉'],
    ['~+', '₊'],
    ['~-', '₋'],

    ['^0', '⁰'],
    ['^1', '¹'],
    ['^2', '²'],
    ['^3', '³'],
    ['^4', '⁴'],
    ['^5', '⁵'],
    ['^6', '⁶'],
    ['^7', '⁷'],
    ['^8', '⁸'],
    ['^9', '⁹'],
    ['^o', '°'],
    ['^+', '⁺'],
    ['^-', '⁻'],

    ['1/2', '½'],
    ['1/3', '⅓'],
    ['1/4', '¼'],
    ['1/5', '⅕'],
    ['1/6', '⅙'],
    ['1/7', '⅐'],
    ['1/8', '⅛'],
    ['1/9', '⅑'],
    ['1/10', '⅒'],
    ['2/3', '⅔'],
    ['2/5', '⅖'],
    ['3/4', '¾'],
    ['3/5', '⅗'],
    ['3/8', '⅜'],
    ['4/5', '⅘'],
    ['5/6', '⅚'],
    ['5/8', '⅝'],
    ['7/8', '⅞'],
];

const LEGACY_AUTOFORMAT_RULES: readonly TextInputRule[] = LEGACY_REPLACEMENTS.map(([match, replace]) => ({
    kind: 'text',
    match,
    replace,
}));

/**
 * Rewrites typed text the way the legacy editor's autoformat did: dashes, ellipsis, guillemets, arrows, legal signs, sub- and superscripts and fractions. It never rewrites quotes.
 *
 * @example
 * plugins={[...getTitlePlugins(), legacyAutoformatPlugin()]}
 */
export const legacyAutoformatPlugin = (): RtePlugin =>
    definePlugin({ id: 'legacy-autoformat', inputRules: LEGACY_AUTOFORMAT_RULES });
