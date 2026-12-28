/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it } from 'vitest';

import { bulletListLook, linkLook, numberedListLook, textStyleLook } from './looks';

describe('textStyleLook', () => {
    it('should name the image styles with dashes in their theme variables', () => {
        expect(textStyleLook.imageTitle?.fontSize).toBe('var(--f-theme-settings-image-title-font-size)');
    });

    it('should draw no bar and no indent on a quote', () => {
        expect(textStyleLook.quote).toMatchObject({ borderInlineStartWidth: '0', paddingInlineStart: '0' });
    });

    it('should fall back to currentColor for the quote, custom2 and image caption colours', () => {
        expect(textStyleLook.quote?.color).toBe('var(--f-theme-settings-quote-color, currentColor)');
        expect(textStyleLook.custom2?.color).toBe('var(--f-theme-settings-custom2-color, currentColor)');
        expect(textStyleLook.imageCaption?.color).toBe('var(--f-theme-settings-image-caption-color, currentColor)');
    });

    it('should give the heading1 colour no fallback', () => {
        expect(textStyleLook.heading1?.color).toBe('var(--f-theme-settings-heading1-color)');
    });
});

describe('linkLook', () => {
    it('should read the link text decoration from the link theme variable', () => {
        expect(linkLook.text?.textDecoration).toBe('var(--f-theme-settings-link-text-decoration)');
    });

    it('should fall back to currentColor for the text link colour', () => {
        expect(linkLook.text?.color).toBe('var(--f-theme-settings-link-color, currentColor)');
    });

    it('should keep 10px above and below every button look', () => {
        const buttons = [linkLook.button?.primary, linkLook.button?.secondary, linkLook.button?.tertiary];

        for (const button of buttons) {
            expect(button).toMatchObject({ marginTop: '10px', marginBottom: '10px' });
        }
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
    it('should keep the marker fallback', () => {
        expect(bulletListLook[0]?.marker).toBe("var(--f-theme-settings-list-bullet1-shape, '•')");
    });

    it('should give the bullet and number colours no fallback', () => {
        expect(bulletListLook[0]?.color).toBe('var(--f-theme-settings-list-bullet1-color)');
        expect(numberedListLook[0]?.color).toBe('var(--f-theme-settings-list-numbered1-color)');
    });

    it('should start the first level one line plus the room further in', () => {
        expect(bulletListLook[0]?.indent).toBe('calc(1lh + 25px - calc(0.5lh - 0.175em))');
        expect(bulletListLook[0]?.gap).toBe('calc(0.5lh - 0.175em)');
    });

    it('should indent a nested level by the room from its parent item less the marker gap', () => {
        expect(bulletListLook[1]?.indent).toBe('calc(25px - calc(0.5lh - 0.175em))');
    });

    it('should indent the third level by the same nested room and gap as the second', () => {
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

    it('should start the first level one line plus the room further in', () => {
        expect(numberedListLook[0]?.indent).toBe('calc(1lh + 25px - max(0px, calc(0.5lh - 0.7em)))');
        expect(numberedListLook[0]?.gap).toBe('max(0px, calc(0.5lh - 0.7em))');
    });

    it('should indent a nested level by the room from its parent item less the marker gap', () => {
        expect(numberedListLook[1]?.indent).toBe('calc(25px - max(0px, calc(0.5lh - 0.7em)))');
    });

    it('should indent the third level by the same nested room and gap as the second', () => {
        expect(numberedListLook[2]?.indent).toBe('calc(25px - max(0px, calc(0.5lh - 0.7em)))');
        expect(numberedListLook[2]?.gap).toBe('max(0px, calc(0.5lh - 0.7em))');
    });
});
