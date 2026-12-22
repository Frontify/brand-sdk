/* (c) Copyright Frontify Ltd., all rights reserved. */

import {
    type PlateRenderElementProps,
    type TLinkElement as TPlateLinkElement,
    useRichTextEditorContext,
} from '@frontify/fondue/rte';

import { getSafeHref, getSafeTarget } from '../../../safeLink';
import { LINK_PLUGIN } from '../id';

export type TLinkElement = TPlateLinkElement & {
    chosenLink?: {
        searchResult?: {
            link?: string;
        };
        openInNewTab?: boolean;
    };
};

export const LinkMarkupElementNode = (props: PlateRenderElementProps & { element: TLinkElement }) => {
    const { attributes, children } = props;

    const { styles } = useRichTextEditorContext();
    const href = getSafeHref(props.element.url || props.element.chosenLink?.searchResult?.link);
    const target = getSafeTarget(props.element.target, '_self');

    return (
        <a {...attributes} href={href} target={target} style={styles[LINK_PLUGIN]}>
            {children}
        </a>
    );
};
