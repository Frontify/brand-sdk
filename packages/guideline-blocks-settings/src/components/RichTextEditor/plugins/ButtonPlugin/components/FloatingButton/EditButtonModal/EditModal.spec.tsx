/* (c) Copyright Frontify Ltd., all rights reserved. */

import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { EditModal } from './EditModal';

const URL_ID = 'floating-button-edit-url';

vi.mock('@frontify/fondue/rte', async () => {
    const actual: object = await vi.importActual('@frontify/fondue/rte');
    return {
        ...actual,
        useEditorRef: () => ({}),
    };
});

const { store } = vi.hoisted(() => ({ store: { url: 'https://frontify.com' } }));

vi.mock('../floatingButtonStore', async () => {
    const actual: object = await vi.importActual('../floatingButtonStore');
    return {
        ...actual,
        floatingButtonSelectors: { url: () => store.url },
    };
});

describe('EditModal', () => {
    it('should render the url as an anchor tag', () => {
        const { getByTestId } = render(<EditModal />);
        expect(getByTestId(URL_ID).tagName).toBe('A');
        expect(getByTestId(URL_ID).getAttribute('href')).toBe('https://frontify.com');
        expect(getByTestId(URL_ID).innerText).toBe('https://frontify.com');
    });

    it('should show a stored script url without linking to it', () => {
        store.url = 'javascript:alert(1)';

        const { getByTestId } = render(<EditModal />);

        expect(getByTestId(URL_ID).hasAttribute('href')).toBe(false);
        expect(getByTestId(URL_ID).textContent).toBe('javascript:alert(1)');

        store.url = 'https://frontify.com';
    });
});
