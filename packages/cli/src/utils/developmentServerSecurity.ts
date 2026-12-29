/* (c) Copyright Frontify Ltd., all rights reserved. */

import { isIPv4 } from 'node:net';

import { type ServerOptions, defaultAllowedOrigins } from 'vite';

import { Configuration } from './configuration';
import { Logger } from './logger';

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

type ResolvedOrigin = { origin: string } | { reason: string };

/**
 * The origin a value stands for, or the reason it cannot be allowed. The one place that decides which values are
 * accepted, for the flag and for the stored login.
 */
const resolveOrigin = (value: string): ResolvedOrigin => {
    if (value.includes('*')) {
        return { reason: 'wildcards are not supported, pass each origin on its own' };
    }

    // `null` is what every sandboxed frame and local file sends, so allowing it would allow any website.
    if (value.toLowerCase() === 'null') {
        return { reason: 'the origin `null` cannot be allowed' };
    }

    let url: URL;
    try {
        url = new URL(value.includes('://') ? value : `https://${value}`);
    } catch {
        return { reason: 'it is not a valid URL or host name' };
    }

    // A URL that is not http or https (`file:`, a browser extension) has the origin `null`.
    if (url.origin === 'null') {
        return { reason: 'only http and https origins can be allowed' };
    }

    // The URL parser reads a number as an IP address: `12345` becomes `0.0.48.57`.
    if (isIPv4(url.hostname) && !value.includes(url.hostname)) {
        return { reason: `it is a number, not a host name (it would allow the address ${url.hostname})` };
    }

    return { origin: url.origin };
};

/**
 * The origins passed with `--allowedOrigins`. The argument parser hands over a string for one flag, a number when
 * the value looks like one and an array when the flag is repeated. An entry that cannot be allowed is left out with
 * a warning. Call this once per start, so that each warning is printed once.
 */
export const parseAllowedOrigins = (value?: AllowedOriginsOption): string[] => {
    const entries = [value ?? []]
        .flat()
        .flatMap((entry) => String(entry).split(','))
        .map((entry) => entry.trim())
        .filter((entry) => entry !== '');
    const origins = new Set<string>();

    for (const entry of new Set(entries)) {
        const resolved = resolveOrigin(entry);
        if ('origin' in resolved) {
            origins.add(resolved.origin);
        } else {
            Logger.warn(`Ignoring --allowedOrigins entry "${entry}": ${resolved.reason}.`);
        }
    }

    return [...origins];
};

/**
 * The origins that may read what the development server serves: the developer's own machine, the instance of the
 * stored login and the ones passed with `--allowedOrigins`. Other Frontify instances are not among them, because
 * every customer can run their own code on theirs.
 */
export const getAllowedOrigins = (additionalOrigins: string[] = []): (string | RegExp)[] => {
    const storedInstanceUrl = Configuration.get('instanceUrl');
    const origins = [storedInstanceUrl, ...additionalOrigins]
        .map((value) => value?.trim())
        .filter((value): value is string => Boolean(value))
        .map((value) => resolveOrigin(value))
        .flatMap((resolved) => ('origin' in resolved ? [resolved.origin] : []));

    return [defaultAllowedOrigins, ...new Set(origins)];
};

export const describeAllowedOrigins = (additionalOrigins: string[] = []): string =>
    ['localhost', ...getAllowedOrigins(additionalOrigins).filter((origin) => typeof origin === 'string')].join(', ');

export const getDevelopmentServerSecurityOptions = (
    additionalOrigins: string[] = [],
): Pick<ServerOptions, 'cors' | 'fs'> => ({
    cors: { origin: getAllowedOrigins(additionalOrigins) },
    fs: { deny: DENIED_FILES },
});
