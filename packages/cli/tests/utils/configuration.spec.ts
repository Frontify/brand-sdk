/* (c) Copyright Frontify Ltd., all rights reserved. */

import { chmodSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, describe, expect, test, vi } from 'vitest';

import { Configuration } from '../../src/utils/configuration';

const getConfigurationFile = (): string => {
    // The file only exists once a value was written. `tests/setup.ts` keeps it in a temporary directory.
    Configuration.set('instanceUrl', 'testing.frontify.test');
    return (Configuration as unknown as { conf: { path: string } }).conf.path;
};

const isPosix = process.platform !== 'win32';

describe('Configuration', () => {
    afterEach(() => {
        Configuration.delete('tokens');
        Configuration.delete('instanceUrl');
        vi.resetModules();
    });

    test.runIf(isPosix)('should write a file that only its owner can read', () => {
        const file = getConfigurationFile();
        Configuration.set('tokens', { access_token: 'some_access_token' });

        expect(statSync(file).mode & 0o777).toBe(0o600);
    });

    test.runIf(isPosix)('should restrict a file that an earlier version left readable by others', async () => {
        const file = getConfigurationFile();
        chmodSync(file, 0o644);

        vi.resetModules();
        await import('../../src/utils/configuration');

        expect(statSync(file).mode & 0o777).toBe(0o600);
    });

    test('should remove a refresh token that an earlier version stored', async () => {
        const file = getConfigurationFile();
        writeFileSync(
            file,
            JSON.stringify({ tokens: { access_token: 'some_access_token', refresh_token: 'some_refresh_token' } }),
        );

        vi.resetModules();
        const { Configuration: ReloadedConfiguration } = await import('../../src/utils/configuration');

        expect(ReloadedConfiguration.get('tokens')).toEqual({ access_token: 'some_access_token' });
        expect(readFileSync(file, 'utf8')).not.toContain('some_refresh_token');
        expect(readdirSync(join(file, '..'))).toEqual(['config.json']);
    });
});
