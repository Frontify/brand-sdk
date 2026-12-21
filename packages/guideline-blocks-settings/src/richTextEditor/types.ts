/* (c) Copyright Frontify Ltd., all rights reserved. */

import {
    type RichTextEditorProps as FondueRichTextEditorProps,
    type RtePlugin,
} from '@frontify/fondue/rich-text-editor';
import { type ColumnBreakPluginOptions } from '@frontify/fondue/rich-text-editor/plugins';

import { type StoredRichText } from './richTextValue';

export type RichTextEditorProps = {
    isEditing: boolean;
    /** Legacy Slate JSON, as stored. */
    value?: string;
    placeholder?: FondueRichTextEditorProps['placeholder'];
    /** Lays the content out in columns and adds Fondue's `columnBreakPlugin`: do not add it to `plugins` too. */
    columns?: ColumnBreakPluginOptions['columns'];
    /** The gap between the columns. Takes effect with `columns`. */
    gap?: ColumnBreakPluginOptions['gap'];
    /**
     * The plugins the editor mounts.
     * Pass `getDefaultPluginsWithLinkChooser(appBridge)` for the guideline block preset, or `getTitlePlugins()` for a title.
     * A set you build yourself is not wrapped: pass it through `withLegacyRichTextLimits`, and add `linkPlugin({ kinds: ['text', 'button'] })` for the Style select in the Link form.
     * @default defaultPlugins from `@frontify/fondue/rich-text-editor/plugins`, wrapped in withLegacyRichTextLimits
     */
    plugins?: readonly RtePlugin[];
    showSerializedText?: boolean;
    /**
     * Draw the toolbar and the `/` menu. Off, the editor keeps every plugin's keys and typing rules.
     * @default true
     */
    showToolbar?: boolean;
    /**
     * Called with the new value as legacy Slate JSON, 500 ms after typing stops, on blur, and when the editor closes with unsaved changes.
     * An edit the legacy format cannot hold (such as a list nested in a to-do item, an in-progress to-do item, or a document over the legacy reader's limits) is refused like an oversized document: this is not called and the field shows an error.
     */
    onTextChange?: (value: string) => void;
    /** Names the field for assistive technology. */
    'aria-label'?: FondueRichTextEditorProps['aria-label'];
    /** The id of the element that names the field. */
    'aria-labelledby'?: FondueRichTextEditorProps['aria-labelledby'];
};

export type SerializedTextProps = {
    stored: StoredRichText;
    show?: boolean;
    plugins: readonly RtePlugin[];
};
