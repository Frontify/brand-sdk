/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type RtePlugin, RichTextRenderer, definePlugin, isEmpty } from '@frontify/fondue/rich-text-editor';
import {
    fontColorContent,
    fontColorPlugin,
    subscriptContent,
    subscriptPlugin,
    superscriptContent,
    superscriptPlugin,
} from '@frontify/fondue/rich-text-editor/plugins';
import { useMemo } from 'react';

import { type SerializedTextProps } from './types';

// Legacy view mode drew these marks, but no block preset declares them, so only the renderer gets them.
const VIEW_CONTENT_PLUGINS: readonly RtePlugin[] = [
    definePlugin({ id: fontColorPlugin().id, content: fontColorContent }),
    definePlugin({ id: subscriptPlugin().id, content: subscriptContent }),
    definePlugin({ id: superscriptPlugin().id, content: superscriptContent }),
];

const withViewContent = (plugins: readonly RtePlugin[]): readonly RtePlugin[] => {
    const hostIds = new Set(plugins.map(({ id }) => id));

    return [...plugins, ...VIEW_CONTENT_PLUGINS.filter(({ id }) => !hostIds.has(id))];
};

export const SerializedText = ({ stored, show = true, plugins }: SerializedTextProps) => {
    const rendererPlugins = useMemo(() => withViewContent(plugins), [plugins]);

    if (!show || isEmpty(stored.document)) {
        return null;
    }

    return (
        <div className="tw-w-full tw-whitespace-pre-wrap" data-test-id="rte-content-html">
            <RichTextRenderer plugins={rendererPlugins} value={stored.document} />
        </div>
    );
};
