/* (c) Copyright Frontify Ltd., all rights reserved. */

import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { Configuration } from '../../src/utils/configuration';
import { getUser } from '../../src/utils/user';

const DUMMY_TOKENS = {
    tokens: {
        token_type: 'Bearer',
        expires_in: 2592000,
        access_token: 'some_access_token',
        refresh_token: 'some_refresh_token',
    },
};

const GET_USER_API_RESPONSE = {
    data: {
        currentUser: DUMMY_TOKENS,
    },
};

const TEST_BASE_URL = 'testing.frontify.test';

const { mockHttpPost } = vi.hoisted(() => ({
    mockHttpPost: vi.fn(),
}));

vi.mock('../../src/utils/httpClient', () => {
    const MockHttpClient = vi.fn();
    MockHttpClient.prototype.post = mockHttpPost;
    return { HttpClient: MockHttpClient };
});

describe('User utils', () => {
    beforeEach(() => {
        mockHttpPost.mockResolvedValue(GET_USER_API_RESPONSE);
    });

    afterEach(() => {
        vi.clearAllMocks();
    });

    describe('getUser', () => {
        test('should get user object', async () => {
            const oldTokens = Configuration.get('tokens') || {};
            const oldInstanceUrl = Configuration.get('instanceUrl') || '';
            Configuration.set('tokens', DUMMY_TOKENS.tokens);
            Configuration.set('instanceUrl', TEST_BASE_URL);
            expect(await getUser(TEST_BASE_URL)).toEqual(DUMMY_TOKENS);
            expect(mockHttpPost).toHaveBeenCalledWith('/graphql', expect.anything(), {
                headers: { Authorization: 'Bearer some_access_token' },
            });
            Configuration.set('tokens', oldTokens);
            Configuration.set('instanceUrl', oldInstanceUrl);
        });

        test('should not send the stored token to another instance', async () => {
            const oldTokens = Configuration.get('tokens') || {};
            const oldInstanceUrl = Configuration.get('instanceUrl') || '';
            Configuration.set('tokens', DUMMY_TOKENS.tokens);
            Configuration.set('instanceUrl', TEST_BASE_URL);
            console.error = vi.fn();
            expect(await getUser('other.frontify.test')).toBeUndefined();
            expect(mockHttpPost).not.toHaveBeenCalled();
            Configuration.set('tokens', oldTokens);
            Configuration.set('instanceUrl', oldInstanceUrl);
        });

        test('should get user object with token', async () => {
            expect(await getUser(TEST_BASE_URL, 'some_access_token')).toEqual(DUMMY_TOKENS);
        });
    });
});
