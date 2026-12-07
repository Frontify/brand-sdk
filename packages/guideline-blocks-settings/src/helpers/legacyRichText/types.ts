/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type RteBlock, type RteDocument, type parseHtml } from '@frontify/fondue/rich-text-editor';

export type ParagraphBlock = Extract<RteBlock, { type: 'paragraph' }>;
type TextStyleBlock = Extract<RteBlock, { type: 'textStyle' }>;
export type OfficialInline = ParagraphBlock['children'][number];
export type RteText = Extract<OfficialInline, { text: string }>;
export type Alignment = NonNullable<ParagraphBlock['align']>;
export type TextStyleName = TextStyleBlock['style'];
type ListBlock = Extract<RteBlock, { type: 'bulletList' }>;
type CheckListBlock = Extract<RteBlock, { type: 'checkList' }>;
type TableBlock = Extract<RteBlock, { type: 'table' }>;
type TableRowBlock = TableBlock['children'][number];

/** Every inline type of the new format that is not a text run. */
export type NewFormatInlineType = Extract<OfficialInline, { type: string }>['type'];

/** Every block type of the new format: the top-level ones and the ones nested in lists and tables. */
export type NewFormatBlockType =
    | RteBlock['type']
    | ListBlock['children'][number]['type']
    | CheckListBlock['children'][number]['type']
    | TableRowBlock['type']
    | TableRowBlock['children'][number]['type'];

export type OpenRichTextDocument = ReturnType<typeof parseHtml>;
export type OpenBlock = OpenRichTextDocument['blocks'][number];
export type OpenInline = NonNullable<OpenBlock['children']>[number];

export type LegacyText = { text: string; [property: string]: unknown };
export type LegacyElement = { type: string; children: LegacyNode[]; [property: string]: unknown };
export type LegacyNode = LegacyElement | LegacyText;
export type LegacyRichTextTree = LegacyNode[];

/** Child indexes from the root array, the same shape as a Slate path. */
export type LegacyRichTextPath = readonly number[];

export type LegacyRichTextReviewCode =
    | 'indent-jump'
    | 'excluded-marks'
    | 'color-unparsed'
    | 'unknown-element'
    | 'unknown-property';
export type LegacyRichTextUnsupportedCode = 'limit-exceeded' | 'html-value' | 'reserved-type';
export type LegacyRichTextInvalidCode = 'invalid-value' | 'invalid-node';

/** A finding about the input. It holds a code and a path only, never content from the source. */
export type LegacyRichTextDiagnostic<TCode> = { code: TCode; path: LegacyRichTextPath };
export type LegacyRichTextReviewDiagnostic = LegacyRichTextDiagnostic<LegacyRichTextReviewCode>;

export type ConvertLegacyRichTextResult =
    | { outcome: 'exact'; document: RteDocument; diagnostics: [] }
    | {
          outcome: 'requires-review';
          document: OpenRichTextDocument;
          diagnostics: [LegacyRichTextReviewDiagnostic, ...LegacyRichTextReviewDiagnostic[]];
      }
    | {
          outcome: 'unsupported';
          document: null;
          diagnostics: LegacyRichTextDiagnostic<LegacyRichTextUnsupportedCode>[];
      }
    | { outcome: 'invalid'; document: null; diagnostics: LegacyRichTextDiagnostic<LegacyRichTextInvalidCode>[] };

/** Child indexes from the document's `blocks` array. */
export type RichTextDocumentPath = readonly number[];

/** A block type an editor holds: whether its children are text (runs and inlines) or blocks, and the attributes it stores. */
export type DeclaredRichTextBlock = { content: 'text' | 'blocks'; attributes: readonly string[] };

/** What an editor holds, by the name each is stored under. Mirrors a Fondue plugin's `content.blocks`, `marks`, `inlines` and `blockAttributes`; the `blocks` record is keyed by block type. */
export type DeclaredRichTextContent = {
    blocks: Readonly<Record<string, DeclaredRichTextBlock>>;
    marks: readonly string[];
    inlines: readonly string[];
    blockAttributes: readonly string[];
};

/** Content an editor cannot hold. A mark's path is its text run's; an attribute's path is its block's. */
export type UncoveredContent =
    | { kind: 'block' | 'inline' | 'mark' | 'attribute'; name: string; path: RichTextDocumentPath }
    /** A text run inside a block that holds blocks. */
    | { kind: 'text'; path: RichTextDocumentPath };
