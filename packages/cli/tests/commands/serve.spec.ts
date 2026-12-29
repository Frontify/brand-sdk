/* (c) Copyright Frontify Ltd., all rights reserved. */

import { beforeEach, describe, expect, test, vi } from 'vitest';

import { Logger } from '../../src/utils/logger';

const { blockServer, themeServer, platformAppServer, serve } = vi.hoisted(() => ({
    blockServer: vi.fn(),
    themeServer: vi.fn(),
    platformAppServer: vi.fn(),
    serve: vi.fn(),
}));

vi.mock('../../src/servers/blockDevelopmentServer', () => ({
    BlockDevelopmentServer: class {
        serve = serve;
        constructor(...parameters: unknown[]) {
            blockServer(...parameters);
        }
    },
}));

vi.mock('../../src/servers/themeDevelopmentServer', () => ({
    ThemeDevelopmentServer: class {
        serve = serve;
        constructor(...parameters: unknown[]) {
            themeServer(...parameters);
        }
    },
}));

vi.mock('../../src/servers/platformAppDevelopmentServer', () => ({
    PlatformAppDevelopmentServer: class {
        serve = serve;
        constructor(...parameters: unknown[]) {
            platformAppServer(...parameters);
        }
    },
}));

const { createDevelopmentServer, createDevelopmentServerForPlatformApp, createDevelopmentServerForTheme } =
    await import('../../src/commands/serve');

describe('Serve command', () => {
    const infoSpy = vi.spyOn(Logger, 'info').mockImplementation(() => {});

    beforeEach(() => {
        vi.clearAllMocks();
    });

    test('should start the block server with the additional allowed origins', async () => {
        await createDevelopmentServer('src/index.ts', 5600, false, ['brand.example.test']);

        expect(blockServer).toHaveBeenCalledWith('src/index.ts', 5600, false, ['brand.example.test']);
        expect(serve).toHaveBeenCalledOnce();
    });

    test('should start the theme server with the additional allowed origins', async () => {
        await createDevelopmentServerForTheme('src/index.ts', 5600, true, ['brand.example.test']);

        expect(themeServer).toHaveBeenCalledWith('src/index.ts', 5600, true, ['brand.example.test']);
        expect(serve).toHaveBeenCalledOnce();
    });

    test('should start the platform app server with the additional allowed origins', async () => {
        await createDevelopmentServerForPlatformApp('src/index.ts', 5600, ['brand.example.test']);

        expect(platformAppServer).toHaveBeenCalledWith('src/index.ts', 5600, ['brand.example.test']);
        expect(serve).toHaveBeenCalledOnce();
    });

    test('should start the servers without additional allowed origins by default', async () => {
        await createDevelopmentServer('src/index.ts', 5600, false);
        await createDevelopmentServerForTheme('src/index.ts', 5600, false);
        await createDevelopmentServerForPlatformApp('src/index.ts', 5600);

        expect(blockServer).toHaveBeenCalledWith('src/index.ts', 5600, false, []);
        expect(themeServer).toHaveBeenCalledWith('src/index.ts', 5600, false, []);
        expect(platformAppServer).toHaveBeenCalledWith('src/index.ts', 5600, []);
    });

    test('should tell the developer which origins can load the app', async () => {
        await createDevelopmentServer('src/index.ts', 5600, false, ['brand.example.test']);

        expect(infoSpy).toHaveBeenCalledWith(
            expect.stringContaining('these origins can load the app: localhost, https://brand.example.test.'),
        );
        expect(infoSpy).toHaveBeenCalledWith(expect.stringContaining('--allowedOrigins'));
    });

    test('should tell the developer how to open the app on an instance when only localhost is allowed', async () => {
        await createDevelopmentServer('src/index.ts', 5600, false);

        expect(infoSpy).toHaveBeenCalledWith(expect.stringContaining('Only pages on localhost can load the app'));
        expect(infoSpy).toHaveBeenCalledWith(expect.stringContaining('frontify-cli login'));
        expect(infoSpy).toHaveBeenCalledWith(expect.stringContaining('--allowedOrigins'));
    });
});
