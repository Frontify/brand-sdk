/* (c) Copyright Frontify Ltd., all rights reserved. */

import { beforeEach, describe, expect, test, vi } from 'vitest';

import type * as Vite from 'vite';

vi.mock('vite', async (importOriginal) => ({
    ...(await importOriginal<typeof Vite>()),
    createServer: vi.fn(),
}));

vi.mock('esbuild', () => ({
    context: vi.fn().mockResolvedValue({ rebuild: vi.fn().mockResolvedValue(undefined) }),
}));

vi.mock('../../src/utils/getPackageVersion', () => ({
    getAppBridgeVersion: vi.fn(),
    getAppBridgeThemeVersion: vi.fn(),
    getReactVersion: vi.fn(),
}));

vi.mock('../../src/utils/vitePlugins', () => ({
    reactBareExternalPlugin: vi.fn(() => ({ name: 'mock-plugin' })),
}));

const { createServer } = await import('vite');
const { BlockDevelopmentServer } = await import('../../src/servers/blockDevelopmentServer');
const { PlatformAppDevelopmentServer } = await import('../../src/servers/platformAppDevelopmentServer');
const { ThemeDevelopmentServer } = await import('../../src/servers/themeDevelopmentServer');

type Handler = (
    req: { url?: string; headers: Record<string, string> },
    res: { setHeader: ReturnType<typeof vi.fn>; writeHead: ReturnType<typeof vi.fn>; end: ReturnType<typeof vi.fn> },
    next: () => void,
) => void;

const handlers = new Map<string, Handler>();

const getServerOptions = () => vi.mocked(createServer).mock.calls[0][0]?.server;

const isAllowed = (origin: string): boolean => {
    const cors = getServerOptions()?.cors;
    const allowed = typeof cors === 'object' && Array.isArray(cors.origin) ? cors.origin : [];
    return allowed.some((entry) => (typeof entry === 'string' ? entry === origin : entry.test(origin)));
};

describe.each([
    ['BlockDevelopmentServer', () => new BlockDevelopmentServer('src/index.tsx', 5600, false, ['brand.example.test'])],
    ['ThemeDevelopmentServer', () => new ThemeDevelopmentServer('src/index.tsx', 5600, false, ['brand.example.test'])],
    [
        'PlatformAppDevelopmentServer',
        () => new PlatformAppDevelopmentServer('src/index.ts', 5600, ['brand.example.test']),
    ],
])('%s', (_name, createDevelopmentServer) => {
    beforeEach(async () => {
        vi.clearAllMocks();
        handlers.clear();
        vi.mocked(createServer).mockResolvedValue({
            middlewares: {
                use: vi.fn((path: string, handler: Handler) => {
                    handlers.set(path, handler);
                }),
            },
            listen: vi.fn().mockResolvedValue({ printUrls: vi.fn() }),
        } as unknown as Awaited<ReturnType<typeof createServer>>);

        await createDevelopmentServer().serve();
    });

    test('should only allow trusted origins to read what it serves', () => {
        expect(isAllowed('http://localhost:3000')).toBe(true);
        expect(isAllowed('https://brand.example.test')).toBe(true);
        expect(isAllowed('https://weare.frontify.com')).toBe(false);
        expect(isAllowed('https://attacker.test')).toBe(false);
    });

    test('should not serve the files that hold credentials', () => {
        expect(getServerOptions()?.fs?.deny).toEqual(
            expect.arrayContaining(['.secret.json', '.npmrc', '.env', '*.{crt,pem,key,p12,pfx,cer,der}']),
        );
    });

    test('should not answer its own routes with a wildcard CORS header', () => {
        for (const handler of handlers.values()) {
            const res = { setHeader: vi.fn(), writeHead: vi.fn(), end: vi.fn() };

            handler({ url: '/', headers: { host: 'localhost:5600' } }, res, vi.fn());

            expect(res.writeHead).toHaveBeenCalledWith(200);
            expect(res.setHeader).not.toHaveBeenCalledWith('Access-Control-Allow-Origin', expect.anything());
        }
    });
});
