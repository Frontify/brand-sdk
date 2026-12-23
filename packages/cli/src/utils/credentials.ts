/* (c) Copyright Frontify Ltd., all rights reserved. */

import { Configuration } from './configuration';
import { getValidInstanceUrl } from './url';

type Credentials = {
    instanceUrl: string | undefined;
    accessToken: string | undefined;
};

/**
 * The access token of the stored login, but only for the instance that issued it.
 */
export const getStoredAccessToken = (instanceUrl: string): string | undefined => {
    const storedInstanceUrl = Configuration.get('instanceUrl');
    if (!storedInstanceUrl || storedInstanceUrl !== instanceUrl) {
        return undefined;
    }

    return Configuration.get('tokens.access_token');
};

/**
 * Resolves the instance and the access token a command talks to. An explicit `--token` goes to the explicit
 * `--instance`. The stored token is never paired with an instance other than the one the user logged in to.
 */
export const getCredentials = (token?: string, instance?: string): Credentials => {
    const storedInstanceUrl = Configuration.get('instanceUrl');
    const instanceUrl = instance ? getValidInstanceUrl(instance) : storedInstanceUrl;

    if (token || !instanceUrl) {
        return { instanceUrl, accessToken: token };
    }

    if (instanceUrl !== storedInstanceUrl) {
        throw new Error(
            `No access token for "${instanceUrl}". ${
                storedInstanceUrl ? `You are logged in to "${storedInstanceUrl}". ` : ''
            }Pass --token=<token> for this instance, or log in to it with "frontify-cli login".`,
        );
    }

    return { instanceUrl, accessToken: getStoredAccessToken(instanceUrl) };
};
