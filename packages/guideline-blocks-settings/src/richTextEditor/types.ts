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
     * Pass `getDefaultPluginsWithLinkChooser(appBridge)` for the guideline block preset.
     * @default defaultPlugins (from `@frontify/fondue/rich-text-editor/plugins`)
     */
    plugins?: readonly RtePlugin[];
    showSerializedText?: boolean;
    /**
     * Draw the toolbar and the `/` menu. Off, the editor keeps every plugin's keys and typing rules.
     * @default true
     */
    showToolbar?: boolean;
    /**
     * Called with the new value as legacy Slate JSON.
     * With the shipped presets only a document over the legacy reader's limits (size, nodes, depth) cannot be saved; then this is not called and the field shows an error.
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
