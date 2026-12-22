/* (c) Copyright Frontify Ltd., all rights reserved. */

import { getSafeHref, getSafeTarget } from './safeLink';

// The elements and attributes the rich text serializer produces. Everything else is removed.
const ALLOWED_TAGS = new Set([
    'A',
    'B',
    'BR',
    'DIV',
    'EM',
    'H1',
    'H2',
    'H3',
    'H4',
    'I',
    'INPUT',
    'LI',
    'OL',
    'P',
    'S',
    'SPAN',
    'STRONG',
    'SUB',
    'SUP',
    'U',
    'UL',
    // The icon of a mentioned group.
    'SVG',
    'G',
    'PATH',
]);
const ALLOWED_ATTRIBUTES = new Set([
    'checked',
    'class',
    'clip-rule',
    'contenteditable',
    'd',
    'dir',
    'disabled',
    'fill',
    'fill-rule',
    'height',
    'href',
    'rel',
    'style',
    'tabindex',
    'target',
    'type',
    'viewbox',
    'width',
    'xmlns',
]);
const ALLOWED_ATTRIBUTE_PREFIXES = ['aria-', 'data-'];

// The serializer links a checkbox to its label with a generated id.
const GENERATED_ID = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;

// The serializer styles a hovered button with these two handlers. They are kept only in exactly this shape, in which
// the handler cannot do anything but set the style of its own element.
const BUTTON_HOVER_HANDLERS = new Set(['onmouseenter', 'onmouseleave']);
const BUTTON_HOVER_HANDLER = /^this\.setAttribute\('style', '[^'\\]*'\);$/;

const isAllowedAttribute = (element: Element, name: string, value: string): boolean => {
    if (ALLOWED_ATTRIBUTES.has(name) || ALLOWED_ATTRIBUTE_PREFIXES.some((prefix) => name.startsWith(prefix))) {
        return name !== 'aria-labelledby' || GENERATED_ID.test(value);
    }
    if (name === 'id') {
        return GENERATED_ID.test(value);
    }

    return element.tagName.toUpperCase() === 'A' && BUTTON_HOVER_HANDLERS.has(name) && BUTTON_HOVER_HANDLER.test(value);
};

const sanitizeAnchor = (anchor: Element): void => {
    const href = getSafeHref(anchor.getAttribute('href'));
    if (href === undefined) {
        anchor.removeAttribute('href');
    }

    const target = getSafeTarget(anchor.getAttribute('target'), '_self');
    anchor.setAttribute('target', target);
    if (target === '_blank') {
        anchor.setAttribute('rel', 'noopener');
    } else {
        anchor.removeAttribute('rel');
    }
};

const sanitizeElement = (element: Element): void => {
    const tagName = element.tagName.toUpperCase();
    if (!ALLOWED_TAGS.has(tagName) || (tagName === 'INPUT' && element.getAttribute('type') !== 'checkbox')) {
        element.remove();
        return;
    }

    for (const name of element.getAttributeNames()) {
        if (!isAllowedAttribute(element, name.toLowerCase(), element.getAttribute(name) ?? '')) {
            element.removeAttribute(name);
        }
    }

    if (tagName === 'A') {
        sanitizeAnchor(element);
    }
};

/**
 * Makes the HTML of a stored rich text value safe to inject. The serializer builds the HTML from the stored node
 * tree, and anyone who can write block settings can write that tree. This keeps what the serializer produces for a
 * regular value, and removes every other element, attribute, event handler and link that is not a web, mail or phone link.
 */
export const sanitizeSerializedHtml = (html: string): string => {
    const { body } = new DOMParser().parseFromString(html, 'text/html');

    for (const element of body.querySelectorAll('*')) {
        // An element inside a removed element is already gone.
        if (body.contains(element)) {
            sanitizeElement(element);
        }
    }

    return body.innerHTML;
};
