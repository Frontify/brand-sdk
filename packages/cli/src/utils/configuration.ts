/* (c) Copyright Frontify Ltd., all rights reserved. */

import { chmodSync, existsSync } from 'node:fs';

import Conf from 'conf';

// The configuration file holds the access token of the logged-in user, so only its owner may read it.
const CONFIG_FILE_MODE = 0o600;

export class Configuration {
    private static readonly conf = new Conf<Record<string, string | undefined>>({
        projectName: 'frontify-cli',
        configFileMode: CONFIG_FILE_MODE,
    });

    static {
        this.restrictExistingFile();
    }

    /**
     * Earlier versions created the file readable by every local user and stored a refresh token the CLI never uses.
     */
    private static restrictExistingFile(): void {
        try {
            if (existsSync(this.conf.path)) {
                chmodSync(this.conf.path, CONFIG_FILE_MODE);
            }
            if (this.conf.has('tokens.refresh_token')) {
                this.conf.delete('tokens.refresh_token');
            }
        } catch {
            // Best effort: the file may be read-only, or the platform may not support POSIX permissions.
        }
    }

    static set(key: string, value: unknown): void {
        this.conf.set(key, value);
    }

    static get(key: string): string | undefined {
        return this.conf.get(key, undefined);
    }

    static delete(key: string): void {
        return this.conf.delete(key);
    }
}
