/* (c) Copyright Frontify Ltd., all rights reserved. */

import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { type ViteDevServer, createServer } from 'vite';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';

import { Configuration } from '../../src/utils/configuration';
import {
    describeAllowedOrigins,
    getAllowedOrigins,
    getDevelopmentServerSecurityOptions,
} from '../../src/utils/developmentServerSecurity';

const isAllowed = (origin: string, additionalOrigins?: string[]): boolean =>
    getAllowedOrigins(additionalOrigins).some((allowed) =>
        typeof allowed === 'string' ? allowed === origin : allowed.test(origin),
    );

describe('developmentServerSecurity', () => {
    describe('getAllowedOrigins', () => {
        test.each([
            'http://localhost:5600',
            'http://127.0.0.1:3000',
            'https://weare.frontify.com',
            'https://brand.eu.frontify.com',
        ])('should allow %s', (origin) => {
            expect(isAllowed(origin)).toBe(true);
        });

        test.each([
            'https://attacker.test',
            'https://frontify.com.attacker.test',
            'https://attacker-frontify.com',
            'http://weare.frontify.com',
            'https://weare.frontify.com.attacker.test',
            'null',
        ])('should not allow %s', (origin) => {
            expect(isAllowed(origin)).toBe(false);
        });

        test('should allow the instance of the stored login', () => {
            const oldInstanceUrl = Configuration.get('instanceUrl') ?? '';
            Configuration.set('instanceUrl', 'brand.example.test');

            expect(isAllowed('https://brand.example.test')).toBe(true);
            expect(describeAllowedOrigins()).toBe('localhost, *.frontify.com, https://brand.example.test');

            Configuration.set('instanceUrl', oldInstanceUrl);
        });

        test('should allow the origins passed in addition', () => {
            const additionalOrigins = ['guidelines.example.test', ' https://other.example.test:8443/path ', ''];

            expect(isAllowed('https://guidelines.example.test', additionalOrigins)).toBe(true);
            expect(isAllowed('https://other.example.test:8443', additionalOrigins)).toBe(true);
            expect(isAllowed('https://attacker.test', additionalOrigins)).toBe(false);
        });
    });

    describe('a development server with the security options', () => {
        let projectPath: string;
        let server: ViteDevServer;
        let baseUrl: string;

        const request = (path: string, origin: string) => fetch(`${baseUrl}${path}`, { headers: { Origin: origin } });

        beforeAll(async () => {
            projectPath = realpathSync(mkdtempSync(join(tmpdir(), 'frontify-cli-dev-server-')));
            writeFileSync(join(projectPath, 'index.ts'), 'export const value = 1;');
            writeFileSync(join(projectPath, '.secret.json'), JSON.stringify({ API_KEY: 'some_secret' }));
            writeFileSync(join(projectPath, '.npmrc'), '//registry.npmjs.org/:_authToken=some_secret');

            server = await createServer({
                root: projectPath,
                configFile: false,
                appType: 'custom',
                logLevel: 'silent',
                server: { port: 0, host: 'localhost', ...getDevelopmentServerSecurityOptions() },
            });
            // Registered after creation, like the `/_entrypoint` route of the block and theme servers.
            server.middlewares.use('/_entrypoint', (_req, res) => {
                res.setHeader('Content-Type', 'application/json');
                res.end('{}');
            });
            await server.listen();
            const address = server.httpServer?.address();
            if (!address || typeof address === 'string') {
                throw new Error('The development server did not report a port.');
            }
            baseUrl = `http://localhost:${address.port}`;
        });

        afterAll(async () => {
            await server.close();
            rmSync(projectPath, { recursive: true, force: true });
        });

        test.each(['/index.ts', '/@vite/client', '/_entrypoint'])(
            'should let a Frontify page read %s',
            async (path) => {
                const response = await request(path, 'https://weare.frontify.com');

                expect(response.status).toBe(200);
                expect(response.headers.get('Access-Control-Allow-Origin')).toBe('https://weare.frontify.com');
            },
        );

        test.each(['/index.ts', '/@vite/client', '/_entrypoint'])(
            'should not let an unrelated origin read %s',
            async (path) => {
                const response = await request(path, 'https://attacker.test');

                expect(response.headers.get('Access-Control-Allow-Origin')).toBeNull();
            },
        );

        test.each(['/.secret.json', '/.secret.json?raw', '/.secret.json?import', '/.npmrc?raw', '@fs'])(
            'should not serve the credentials file requested as %s',
            async (path) => {
                const requestPath = path === '@fs' ? `/@fs${projectPath}/.secret.json` : path;
                const response = await request(requestPath, 'http://localhost:5600');

                expect(response.status).toBeGreaterThanOrEqual(400);
                expect(await response.text()).not.toContain('some_secret');
            },
        );
    });
});
