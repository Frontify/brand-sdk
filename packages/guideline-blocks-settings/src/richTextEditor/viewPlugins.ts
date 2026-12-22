/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type RtePlugin, definePlugin } from '@frontify/fondue/rich-text-editor';
import {
    bulletListContent,
    bulletListPlugin,
    checkListContent,
    checkListPlugin,
    fontColorContent,
    fontColorPlugin,
    numberedListContent,
    numberedListPlugin,
    subscriptContent,
    subscriptPlugin,
    superscriptContent,
    superscriptPlugin,
} from '@frontify/fondue/rich-text-editor/plugins';

import { bulletListLook, numberedListLook } from './looks';

// Legacy view mode drew these marks and lists, but a plugin set may not declare them, so only the renderer gets them.
const VIEW_CONTENT_PLUGINS: readonly RtePlugin[] = [
    definePlugin({ id: fontColorPlugin().id, content: fontColorContent }),
    definePlugin({ id: subscriptPlugin().id, content: subscriptContent }),
    definePlugin({ id: superscriptPlugin().id, content: superscriptContent }),
    definePlugin({ id: bulletListPlugin().id, content: bulletListContent({ look: bulletListLook }) }),
    definePlugin({ id: numberedListPlugin().id, content: numberedListContent({ look: numberedListLook }) }),
    definePlugin({ id: checkListPlugin().id, content: checkListContent }),
];

/** The plugins a stored value is drawn with in view mode: the set's own, then the content it does not declare. */
export const withViewContent = (plugins: readonly RtePlugin[]): readonly RtePlugin[] => {
    const hostIds = new Set(plugins.map(({ id }) => id));

    return [...plugins, ...VIEW_CONTENT_PLUGINS.filter(({ id }) => !hostIds.has(id))];
};
