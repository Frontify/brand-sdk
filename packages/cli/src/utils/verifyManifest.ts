/* (c) Copyright Frontify Ltd., all rights reserved. */

import { array, boolean, number, object, string, z } from 'zod';

import { type HttpClient } from './httpClient';

const forbiddenExtensions = ['exe', 'dmg', 'cmd', 'sh', 'bat'];
const getForbiddenExtensionsErrorMessage = (surfaceName: string) =>
    `Invalid file extension, \`${surfaceName}.filenameExtension\` can not include: ${forbiddenExtensions.join(', ')}.`;

const assetCreationShape = object({
    title: string().min(1).max(40),
}).optional();

const completeAssetType = z.enum(['audio', 'document', 'image', 'video', 'file', 'embeddedContent']);
const imageAssetType = completeAssetType.exclude(['audio', 'document', 'video', 'file', 'embeddedContent']);

const iconLibraryFilenameExtension = z.enum(['svg']);

const appType = z.enum(['content-block', 'platform-app', 'theme']);

const secretKeySet = new Set();
export function resetSecretKeySet() {
    secretKeySet.clear();
}

const secretSchema = object({
    label: string(),
    key: string()
        .min(1)
        .max(80)
        .refine(
            (key) => {
                if (secretKeySet.has(key)) {
                    return false;
                }

                secretKeySet.add(key);
                return /^\w+$/.test(key);
            },
            {
                message:
                    "Secret Key must be unique and should only contain letters from a-z, A-Z, numbers from 0-9 and '_' without any spaces",
            },
        ),
});
const secretsArraySchema = array(secretSchema);

const requestOptionsSchema = object({
    method: z.enum(['GET', 'POST', 'PUT', 'DELETE']),
    headers: z.record(string(), string()).optional(),
    body: z.any().optional(),
});

const endpointNameSet = new Set();
export function resetEndpointNameSet() {
    endpointNameSet.clear();
}
const endpointCallSchema = object({
    name: string().refine(
        (name) => {
            if (endpointNameSet.has(name)) {
                return false;
            }

            endpointNameSet.add(name);
            return /^[\w-]*$/.test(name);
        },
        {
            message: 'Endpoint name must be unique',
        },
    ),
    resource: string(),
    options: requestOptionsSchema,
});

const hostnameRegex =
    /^(([\dA-Za-z]|[\dA-Za-z][\dA-Za-z-]*[\dA-Za-z])\.)*([\dA-Za-z]|[\dA-Za-z][\dA-Za-z-]*[\dA-Za-z])$/;

const ScopeEnum = z.enum(['basic:read', 'basic:write', 'account:read', 'webhook:read', 'webhook:write']);

const permissionsSchema = object({
    permissions: object({
        scopes: array(ScopeEnum)
            .min(1, 'At least one scope is required')
            .max(5, 'No more than 5 scopes are allowed')
            .refine((scopes) => scopes.includes('basic:read'), {
                message: "'basic:read' is required in scopes",
            }),
    }).optional(),
}).optional();

const KeyTypeLabelSchema = object({
    key: string(),
    type: string(),
    label: string(),
});

const ActionSchema = object({
    id: string(),
    title: string(),
    iconUrl: string(),
    returns: array(KeyTypeLabelSchema),
    version: number().int().positive(),
    externalId: string(),
    parameters: array(KeyTypeLabelSchema),
});

const ActionsArraySchema = array(ActionSchema).optional();

