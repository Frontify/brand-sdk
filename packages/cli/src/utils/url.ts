/* (c) Copyright Frontify Ltd., all rights reserved. */

import { URL } from 'node:url';

import InvalidInstanceUrlError from '../errors/InvalidInstanceUrlError';

export const getValidInstanceUrl = (url: string): string => {
    try {
        const cleanHost = url.replace(/^https?:\/\//, '');
        const parsedUrl = new URL(`https://${cleanHost}`);
        if (parsedUrl.username || parsedUrl.password) {
            throw new Error('An instance URL cannot contain credentials.');
        }
        return parsedUrl.host;
    } catch {
        throw new InvalidInstanceUrlError(url);
    }
};
