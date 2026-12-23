/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type ServerOptions, defaultAllowedOrigins } from 'vite';

import { Configuration } from './configuration';

const FRONTIFY_ORIGINS = /^https:\/\/(?:[a-z0-9-]+\.)+frontify\.com$/i;

// Vite's defaults at 8.3.7 (not exported, and setting `server.fs.deny` replaces them), plus the file the app
// templates keep credentials in.
const DENIED_FILES = [
    '.env',
    '.env.*',
    '*.{crt,pem,key,p12,pfx,cer,der}',
    '.npmrc',
    '.yarnrc.yml',
    '**/.git/**',
    '.secret.json',
];

export type AllowedOriginsOption = string | number | (string | number)[];

const toOrigin = (value: string): string | undefined => {
    try {
        // A URL without a host (`file:`, a browser extension) has the origin `null`, which every sandboxed frame sends.
        const { origin } = new URL(value.includes('://') ? value : `https://${value}`);
        return origin === 'null' ? undefined : origin;
    } catch {
        return undefined;
    }
};

/**
 * The value of `--allowedOrigins` as a list. The argument parser hands over a string for one flag, a number when the
 * value looks like one and an array when the flag is repeated.
 */
export const parseAllowedOrigins = (value?: AllowedOriginsOption): string[] =>
    [value ?? []].flat().flatMap((entry) => String(entry).split(','));

/**
 * The origins that may read what the development server serves: the developer's own machine, Frontify instances,
 * the instance of the stored login and the ones passed with `--allowedOrigins`.
 */
export const getAllowedOrigins = (additionalOrigins: string[] = []): (string | RegExp)[] => {
    const storedInstanceUrl = Configuration.get('instanceUrl');
    const origins = [storedInstanceUrl, ...additionalOrigins]
        .map((origin) => (origin?.trim() ? toOrigin(origin.trim()) : undefined))
        .filter((origin): origin is string => origin !== undefined);

    return [defaultAllowedOrigins, FRONTIFY_ORIGINS, ...new Set(origins)];
};

export const describeAllowedOrigins = (additionalOrigins: string[] = []): string =>
    [
        'localhost',
        '*.frontify.com',
        ...getAllowedOrigins(additionalOrigins).filter((origin) => typeof origin === 'string'),
    ].join(', ');

export const getDevelopmentServerSecurityOptions = (
    additionalOrigins: string[] = [],
): Pick<ServerOptions, 'cors' | 'fs'> => ({
    cors: { origin: getAllowedOrigins(additionalOrigins) },
    fs: { deny: DENIED_FILES },
});
