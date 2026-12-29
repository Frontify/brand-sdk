/* (c) Copyright Frontify Ltd., all rights reserved. */

import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { type ViteDevServer, createServer, resolveConfig } from 'vite';
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';

import { Configuration } from '../../src/utils/configuration';
import {
    describeAllowedOrigins,
    getAllowedOrigins,
    getDevelopmentServerSecurityOptions,
    parseAllowedOrigins,
} from '../../src/utils/developmentServerSecurity';
import { Logger } from '../../src/utils/logger';

const isAllowed = (origin: string, additionalOrigins?: string[]): boolean =>
    getAllowedOrigins(additionalOrigins).some((allowed) =>
        typeof allowed === 'string' ? allowed === origin : allowed.test(origin),
    );

describe('developmentServerSecurity', () => {
    describe('getAllowedOrigins', () => {
        test.each(['http://localhost:5600', 'http://127.0.0.1:3000'])('should allow %s', (origin) => {
            expect(isAllowed(origin)).toBe(true);
        });

        test.each([
            'https://attacker.test',
            'https://frontify.com.attacker.test',
            'https://attacker-frontify.com',
            'http://weare.frontify.com',
            'https://weare.frontify.com.attacker.test',
            'null',
            'https://weare.frontify.com',
            'https://brand.eu.frontify.com',
            'https://frontify.com',
            'https://weare.frontifyxcom',
            'https://weare.frontify.com:8443',
        ])('should not allow %s', (origin) => {
            expect(isAllowed(origin)).toBe(false);
        });

        test('should allow the instance of the stored login', () => {
            const oldInstanceUrl = Configuration.get('instanceUrl') ?? '';
            Configuration.set('instanceUrl', 'weare.frontify.com');

            expect(isAllowed('https://weare.frontify.com')).toBe(true);
            expect(isAllowed('https://another.frontify.com')).toBe(false);
            expect(isAllowed('https://weare.frontify.com:8443')).toBe(false);
            expect(describeAllowedOrigins()).toBe('localhost, https://weare.frontify.com');

            Configuration.set('instanceUrl', oldInstanceUrl);
        });

        test('should allow the origins passed in addition', () => {
            const additionalOrigins = ['guidelines.example.test', ' https://other.example.test:8443/path ', ''];

            expect(isAllowed('https://guidelines.example.test', additionalOrigins)).toBe(true);
            expect(isAllowed('https://other.example.test:8443', additionalOrigins)).toBe(true);
            expect(isAllowed('https://attacker.test', additionalOrigins)).toBe(false);
        });

        test.each(['file:///some/page.html', 'chrome-extension://abcdefghijklmnop', 'null'])(
            'should not allow the origin null when %s is passed in addition',
            (additionalOrigin) => {
                expect(isAllowed('null', [additionalOrigin])).toBe(false);
                expect(getAllowedOrigins([additionalOrigin])).not.toContain('null');
            },
        );
    });

    describe('parseAllowedOrigins', () => {
        const warnSpy = vi.spyOn(Logger, 'warn').mockImplementation(() => {});

        beforeEach(() => {
            warnSpy.mockClear();
        });

        test('should return no origins when the flag is not passed', () => {
            expect(parseAllowedOrigins()).toEqual([]);
            expect(warnSpy).not.toHaveBeenCalled();
        });

        test('should split a string at the commas and print nothing for valid entries', () => {
            expect(
                parseAllowedOrigins('brand.example.test, https://guidelines.example.test:8443/path,weare.frontify.com'),
            ).toEqual([
                'https://brand.example.test',
                'https://guidelines.example.test:8443',
                'https://weare.frontify.com',
            ]);
            expect(warnSpy).not.toHaveBeenCalled();
        });

        test('should accept an IP address that was written as one', () => {
            expect(parseAllowedOrigins('http://192.168.1.20:3000')).toEqual(['http://192.168.1.20:3000']);
            expect(warnSpy).not.toHaveBeenCalled();
        });

        test('should accept the values of a repeated flag and skip empty and repeated entries', () => {
            expect(
                parseAllowedOrigins(['brand.example.test,guidelines.example.test,', 'brand.example.test', '']),
            ).toEqual(['https://brand.example.test', 'https://guidelines.example.test']);
            expect(warnSpy).not.toHaveBeenCalled();
        });

        test.each([
            ['*.frontify.com', 'wildcards are not supported, pass each origin on its own'],
            ['https://*.example.test', 'wildcards are not supported, pass each origin on its own'],
            ['not a host', 'it is not a valid URL or host name'],
            ['https://', 'it is not a valid URL or host name'],
            ['null', 'the origin `null` cannot be allowed'],
            ['file:///some/page.html', 'only http and https origins can be allowed'],
            ['chrome-extension://abcdefghijklmnop', 'only http and https origins can be allowed'],
            [12345, 'it is a number, not a host name (it would allow the address 0.0.48.57)'],
            ['0x7f000001', 'it is a number, not a host name (it would allow the address 127.0.0.1)'],
        ])('should leave out %j with one warning that names the entry and the reason', (entry, reason) => {
            expect(parseAllowedOrigins(entry)).toEqual([]);
            expect(warnSpy).toHaveBeenCalledOnce();
            expect(warnSpy).toHaveBeenCalledWith(`Ignoring --allowedOrigins entry "${entry}": ${reason}.`);
        });

        test('should keep the valid entries next to rejected ones and warn once per rejected entry', () => {
            expect(parseAllowedOrigins(['brand.example.test,*.frontify.com', 12345, '*.frontify.com'])).toEqual([
                'https://brand.example.test',
            ]);
            expect(warnSpy).toHaveBeenCalledTimes(2);
        });

        test('should give origins that the server options and the description take over unchanged', () => {
            const origins = parseAllowedOrigins('brand.example.test,*.frontify.com');
            warnSpy.mockClear();

            expect(getAllowedOrigins(origins)).toEqual([expect.any(RegExp), 'https://brand.example.test']);
            expect(getDevelopmentServerSecurityOptions(origins).cors).toEqual({ origin: getAllowedOrigins(origins) });
            expect(describeAllowedOrigins(origins)).toBe('localhost, https://brand.example.test');
            expect(warnSpy).not.toHaveBeenCalled();
        });

        test('should not warn about the stored login in the words of the flag', () => {
            const oldInstanceUrl = Configuration.get('instanceUrl') ?? '';
            Configuration.set('instanceUrl', '*.frontify.com');

            expect(parseAllowedOrigins('brand.example.test')).toEqual(['https://brand.example.test']);
            expect(getAllowedOrigins(['https://brand.example.test'])).toEqual([
                expect.any(RegExp),
                'https://brand.example.test',
            ]);
            expect(warnSpy).not.toHaveBeenCalled();

            Configuration.set('instanceUrl', oldInstanceUrl);
        });
    });

    describe('getDevelopmentServerSecurityOptions', () => {
        test('should keep every file pattern that Vite denies by default', async () => {
            const { server } = await resolveConfig({ configFile: false, logLevel: 'silent' }, 'serve');

            expect(server.fs.deny.length).toBeGreaterThan(0);
            expect(getDevelopmentServerSecurityOptions().fs?.deny).toEqual(
                expect.arrayContaining([...server.fs.deny, '.secret.json']),
            );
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
            writeFileSync(join(projectPath, 'server.key'), 'some_secret');
            writeFileSync(join(projectPath, '.yarnrc.yml'), 'npmAuthToken: some_secret');

            server = await createServer({
                root: projectPath,
                configFile: false,
                appType: 'custom',
                logLevel: 'silent',
                server: {
                    port: 0,
                    host: 'localhost',
                    ...getDevelopmentServerSecurityOptions(['weare.frontify.com']),
                },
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
            'should let a page on an allowed Frontify instance read %s',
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

        test.each(['https://another.frontify.com', 'null'])(
            'should not let the origin %s read what it serves',
            async (origin) => {
                const response = await request('/index.ts', origin);

                expect(response.headers.get('Access-Control-Allow-Origin')).toBeNull();
            },
        );

        test.each([
            '/.secret.json',
            '/.secret.json?raw',
            '/.secret.json?import',
            '/.npmrc?raw',
            '/server.key?raw',
            '/.yarnrc.yml?raw',
            '@fs',
        ])('should not serve the credentials file requested as %s', async (path) => {
            const requestPath = path === '@fs' ? `/@fs${projectPath}/.secret.json` : path;
            const response = await request(requestPath, 'http://localhost:5600');

            expect(response.status).toBeGreaterThanOrEqual(400);
            expect(await response.text()).not.toContain('some_secret');
        });
    });
});
