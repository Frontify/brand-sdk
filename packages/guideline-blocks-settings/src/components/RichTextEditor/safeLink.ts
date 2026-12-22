/* (c) Copyright Frontify Ltd., all rights reserved. */

const SAFE_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:']);
const SAFE_TARGETS = new Set(['_blank', '_self', '_parent', '_top']);

// Only used to resolve relative links, so that they get the protocol of the page they are on.
const RELATIVE_BASE = 'https://relative.invalid';

/**
 * Returns the link if a browser would navigate to a web page, a mail client or a phone app with it, and `undefined`
 * for everything else (`javascript:`, `data:`, `vbscript:`, …). A stored value can be written without the link
 * modals, so it is checked again wherever it becomes an `href`. The link is parsed the way a browser parses it,
 * which ignores case, leading whitespace and control characters, and tabs and newlines inside the scheme.
 */
export const getSafeHref = (url: unknown): string | undefined => {
    if (typeof url !== 'string' || url === '') {
        return undefined;
    }

    try {
        return SAFE_PROTOCOLS.has(new URL(url, RELATIVE_BASE).protocol) ? url : undefined;
    } catch {
        return undefined;
    }
};

export const getSafeTarget = (target: unknown, fallback: '_blank' | '_self'): string =>
    typeof target === 'string' && SAFE_TARGETS.has(target) ? target : fallback;
