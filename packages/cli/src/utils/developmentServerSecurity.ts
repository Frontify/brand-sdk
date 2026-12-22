/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type ServerOptions } from 'vite';

import { Configuration } from './configuration';

const LOOPBACK_ORIGINS = /^https?:\/\/(?:(?:[^:]+\.)?localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/;
const FRONTIFY_ORIGINS = /^https:\/\/(?:[a-z0-9-]+\.)+frontify\.com$/i;

// Vite's defaults, plus the files the app templates and npm keep credentials in.
const DENIED_FILES = ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '.secret.json', '.npmrc'];

const toOrigin = (value: string): string | undefined => {
    try {
        return new URL(value.includes('://') ? value : `https://${value}`).origin;
    } catch {
        return undefined;
    }
};

/**
 * The origins that may read what the development server serves: the developer's own machine, Frontify instances,
 * the instance of the stored login and the ones passed with `--allowedOrigins`.
 */
export const getAllowedOrigins = (additionalOrigins: string[] = []): (string | RegExp)[] => {
    const storedInstanceUrl = Configuration.get('instanceUrl');
    const origins = [storedInstanceUrl, ...additionalOrigins]
        .map((origin) => (origin?.trim() ? toOrigin(origin.trim()) : undefined))
        .filter((origin): origin is string => origin !== undefined);

    return [LOOPBACK_ORIGINS, FRONTIFY_ORIGINS, ...new Set(origins)];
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
