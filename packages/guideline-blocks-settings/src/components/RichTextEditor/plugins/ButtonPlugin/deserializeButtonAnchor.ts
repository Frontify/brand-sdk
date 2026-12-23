/* (c) Copyright Frontify Ltd., all rights reserved. */

import { isValidUrl } from '../../../Link/utils/url';

type DeserializedButton = {
    type: string;
    url: string;
    target: '_blank' | '_self';
};

/**
 * Turns a pasted `<a class="btn">` into a button node. Pasted HTML comes from outside Frontify, so the link has to
 * pass the same check as a link that is typed into the button modal. An anchor that fails it is not a button.
 */
export const deserializeButtonAnchor = (element: HTMLElement, type: string): DeserializedButton | undefined => {
    const url = element.getAttribute('href');
    if (!url || !isValidUrl(url)) {
        return undefined;
    }

    return {
        type,
        url,
        target: element.getAttribute('target') === '_self' ? '_self' : '_blank',
    };
};
