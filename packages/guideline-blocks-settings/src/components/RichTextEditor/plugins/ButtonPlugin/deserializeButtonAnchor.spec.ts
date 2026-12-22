/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it } from 'vitest';

import { deserializeButtonAnchor } from './deserializeButtonAnchor';

const createAnchor = (attributes: Record<string, string>): HTMLAnchorElement => {
    const anchor = document.createElement('a');
    anchor.className = 'btn';
    for (const [name, value] of Object.entries(attributes)) {
        anchor.setAttribute(name, value);
    }
    return anchor;
};

describe('deserializeButtonAnchor', () => {
    it.each([
        'https://frontify.com',
        'http://frontify.com/path',
        'mailto:hello@frontify.com',
        'tel:+123456789',
        '/r/123',
    ])('should create a button node for %s', (href) => {
        expect(deserializeButtonAnchor(createAnchor({ href }), 'button')).toStrictEqual({
            type: 'button',
            url: href,
            target: '_blank',
        });
    });

    it.each([
        'javascript:alert(1)',
        'JaVaScRiPt:alert(1)',
        ' javascript:alert(1)',
        '\u0001javascript:alert(1)',
        'java\tscript:alert(1)',
        'java\nscript:alert(1)',
        'data:text/html,<script>alert(1)</script>',
        'vbscript:msgbox(1)',
        '//attacker.test',
        '',
    ])('should not create a button node for %j', (href) => {
        expect(deserializeButtonAnchor(createAnchor({ href }), 'button')).toBeUndefined();
    });

    it('should not create a button node for an anchor without a link', () => {
        expect(deserializeButtonAnchor(createAnchor({}), 'button')).toBeUndefined();
    });

    it('should keep a link that opens in the same tab', () => {
        const node = deserializeButtonAnchor(createAnchor({ href: 'https://frontify.com', target: '_self' }), 'button');

        expect(node?.target).toBe('_self');
    });

    it.each(['_top', 'some-window', '" onclick="alert(1)'])('should replace the target %j with _blank', (target) => {
        const node = deserializeButtonAnchor(createAnchor({ href: 'https://frontify.com', target }), 'button');

        expect(node?.target).toBe('_blank');
    });
});