export const platformAppManifestSchemaV1 = object({
    appId: string().length(25),
    appType,
    experimental: boolean().optional(),
    secrets: secretsArraySchema.optional(),
    network: object({
        allowedHosts: array(
            string().refine((value) => hostnameRegex.test(value), {
                message: 'Invalid host format',
            }),
        ).optional(),
        endpoints: array(endpointCallSchema).optional(),
    }).optional(),
    permissionsSchema,
    automation: object({
        actions: ActionsArraySchema,
    }).optional(),
    surfaces: object({
        guideline: object({
            pageAction: object({
                title: string().min(2).max(28),
            }).optional(),
            assetViewer: object({
                title: string().min(2).max(28),
                type: array(completeAssetType),
                filenameExtension: array(
                    string().refine((value) => !forbiddenExtensions.includes(value), {
                        message: getForbiddenExtensionsErrorMessage('guideline'),
                    }),
                ),
            }).optional(),
        }).optional(),
        mediaLibrary: object({
            assetBulkActions: object({
                title: string().min(2).max(28),
                filenameExtensions: array(
                    string().refine((value) => !forbiddenExtensions.includes(value), {
                        message: getForbiddenExtensionsErrorMessage('mediaLibrary'),
                    }),
                ),
            }).optional(),
            assetAction: object({
                title: string().min(2).max(28),
                type: array(completeAssetType),
                filenameExtension: array(
                    string().refine((value) => !forbiddenExtensions.includes(value), {
                        message: getForbiddenExtensionsErrorMessage('mediaLibrary'),
                    }),
                ),
            }).optional(),
            assetCreation: assetCreationShape,
        }).optional(),
        iconLibrary: object({
            assetBulkActions: object({
                title: string().min(2).max(28),
                filenameExtensions: array(iconLibraryFilenameExtension),
            }).optional(),
            assetAction: object({
                title: string().min(2).max(28),
                type: array(imageAssetType),
                filenameExtension: array(iconLibraryFilenameExtension),
            }).optional(),
            assetCreation: assetCreationShape,
        }).optional(),
        logoLibrary: object({
            assetBulkActions: object({
                title: string().min(2).max(28),
                filenameExtensions: array(
                    string().refine((value) => !forbiddenExtensions.includes(value), {
                        message: getForbiddenExtensionsErrorMessage('logoLibrary'),
                    }),
                ),
            }).optional(),
            assetAction: object({
                title: string().min(2).max(28),
                type: array(completeAssetType),
                filenameExtension: array(
                    string().refine((value) => !forbiddenExtensions.includes(value), {
                        message: getForbiddenExtensionsErrorMessage('logoLibrary'),
                    }),
                ),
            }).optional(),
            assetCreation: assetCreationShape,
        }).optional(),
        documentLibrary: object({
            assetBulkActions: object({
                title: string().min(2).max(28),
                filenameExtensions: array(
                    string().refine((value) => !forbiddenExtensions.includes(value), {
                        message: getForbiddenExtensionsErrorMessage('documentLibrary'),
                    }),
                ),
            }).optional(),
            assetAction: object({
                title: string().min(2).max(28),
                type: array(completeAssetType),
                filenameExtension: array(
                    string().refine((value) => !forbiddenExtensions.includes(value), {
                        message: getForbiddenExtensionsErrorMessage('documentLibrary'),
                    }),
                ),
            }).optional(),
            assetCreation: assetCreationShape,
        }).optional(),
        workspace: object({
            assetBulkActions: object({
                title: string().min(2).max(28),
                filenameExtensions: array(
                    string().refine((value) => !forbiddenExtensions.includes(value), {
                        message: getForbiddenExtensionsErrorMessage('workspaceProject'),
                    }),
                ),
            }).optional(),
            assetAction: object({
                title: string().min(2).max(28),
                type: array(completeAssetType),
                filenameExtension: array(
                    string().refine((value) => !forbiddenExtensions.includes(value), {
                        message: getForbiddenExtensionsErrorMessage('workspaceProject'),
                    }),
                ),
            }).optional(),
            assetCreation: assetCreationShape,
        }).optional(),
        external: object({
            assetChooser: object({
                title: string().min(2).max(28),
            }).optional(),
        }).optional(),
    }).optional(),
    metadata: object({
        version: number().int(),
    }),
});

export const verifyManifest = (manifest: unknown, schema: typeof platformAppManifestSchemaV1) => {
    const validatedManifest = schema.safeParse(manifest);

    if (!validatedManifest.success) {
        throw new Error(validatedManifest.error.message);
    }

    return validatedManifest.data;
};

export type ContentBlockManifest = {
    appId: string;
    appType?: 'content-block';
    settingsSchema?: object;
    i18nFields?: string[];
    searchFields?: { settingId: string; type: string }[];
};

export type PlatformAppManifest = z.infer<typeof platformAppManifestSchemaV1>;

export type MarketplaceManifest = ContentBlockManifest | PlatformAppManifest;

export type VerifyManifestResult = {
    success: boolean;
    data: { valid: true } | { valid: false; error: string };
};

const APP_TYPE_TO_SERVER_ENUM: Record<string, string> = {
    'content-block': 'CONTENT_BLOCK',
    'platform-app': 'PLATFORM_APP',
    theme: 'THEME',
};

export const verifyManifestOnServer = async (
    httpClient: HttpClient,
    accessToken: string,
    appType: string,
    manifest: MarketplaceManifest,
): Promise<VerifyManifestResult> => {
    const serverAppType = APP_TYPE_TO_SERVER_ENUM[appType];
    if (!serverAppType) {
        throw new Error(
            `Unknown app type "${appType}". Expected one of: ${Object.keys(APP_TYPE_TO_SERVER_ENUM).join(', ')}`,
        );
    }

    return httpClient.post<VerifyManifestResult>(
        '/api/marketplace/app/manifest/validate',
        { appType: serverAppType, manifest },
        { headers: { Authorization: `Bearer ${accessToken}` } },
    );
};
