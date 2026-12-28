/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type AppBridgeBlock } from '@frontify/app-bridge';
import { getAppBridgeBlockStub } from '@frontify/app-bridge/testing';
import { describe, expect, it, vi } from 'vitest';

import { createLinkSearch } from './linkSearch';

const QUERY = 'brand';
const ABORT_REASON = new Error('replaced by a newer query');

type LinkDestinationsBridge = {
    api?: (request: { name: 'getLinkDestinations'; payload: { query: string } }) => Promise<unknown>;
};

// Tests bridge shapes not present in `@frontify/app-bridge@^4.0.0` peer types.
const asAppBridgeBlock = (bridge: LinkDestinationsBridge): AppBridgeBlock => bridge as unknown as AppBridgeBlock;

const requireLinkSearch = (appBridge: AppBridgeBlock) => {
    const search = createLinkSearch(appBridge);

    if (search === undefined) {
        throw new Error('createLinkSearch returned undefined');
    }

    return search;
};

describe('createLinkSearch', () => {
    it('should map valid destinations to label and href, and call api with the query on the bridge', async () => {
        const bridge: LinkDestinationsBridge = {
            api(request) {
                expect(this).toBe(bridge);
                expect(request).toStrictEqual({ name: 'getLinkDestinations', payload: { query: QUERY } });

                return Promise.resolve([
                    { id: '1', title: 'Brand Guidelines', permanentLink: 'https://example.com/document/1' },
                    { id: '2', title: 'Brand Colors', permanentLink: 'https://example.com/document/1#/colors' },
                ]);
            },
        };

        const destinations = await requireLinkSearch(asAppBridgeBlock(bridge))(QUERY, new AbortController().signal);

        expect(destinations).toStrictEqual([
            { id: '1', label: 'Brand Guidelines', href: 'https://example.com/document/1' },
            { id: '2', label: 'Brand Colors', href: 'https://example.com/document/1#/colors' },
        ]);
    });

    it('should return undefined when the bridge has no api method', () => {
        // Simulates a partial bridge stub without an `api` method.
        expect(createLinkSearch(asAppBridgeBlock({}))).toBeUndefined();
    });

    it('should reject asynchronously when the bridge call fails', async () => {
        const bridge: LinkDestinationsBridge = {
            api: () => Promise.reject(new Error('Method is not stubbed')),
        };

        await expect(requireLinkSearch(asAppBridgeBlock(bridge))(QUERY, new AbortController().signal)).rejects.toThrow(
            'Method is not stubbed',
        );
    });

    it('should reject when the host answer is not a list', async () => {
        const appBridge = getAppBridgeBlockStub();
        vi.spyOn(appBridge, 'api').mockResolvedValue(undefined);

        await expect(requireLinkSearch(appBridge)(QUERY, new AbortController().signal)).rejects.toThrow(
            'getLinkDestinations returned an answer that is not a list of link destinations.',
        );
    });

    it('should reject when the host answer holds a malformed item', async () => {
        const bridge: LinkDestinationsBridge = {
            api: () =>
                Promise.resolve([
                    { id: '1', title: 'Brand Guidelines', permanentLink: 'https://example.com/document/1' },
                    { id: 'bad', title: 12, permanentLink: 'https://example.com/bad' },
                ]),
        };

        await expect(requireLinkSearch(asAppBridgeBlock(bridge))(QUERY, new AbortController().signal)).rejects.toThrow(
            'getLinkDestinations returned an answer that is not a list of link destinations.',
        );
    });

    it('should reject with the abort reason without calling api when the signal is already aborted', async () => {
        const appBridge = getAppBridgeBlockStub();
        const api = vi.spyOn(appBridge, 'api');
        const controller = new AbortController();
        controller.abort(ABORT_REASON);

        await expect(requireLinkSearch(appBridge)(QUERY, controller.signal)).rejects.toBe(ABORT_REASON);
        expect(api).not.toHaveBeenCalled();
    });

    it('should reject with the abort reason when the signal aborts while the host call resolves', async () => {
        let finishHostCall = () => {};
        const hostCall = new Promise<void>((resolve) => {
            finishHostCall = resolve;
        });
        const bridge: LinkDestinationsBridge = {
            api: async () => {
                await hostCall;

                return [{ id: '1', title: 'Brand Guidelines', permanentLink: 'https://example.com/document/1' }];
            },
        };
        const controller = new AbortController();

        const result = requireLinkSearch(asAppBridgeBlock(bridge))(QUERY, controller.signal);
        controller.abort(ABORT_REASON);
        finishHostCall();

        await expect(result).rejects.toBe(ABORT_REASON);
    });

    it('should reject with the abort reason when the signal aborts while the host call rejects', async () => {
        let finishHostCall = () => {};
        const hostCall = new Promise<void>((resolve) => {
            finishHostCall = resolve;
        });
        const hostError = new Error('host failed');
        const bridge: LinkDestinationsBridge = {
            api: async () => {
                await hostCall;

                throw hostError;
            },
        };
        const controller = new AbortController();

        const result = requireLinkSearch(asAppBridgeBlock(bridge))(QUERY, controller.signal);
        controller.abort(ABORT_REASON);
        finishHostCall();

        await expect(result).rejects.toBe(ABORT_REASON);
    });
});
