/* (c) Copyright Frontify Ltd., all rights reserved. */

import { getAppBridgeBlockStub } from '@frontify/app-bridge/testing';
import { serializeRawToHtmlAsync } from '@frontify/fondue/rte';
import { describe, expect, it } from 'vitest';

import { getDefaultPluginsWithLinkChooser } from './pluginPresets';
import { sanitizeSerializedHtml } from './sanitizeSerializedHtml';

const plugins = getDefaultPluginsWithLinkChooser(getAppBridgeBlockStub({ blockId: 1 }));

const serialize = (nodes: unknown[]): Promise<string> => serializeRawToHtmlAsync(JSON.stringify(nodes), plugins);

const toDocument = (html: string): Document => new DOMParser().parseFromString(html, 'text/html');

const getEventHandlers = (root: ParentNode): string[] =>
    [...root.querySelectorAll('*')].flatMap((element) =>
        element
            .getAttributeNames()
            .filter((name) => name.startsWith('on'))
            .map((name) => element.getAttribute(name) ?? ''),
    );

describe('sanitizeSerializedHtml', () => {
    it('should keep the markup of a regular value', async () => {
        const html = await serialize([
            { type: 'heading1', align: 'center', children: [{ text: 'Title', bold: true, color: 'rgb(1, 2, 3)' }] },
            {
                type: 'p',
                children: [
                    { text: 'Text', italic: true, underline: true, strikethrough: true, code: true, subscript: true },
                    { type: 'a', url: 'https://frontify.com/?a=1&b=2', target: '_blank', children: [{ text: 'link' }] },
                    { type: 'a', chosenLink: { searchResult: { link: '/r/123' } }, children: [{ text: 'internal' }] },
                    { type: 'button', url: 'https://frontify.com', target: '_self', children: [{ text: 'button' }] },
                ],
            },
            { type: 'ul', children: [{ type: 'li', children: [{ type: 'lic', children: [{ text: 'item' }] }] }] },
            { type: 'ol', children: [{ type: 'li', children: [{ type: 'lic', children: [{ text: 'item' }] }] }] },
        ]);

        const sanitized = toDocument(sanitizeSerializedHtml(html));
        for (const anchor of sanitized.querySelectorAll('a')) {
            anchor.removeAttribute('rel');
        }

        expect(sanitized.body.innerHTML).toBe(toDocument(html).body.innerHTML);
    });

    it('should keep the hover styling of a button', async () => {
        const html = await serialize([
            { type: 'p', children: [{ type: 'button', url: 'https://frontify.com', children: [{ text: 'button' }] }] },
        ]);

        const button = toDocument(sanitizeSerializedHtml(html)).querySelector('a');

        expect(button?.getAttribute('onmouseenter')).toMatch(/^this\.setAttribute\('style', '.*-hover\);'\);$/);
        expect(button?.getAttribute('onmouseleave')).toMatch(/^this\.setAttribute\('style', '.*'\);$/);
    });

    it('should keep a checklist item', () => {
        const id = '1b4e28ba-2fa1-11d2-883f-0016d3cca427';
        const html = `<div dir="auto" disabled="" class="tw-flex"><div dir="auto"><input aria-labelledby="${id}" aria-label="checkbox" class="tw-w-4" type="checkbox" tabindex="-1" aria-disabled="true" checked=""></div><span id="${id}" dir="auto" class="tw-flex-1" style="color: red;">item</span></div>`;

        expect(sanitizeSerializedHtml(html)).toBe(html);
    });

    it.each([
        'javascript:alert(1)',
        'JaVaScRiPt:alert(1)',
        ' javascript:alert(1)',
        'java\tscript:alert(1)',
        'data:text/html,x',
    ])('should remove the link %j from a link and a button', async (url) => {
        const html = await serialize([
            {
                type: 'p',
                children: [
                    { type: 'a', url, children: [{ text: 'link' }] },
                    { type: 'a', chosenLink: { searchResult: { link: url } }, children: [{ text: 'internal' }] },
                    { type: 'button', url, children: [{ text: 'button' }] },
                ],
            },
        ]);

        const anchors = [...toDocument(sanitizeSerializedHtml(html)).querySelectorAll('a')];

        expect(anchors.map((anchor) => anchor.textContent)).toEqual(['link', 'internal', 'button']);
        expect(anchors.map((anchor) => anchor.getAttribute('href'))).toEqual([null, null, null]);
    });

    it('should not let a stored value add attributes, event handlers or elements', async () => {
        const html = await serialize([
            {
                type: 'p',
                children: [
                    {
                        type: 'button',
                        url: 'x" onmouseenter="alert(1)"><img src=x onerror=alert(2)><script>alert(3)</script><iframe src="https://attacker.test"></iframe><a href="javascript:alert(4)',
                        target: '_blank" onclick="alert(5)',
                        children: [{ text: 'button', color: 'red" onclick="alert(6)' }],
                    },
                    {
                        type: 'a',
                        url: 'https://frontify.com',
                        target: 'x" onfocus="alert(7)" autofocus="',
                        children: [{ text: 'link' }],
                    },
                ],
            },
        ]);
        // The serializer itself is what makes this necessary.
        expect(html).toContain('onerror=alert(2)');

        const sanitized = toDocument(sanitizeSerializedHtml(html));

        expect(sanitized.querySelector('img, script, iframe')).toBeNull();
        expect(sanitized.querySelector('[autofocus], [onclick], [onfocus], [onerror]')).toBeNull();
        expect(
            getEventHandlers(sanitized).filter((handler) => !handler.startsWith("this.setAttribute('style', '")),
        ).toEqual([]);
        expect(getEventHandlers(sanitized).join('')).not.toContain('alert');
        expect([...sanitized.querySelectorAll('a')].map((anchor) => anchor.getAttribute('target'))).not.toContain('x');
        expect(sanitized.body.innerHTML).not.toContain('javascript:');
    });

    it.each([
        `this.setAttribute('style', 'color: red;'); alert(1);`,
        `this.setAttribute('style', 'color: red;' + alert(1));`,
        `this.setAttribute('style', 'color: red\\'); alert(1); (\\'');`,
        'alert(1)',
    ])('should remove the hover handler %j', (handler) => {
        const anchor = document.createElement('a');
        anchor.setAttribute('onmouseenter', handler);

        expect(sanitizeSerializedHtml(anchor.outerHTML)).toBe('<a target="_self"></a>');
    });

    it('should only keep the hover handlers on a link', () => {
        const html = `<span onmouseenter="this.setAttribute('style', 'color: red;');">text</span>`;

        expect(sanitizeSerializedHtml(html)).toBe('<span>text</span>');
    });

    it('should add rel="noopener" to a link that opens in a new tab', () => {
        expect(sanitizeSerializedHtml('<a href="https://frontify.com" target="_blank">link</a>')).toBe(
            '<a href="https://frontify.com" target="_blank" rel="noopener">link</a>',
        );
    });

    it('should only keep an id that the serializer generated', () => {
        expect(sanitizeSerializedHtml('<span id="location">text</span>')).toBe('<span>text</span>');
    });

    it.each([
        '<input type="text" value="x">',
        '<svg><foreignObject><p>x</p></foreignObject></svg>',
        '<style>a{}</style>',
        '<form action="/x"><p>x</p></form>',
    ])('should remove %s', (html) => {
        const sanitized = toDocument(sanitizeSerializedHtml(`<p>text</p>${html}`));

        expect(sanitized.querySelector('input, foreignObject, style, form')).toBeNull();
        expect(sanitized.querySelector('p')?.textContent).toBe('text');
    });
});
