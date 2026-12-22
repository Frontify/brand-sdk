/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it } from 'vitest';

import { getSafeHref, getSafeTarget } from './safeLink';

describe('getSafeHref', () => {
    it.each([
        'https://frontify.com',
        'http://frontify.com/path?query=1#hash',
        'mailto:hello@frontify.com',
        'tel:+123456789',
        '/r/123',
        '/document/123#section',
        'frontify.com',
        '#section',
    ])('should keep %s', (url) => {
        expect(getSafeHref(url)).toBe(url);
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
        'blob:https://frontify.com/1',
        'file:///etc/passwd',
    ])('should not return %j', (url) => {
        expect(getSafeHref(url)).toBeUndefined();
    });

    it.each([undefined, null, '', 1, {}])('should not return a link for %j', (url) => {
        expect(getSafeHref(url)).toBeUndefined();
    });
});

describe('getSafeTarget', () => {
    it.each(['_blank', '_self', '_parent', '_top'])('should keep %s', (target) => {
        expect(getSafeTarget(target, '_self')).toBe(target);
    });

    it.each([undefined, null, '', 'some-window', '_blank" onclick="alert(1)', 1])(
        'should replace %j with the fallback',
        (target) => {
            expect(getSafeTarget(target, '_self')).toBe('_self');
            expect(getSafeTarget(target, '_blank')).toBe('_blank');
        },
    );
});
