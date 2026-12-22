/* (c) Copyright Frontify Ltd., all rights reserved. */

import { getAppBridgeBlockStub } from '@frontify/app-bridge/testing';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { getDefaultPluginsWithLinkChooser } from './pluginPresets';
import { SerializedText } from './SerializedText';

const RTE_HTML_TEST_ID = 'rte-content-html';

const plugins = getDefaultPluginsWithLinkChooser(getAppBridgeBlockStub({ blockId: 1 }));

describe('SerializedText', () => {
    it('should render the links of a stored value', async () => {
        const value = JSON.stringify([
            {
                type: 'p',
                children: [
                    { type: 'a', url: 'https://frontify.com', target: '_blank', children: [{ text: 'link' }] },
                    { type: 'button', url: '/r/123', target: '_self', children: [{ text: 'button' }] },
                ],
            },
        ]);

        render(<SerializedText value={value} plugins={plugins} />);

        const link = await screen.findByText('link');

        expect(link.closest('a')?.getAttribute('href')).toBe('https://frontify.com');
        expect(screen.getByText('link').closest('a')?.getAttribute('rel')).toBe('noopener');
        expect(screen.getByText('button').closest('a')?.getAttribute('href')).toBe('/r/123');
    });

    it('should not render a stored script link or injected markup', async () => {
        const value = JSON.stringify([
            {
                type: 'p',
                children: [
                    { type: 'a', url: 'javascript:alert(1)', children: [{ text: 'link' }] },
                    { type: 'button', url: '"><img src="x" onerror="alert(2)">', children: [{ text: 'button' }] },
                ],
            },
        ]);

        render(<SerializedText value={value} plugins={plugins} />);

        const link = await screen.findByText('link');

        expect(link.closest('a')?.hasAttribute('href')).toBe(false);
        expect(screen.getByTestId(RTE_HTML_TEST_ID).querySelector('img, [onerror]')).toBeNull();
        expect(screen.getByTestId(RTE_HTML_TEST_ID).innerHTML).not.toContain('javascript:');
    });

    it('should not render an empty value', async () => {
        const { container } = render(<SerializedText value="" plugins={plugins} />);

        await Promise.resolve();

        expect(container.querySelector(`[data-test-id="${RTE_HTML_TEST_ID}"]`)).toBeNull();
    });
});
