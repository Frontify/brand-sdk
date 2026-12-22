/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, test, vi } from 'vitest';

import { getValidInstanceUrl } from '../../src/utils/url';

describe('URL utils', () => {
    describe('getValidInstanceUrl', () => {
        test('should correctly give hostname of a given domain name', () => {
            const domainNames = [
                'weare.frontify.com',
                'weare.frontify.com/',
                'weare.frontify.com//',
                'weare.frontify.com///////',
                'weare.frontify.com/dashboard',
                'https://weare.frontify.com',
                'http://weare.frontify.com',
            ];

            for (const domainName of domainNames) {
                const actual = getValidInstanceUrl(domainName);
                expect(actual).toBe('weare.frontify.com');
            }
        });

        test('should keep the port of the instance', () => {
            expect(getValidInstanceUrl('https://weare.frontify.com:8443/dashboard')).toBe('weare.frontify.com:8443');
        });

        test.each(['user@weare.frontify.com', 'weare.frontify.com@attacker.test', 'https://user:secret@attacker.test'])(
            'should reject %s because it contains credentials',
            (url) => {
                console.error = vi.fn();
                expect(() => getValidInstanceUrl(url)).toThrow();
            },
        );
    });
});
