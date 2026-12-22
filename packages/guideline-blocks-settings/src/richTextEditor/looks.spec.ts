/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it } from 'vitest';

import { bulletListLook, linkLook, numberedListLook, textStyleLook } from './looks';

describe('textStyleLook', () => {
    it('should name the image styles with dashes in their theme variables', () => {
        expect(textStyleLook.imageTitle?.fontSize).toBe('var(--f-theme-settings-image-title-font-size)');
    });
});

describe('linkLook', () => {
    it('should read the link text decoration from the link theme variable', () => {
        expect(linkLook.text?.textDecoration).toBe('var(--f-theme-settings-link-text-decoration)');
    });

    it('should fall back to transparent and currentColor for the button colours', () => {
        const button = linkLook.button?.primary;

        expect(button?.backgroundColor).toBe('var(--f-theme-settings-button-primary-background-color, transparent)');
        expect(button?.color).toBe('var(--f-theme-settings-button-primary-color, currentColor)');
    });

    it('should give the hover colours no fallback', () => {
        expect(linkLook.button?.primary?.hover?.backgroundColor).toBe(
            'var(--f-theme-settings-button-primary-background-color-hover)',
        );
    });
});

describe('bulletListLook', () => {
    it('should keep the legacy marker and size fallbacks', () => {
        expect(bulletListLook[0]?.marker).toBe("var(--f-theme-settings-list-bullet1-shape, '•')");
        expect(bulletListLook[0]?.size).toBe('var(--f-theme-settings-list-bullet1-size, 1em)');
    });

    it('should give the first level the same room from the body line box as a nested level', () => {
        expect(bulletListLook[0]?.indent).toBe('calc(25px - calc(0.5lh - 0.175em))');
        expect(bulletListLook[0]?.gap).toBe('calc(0.5lh - 0.175em)');
    });

    it('should give a nested level the legacy room from its parent item from the body line box', () => {
        expect(bulletListLook[1]?.indent).toBe('calc(25px - calc(0.5lh - 0.175em))');
    });

    it('should give the third level the same nested room and gap as the first', () => {
        expect(bulletListLook[2]?.indent).toBe('calc(25px - calc(0.5lh - 0.175em))');
        expect(bulletListLook[2]?.gap).toBe('calc(0.5lh - 0.175em)');
    });
});

describe('numberedListLook', () => {
    it('should keep the legacy counter type fallbacks', () => {
        expect(numberedListLook[0]?.marker).toBe('var(--f-theme-settings-list-numbered1-counter-type, decimal)');
        expect(numberedListLook[1]?.marker).toBe('var(--f-theme-settings-list-numbered2-counter-type, lower-alpha)');
        expect(numberedListLook[2]?.marker).toBe('var(--f-theme-settings-list-numbered3-counter-type, lower-roman)');
    });

    it('should give the first level the same room from the body line box as a nested level', () => {
        expect(numberedListLook[0]?.indent).toBe('calc(25px - max(0px, calc(0.5lh - 0.7em)))');
        expect(numberedListLook[0]?.gap).toBe('max(0px, calc(0.5lh - 0.7em))');
    });

    it('should give a nested level the legacy room from its parent item from the body line box', () => {
        expect(numberedListLook[1]?.indent).toBe('calc(25px - max(0px, calc(0.5lh - 0.7em)))');
    });

    it('should give the third level the same nested room and gap as the first', () => {
        expect(numberedListLook[2]?.indent).toBe('calc(25px - max(0px, calc(0.5lh - 0.7em)))');
        expect(numberedListLook[2]?.gap).toBe('max(0px, calc(0.5lh - 0.7em))');
    });
});
