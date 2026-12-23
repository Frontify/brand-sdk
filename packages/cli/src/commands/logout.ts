/* (c) Copyright Frontify Ltd., all rights reserved. */

import { Configuration } from '../utils/configuration';
import { Logger } from '../utils/logger';

export const logoutUser = (): void => {
    Configuration.delete('tokens');
    Logger.info('You are now logged out.');
    Logger.info(
        'The access token was removed from this machine. It is not revoked on the Frontify instance and stays valid there until it expires.',
    );
};
