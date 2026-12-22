/* (c) Copyright Frontify Ltd., all rights reserved. */

import pc from 'picocolors';

import { getStoredAccessToken } from './credentials';
import { HttpClient } from './httpClient';
import { Logger } from './logger';

export interface UserInfo {
    name: string;
    email: string;
}

export const getUser = async (instanceUrl: string, token?: string): Promise<UserInfo | undefined> => {
    const accessToken = token || getStoredAccessToken(instanceUrl);

    try {
        if (!accessToken) {
            throw new Error('No access token for this instance.');
        }

        const httpClient = new HttpClient(instanceUrl);
        const user = await httpClient.post<{ data: { currentUser: UserInfo } }>(
            '/graphql',
            { query: '{ currentUser { email name } }' },
            { headers: { Authorization: `Bearer ${accessToken}` } },
        );
        return user.data.currentUser;
    } catch {
        Logger.error(
            `You are currently not logged in. You can use the command ${pc.bold('frontify-cli login')} to log in.`,
        );
        return undefined;
    }
};
