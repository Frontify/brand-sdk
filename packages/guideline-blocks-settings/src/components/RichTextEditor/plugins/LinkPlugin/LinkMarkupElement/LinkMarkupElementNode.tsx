/* (c) Copyright Frontify Ltd., all rights reserved. */

import {
    type PlateRenderElementProps,
    type TLinkElement as TPlateLinkElement,
    useRichTextEditorContext,
} from '@frontify/fondue/rte';
import { type ReactNode } from 'react';

import { LINK_PLUGIN } from '../id';

export type TLinkElement = TPlateLinkElement & {
    chosenLink?: {
        searchResult?: {
            link?: string;
        };
        openInNewTab?: boolean;
    };
};

export const LinkMarkupElementNode = (
    props: Omit<PlateRenderElementProps, 'children'> & { element: TLinkElement; children: ReactNode },
) => {
    const { attributes, children } = props;

    const { styles } = useRichTextEditorContext();
    const href = props.element.url || props.element.chosenLink?.searchResult?.link || '';
    const target = props.element.target || '_self';

    return (
        <a {...attributes} href={href} target={target} style={styles[LINK_PLUGIN]}>
            {children}
        </a>
    );
};
