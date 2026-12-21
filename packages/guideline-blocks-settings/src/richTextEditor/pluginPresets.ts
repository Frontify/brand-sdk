/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type AppBridgeBlock } from '@frontify/app-bridge';
import { type RtePlugin, withLegacyRichTextLimits } from '@frontify/fondue/rich-text-editor';
import {
    alignPlugin,
    boldPlugin,
    bulletListPlugin,
    checkListPlugin,
    codePlugin,
    historyPlugin,
    italicPlugin,
    linkPlugin,
    numberedListPlugin,
    resetFormattingPlugin,
    softBreakPlugin,
    strikethroughPlugin,
    underlinePlugin,
} from '@frontify/fondue/rich-text-editor/plugins';

import { legacyAutoformatPlugin } from './legacyAutoformat';
import { createLinkSearch } from './linkSearch';
import { bulletListLook, linkLook, numberedListLook } from './looks';
import { AllTextStylePlugins, TextStylePluginsWithoutImage } from './textStylePlugins';

const LINK_KINDS_WITH_BUTTONS = ['text', 'button'] as const;

/**
 * The full editing set: text styles, marks, links and buttons with the guideline's link search, and lists.
 * Pass `AllTextStylePlugins` to include the image styles.
 *
 * @example
 * <RichTextEditor isEditing plugins={getDefaultPluginsWithLinkChooser(appBridge)} />
 */
export const getDefaultPluginsWithLinkChooser = (
    appBridge: AppBridgeBlock,
    textStylePlugins: readonly RtePlugin[] = TextStylePluginsWithoutImage,
): readonly RtePlugin[] =>
    withLegacyRichTextLimits([
        historyPlugin(),
        softBreakPlugin(),
        ...textStylePlugins,
        boldPlugin(),
        italicPlugin(),
        underlinePlugin(),
        strikethroughPlugin(),
        linkPlugin({ search: createLinkSearch(appBridge), kinds: LINK_KINDS_WITH_BUTTONS, look: linkLook }),
        codePlugin(),
        alignPlugin(),
        bulletListPlugin({ look: bulletListLook }),
        checkListPlugin(),
        numberedListPlugin({ look: numberedListLook }),
        resetFormattingPlugin(),
        legacyAutoformatPlugin(),
    ]);

/**
 * The short title set with no links. Pass `TextStylePluginsWithoutImage` to leave out the image styles.
 *
 * @example
 * <RichTextEditor isEditing plugins={getTitlePlugins(TextStylePluginsWithoutImage)} />
 */
export const getTitlePlugins = (textStylePlugins: readonly RtePlugin[] = AllTextStylePlugins): readonly RtePlugin[] =>
    withLegacyRichTextLimits([
        historyPlugin(),
        softBreakPlugin(),
        ...textStylePlugins,
        boldPlugin(),
        italicPlugin(),
        underlinePlugin(),
        strikethroughPlugin(),
        alignPlugin(),
        resetFormattingPlugin(),
    ]);
