/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type AppBridgeBlock } from '@frontify/app-bridge';
import { type LinkDestination, type LinkSearch } from '@frontify/fondue/rich-text-editor/plugins';

const GET_LINK_DESTINATIONS_API_NAME = 'getLinkDestinations';

type RawLinkDestination = { id: string; title: string; permanentLink: string };

type LinkDestinationsBridge = {
    api?: (request: { name: typeof GET_LINK_DESTINATIONS_API_NAME; payload: { query: string } }) => Promise<unknown>;
};

// `@frontify/app-bridge@^4.0.0` peer types omit `getLinkDestinations`, which ships in 4.1.0.
const getLinkDestinationsBridge = (appBridge: AppBridgeBlock): LinkDestinationsBridge =>
    appBridge as unknown as LinkDestinationsBridge;

const isRawLinkDestination = (value: unknown): value is RawLinkDestination =>
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'title' in value &&
    typeof value.title === 'string' &&
    'permanentLink' in value &&
    typeof value.permanentLink === 'string';

const parseLinkDestinations = (value: unknown): LinkDestination[] => {
    if (!Array.isArray(value)) {
        return [];
    }

    const destinations: LinkDestination[] = [];

    for (const item of value) {
        if (isRawLinkDestination(item)) {
            destinations.push({ id: item.id, label: item.title, href: item.permanentLink });
        }
    }

    return destinations;
};

export const createLinkSearch = (appBridge: AppBridgeBlock): LinkSearch | undefined => {
    const bridge = getLinkDestinationsBridge(appBridge);

    if (typeof bridge.api !== 'function') {
        return undefined;
    }

    return async (query, signal) => {
        signal.throwIfAborted();

        if (typeof bridge.api !== 'function') {
            return [];
        }

        let response: unknown;

        try {
            response = await bridge.api({ name: GET_LINK_DESTINATIONS_API_NAME, payload: { query } });
        } catch (error) {
            signal.throwIfAborted();
            throw error;
        }

        signal.throwIfAborted();

        return parseLinkDestinations(response);
    };
};
