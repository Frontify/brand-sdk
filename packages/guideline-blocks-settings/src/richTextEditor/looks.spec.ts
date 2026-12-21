/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it } from 'vitest';

import { bulletListLook, linkLook, numberedListLook, textStyleLook } from './looks';

const BODY_FONT_SIZE = '--f-theme-settings-body-font-size';
const BODY_LINE_HEIGHT = '--f-theme-settings-body-line-height';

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

    it('should give the first level the legacy room before its text from the body line box', () => {
        expect(bulletListLook[0]?.indent).toContain(BODY_FONT_SIZE);
        expect(bulletListLook[0]?.indent).toContain(BODY_LINE_HEIGHT);
        expect(bulletListLook[0]?.indent).not.toMatch(/lh\)|0\.5lh/);
        expect(bulletListLook[0]?.gap).toContain(BODY_FONT_SIZE);
        expect(bulletListLook[0]?.gap).toContain(BODY_LINE_HEIGHT);
        expect(bulletListLook[0]?.gap).not.toMatch(/lh\)|0\.5lh/);
    });

    it('should give a nested level the legacy room from its parent item from the body line box', () => {
        expect(bulletListLook[1]?.indent).toContain(BODY_FONT_SIZE);
        expect(bulletListLook[1]?.indent).toContain(BODY_LINE_HEIGHT);
        expect(bulletListLook[1]?.indent).not.toMatch(/lh\)|0\.5lh/);
    });
});

describe('numberedListLook', () => {
    it('should keep the legacy counter type fallbacks', () => {
        expect(numberedListLook[0]?.marker).toBe('var(--f-theme-settings-list-numbered1-counter-type, decimal)');
        expect(numberedListLook[1]?.marker).toBe('var(--f-theme-settings-list-numbered2-counter-type, lower-alpha)');
        expect(numberedListLook[2]?.marker).toBe('var(--f-theme-settings-list-numbered3-counter-type, lower-roman)');
    });

    it('should give the first level the legacy room before its text from the body line box', () => {
        expect(numberedListLook[0]?.indent).toContain(BODY_FONT_SIZE);
        expect(numberedListLook[0]?.indent).toContain(BODY_LINE_HEIGHT);
        expect(numberedListLook[0]?.indent).not.toMatch(/lh\)|0\.5lh/);
        expect(numberedListLook[0]?.gap).toContain(BODY_FONT_SIZE);
        expect(numberedListLook[0]?.gap).toContain(BODY_LINE_HEIGHT);
        expect(numberedListLook[0]?.gap).not.toMatch(/lh\)|0\.5lh/);
    });

    it('should give a nested level the legacy room from its parent item from the body line box', () => {
        expect(numberedListLook[1]?.indent).toContain(BODY_FONT_SIZE);
        expect(numberedListLook[1]?.indent).toContain(BODY_LINE_HEIGHT);
        expect(numberedListLook[1]?.indent).not.toMatch(/lh\)|0\.5lh/);
    });
});
