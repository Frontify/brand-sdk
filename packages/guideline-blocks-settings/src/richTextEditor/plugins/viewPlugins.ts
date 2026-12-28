/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type RtePlugin, definePlugin } from '@frontify/fondue/rich-text-editor';
import {
    alignContent,
    alignPlugin,
    bulletListContent,
    bulletListPlugin,
    checkListContent,
    checkListPlugin,
    codeContent,
    codePlugin,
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

type ViewContentType =
    | 'fontColor'
    | 'subscript'
    | 'superscript'
    | 'bulletList'
    | 'numberedList'
    | 'checkList'
    | 'align'
    | 'code';

type ViewContentBody = NonNullable<RtePlugin['content']>;

type ListItemBlock = NonNullable<ViewContentBody['blocks']>[string];

type ViewContent = { type: ViewContentType; id: string; content: ViewContentBody };

/** Legacy view mode drew these marks and lists, but a plugin set may not declare them, so only the renderer gets them. */
const VIEW_CONTENT: readonly ViewContent[] = [
    { type: 'fontColor', id: fontColorPlugin().id, content: fontColorContent },
    { type: 'subscript', id: subscriptPlugin().id, content: subscriptContent },
    { type: 'superscript', id: superscriptPlugin().id, content: superscriptContent },
    { type: 'bulletList', id: bulletListPlugin().id, content: bulletListContent({ look: bulletListLook }) },
    { type: 'numberedList', id: numberedListPlugin().id, content: numberedListContent({ look: numberedListLook }) },
    { type: 'checkList', id: checkListPlugin().id, content: checkListContent },
    { type: 'align', id: alignPlugin().id, content: alignContent },
    { type: 'code', id: codePlugin().id, content: codeContent },
];

const findHostListItem = (plugins: readonly RtePlugin[]): ListItemBlock | undefined =>
    plugins.map(({ content }) => content?.blocks?.listItem).find((listItem) => listItem !== undefined);

/** Fondue takes one definition object per type, so an added list reuses the host's list item. */
const withHostListItem = (content: ViewContentBody, listItem: ListItemBlock | undefined): ViewContentBody => {
    if (listItem === undefined || content.blocks?.listItem === undefined) {
        return content;
    }

    return { ...content, blocks: { ...content.blocks, listItem } };
};

/** The plugins a stored value is drawn with in view mode: the set's own, then the content it does not declare. */
export const withViewContent = (plugins: readonly RtePlugin[]): readonly RtePlugin[] => {
    const declaredTypes = new Set(
        plugins.flatMap(({ content }) => [
            ...Object.keys(content?.blocks ?? {}),
            ...Object.keys(content?.marks ?? {}),
            ...Object.keys(content?.blockAttributes ?? {}),
        ]),
    );
    const hostListItem = findHostListItem(plugins);
    const added = VIEW_CONTENT.filter(({ type }) => !declaredTypes.has(type)).map(({ id, content }) =>
        definePlugin({ id, content: withHostListItem(content, hostListItem) }),
    );

    return [...plugins, ...added];
};
