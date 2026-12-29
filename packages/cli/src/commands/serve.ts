/* (c) Copyright Frontify Ltd., all rights reserved. */

import { BlockDevelopmentServer } from '../servers/blockDevelopmentServer';
import { PlatformAppDevelopmentServer } from '../servers/platformAppDevelopmentServer';
import { ThemeDevelopmentServer } from '../servers/themeDevelopmentServer';
import { describeAllowedOrigins, getAllowedOrigins } from '../utils/developmentServerSecurity';
import { Logger } from '../utils/logger';

const hasInstanceOrigin = (allowedOrigins: string[]): boolean =>
    getAllowedOrigins(allowedOrigins).some((origin) => typeof origin === 'string');

const logAllowedOrigins = (allowedOrigins: string[]): void => {
    if (!hasInstanceOrigin(allowedOrigins)) {
        Logger.info(
            'Only pages on localhost can load the app. Log in with `frontify-cli login` or pass your Frontify instance with --allowedOrigins to open it there.',
        );
        return;
    }

    Logger.info(
        `Pages on these origins can load the app: ${describeAllowedOrigins(allowedOrigins)}. Use --allowedOrigins to add more.`,
    );
};

export const createDevelopmentServer = async (
    entryFilePath: string,
    port: number,
    allowExternal: boolean,
    allowedOrigins: string[] = [],
): Promise<void> => {
    Logger.info('Starting the development server...');
    logAllowedOrigins(allowedOrigins);

    const developmentServer = new BlockDevelopmentServer(entryFilePath, port, allowExternal, allowedOrigins);
    await developmentServer.serve();
};

export const createDevelopmentServerForTheme = async (
    entryFilePath: string,
    port: number,
    allowExternal: boolean,
    allowedOrigins: string[] = [],
): Promise<void> => {
    Logger.info('Starting the development server for theme...');
    logAllowedOrigins(allowedOrigins);

    const developmentServer = new ThemeDevelopmentServer(entryFilePath, port, allowExternal, allowedOrigins);
    await developmentServer.serve();
};

export const createDevelopmentServerForPlatformApp = async (
    entryFilePath: string,
    port: number,
    allowedOrigins: string[] = [],
): Promise<void> => {
    Logger.info('Starting the development server for Apps...');
    logAllowedOrigins(allowedOrigins);

    const developmentServer = new PlatformAppDevelopmentServer(entryFilePath, port, allowedOrigins);
    await developmentServer.serve();
};
