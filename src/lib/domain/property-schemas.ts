import { z } from 'zod';
import type {
    FurnishingType,
    PropertyStatus,
    RentalDuration,
} from '@/lib/domain/enums';
import { FURNISHING_TYPES } from '@/lib/domain/enums';

export const CUSTOM_PROPERTY_TYPE_OPTION = 'other';

function parseOptionalCoordinate(val: unknown): unknown {
    if (val === '' || val === null || val === undefined) {
        return null;
    }
    const parsed = Number(val);
    return Number.isNaN(parsed) ? val : parsed;
}

function parseOptionalNumber(val: unknown, fallback: number | null): unknown {
    if (val === '' || val === null || val === undefined) {
        return fallback;
    }
    const parsed = Number(val);
    return Number.isNaN(parsed) ? val : parsed;
}

function parseBooleanInput(val: unknown, fallback = true): boolean {
    if (typeof val === 'boolean') {
        return val;
    }
    if (val === 'false' || val === '0' || val === 'without_charges') {
        return false;
    }
    if (val === 'true' || val === '1' || val === 'charges_included') {
        return true;
    }
    return fallback;
}

function parsePropertyTypeSelection(val: unknown): number | null {
    if (val === CUSTOM_PROPERTY_TYPE_OPTION || val === '' || val === null || val === undefined) {
        return null;
    }
    const parsed = Number(val);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : -1;
}

function refinePropertyTypeSelection(
    data: {
        property_type_id: number | null;
        custom_property_type?: string | null;
    },
    ctx: z.RefinementCtx,
): void {
    const customName = data.custom_property_type?.trim() ?? '';
    if (data.property_type_id === null) {
        if (customName.length === 0) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['property_type_id'],
                message: 'Choisissez un type de logement.',
            });
            return;
        }
        if (customName.length < 2 || customName.length > 80) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['custom_property_type'],
                message: 'Saisissez un nom de type entre 2 et 80 caractères.',
            });
        }
        return;
    }

    if (data.property_type_id < 1) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['property_type_id'],
            message: 'Choisissez un type de logement.',
        });
    }
}

function parseTextInput(val: unknown): string {
    return typeof val === 'string' ? val : '';
}

function parseOptionalEnumInput(val: unknown): unknown {
    return val === null || val === undefined || val === '' ? undefined : val;
}

function parseOptionalTimeInput(val: unknown, fallback: string): string {
    return typeof val === 'string' && val.trim() !== '' ? val : fallback;
}

export const detailsSchema = z
    .object({
        rental_duration: z.preprocess(
            parseOptionalEnumInput,
            z.enum(['long_term', 'sale']).default('long_term'),
        ),
        title: z.preprocess(
            parseTextInput,
            z
                .string()
                .trim()
                .min(10, 'Le titre doit contenir au moins 10 caractères.')
                .max(120, 'Le titre ne doit pas dépasser 120 caractères.'),
        ),
        property_type_id: z.preprocess(
            parsePropertyTypeSelection,
            z.number().int().nullable(),
        ),
        custom_property_type: z.preprocess(
            parseTextInput,
            z
                .string()
                .trim()
                .max(80, 'Le nom du type ne doit pas dépasser 80 caractères.')
                .default(''),
        ),
        description: z.preprocess(
            parseTextInput,
            z
                .string()
                .trim()
                .min(80, 'La description doit contenir au moins 80 caractères.')
                .max(5000, 'La description ne doit pas dépasser 5000 caractères.'),
        ),
    })
    .superRefine(refinePropertyTypeSelection);

export const locationSchema = z
    .object({
        city_id: z.preprocess(
            (v) => (v === '' || v === undefined || v === null ? undefined : Number(v)),
            z.number().int().positive().optional().nullable(),
        ),
        city_name: z.string().trim().max(120).optional().nullable(),
        address: z
            .string()
            .trim()
            .min(2, 'Saisissez l’adresse.')
            .max(255),
        borough: z.string().trim().max(120).optional().nullable(),
        postal_code: z.string().trim().max(20).optional().nullable(),
        latitude: z.preprocess(
            parseOptionalCoordinate,
            z
                .number({ message: 'Latitude invalide.' })
                .min(-90, 'La latitude doit être comprise entre -90 et 90.')
                .max(90, 'La latitude doit être comprise entre -90 et 90.')
                .nullable(),
        ),
        longitude: z.preprocess(
            parseOptionalCoordinate,
            z
                .number({ message: 'Longitude invalide.' })
                .min(-180, 'La longitude doit être comprise entre -180 et 180.')
                .max(180, 'La longitude doit être comprise entre -180 et 180.')
                .nullable(),
        ),
    })
    .superRefine((data, ctx) => {
        const hasCity =
            (typeof data.city_id === 'number' && data.city_id > 0) ||
            (typeof data.city_name === 'string' && data.city_name.trim().length >= 2);
        if (!hasCity) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['city_name'],
                message: 'Indiquez le nom de la ville (au moins 2 caractères).',
            });
        }
        const hasLat = data.latitude !== null;
        const hasLng = data.longitude !== null;
        if (hasLat !== hasLng) {
            if (!hasLat) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['latitude'],
                    message:
                        'Indiquez la latitude ou laissez les deux coordonnées vides.',
                });
            }
            if (!hasLng) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['longitude'],
                    message:
                        'Indiquez la longitude ou laissez les deux coordonnées vides.',
                });
            }
        }
    });

const DPE_RATINGS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'] as const;

function parseOptionalDpeRating(value: unknown): string | null {
    if (value === '' || value === undefined || value === null) {
        return null;
    }
    const clean = String(value).trim().toUpperCase();
    return clean === '' ? null : clean;
}

function parseOptionalInt(value: unknown): number | null {
    if (value === '' || value === undefined || value === null) {
        return null;
    }
    const num = Number(String(value).trim());
    return Number.isFinite(num) ? Math.trunc(num) : Number.NaN;
}

export const capacitySchema = z.object({
    max_guests: z.coerce.number().int().min(1).max(30),
    bedrooms: z.coerce.number().int().min(0).max(30),
    beds: z.coerce.number().int().min(0).max(50),
    bathrooms: z.coerce.number().int().min(0).max(20),
    furnishing_type: z
        .preprocess(
            parseOptionalEnumInput,
            z.enum(FURNISHING_TYPES).default('furnished'),
        )
        .optional()
        .default('furnished'),
    surface_area: z
        .preprocess(
            parseOptionalInt,
            z.number({ message: 'Superficie invalide.' }).int().min(5).max(100000).nullable(),
        )
        .optional()
        .default(null),
    total_rooms: z
        .preprocess(
            parseOptionalInt,
            z.number({ message: 'Nombre de pièces invalide.' }).int().min(1).max(100).nullable(),
        )
        .optional()
        .default(null),
    condo_type: z.string().trim().max(80).optional().nullable().default(null),
    construction_year: z
        .preprocess(
            parseOptionalInt,
            z.number({ message: 'Année invalide.' }).int().min(1800).max(2100).nullable(),
        )
        .optional()
        .default(null),
    fireplace_type: z.string().trim().max(120).optional().nullable().default(null),
    accessibility: z.string().trim().max(255).optional().nullable().default(null),
    additional_features: z.string().trim().max(1000).optional().nullable().default(null),
    toilets: z
        .preprocess(
            parseOptionalInt,
            z.number({ message: 'Nombre de toilettes invalide.' }).int().min(0).max(20).nullable(),
        )
        .optional()
        .default(null),
    floor_number: z
        .preprocess(
            parseOptionalInt,
            z.number({ message: 'Étage invalide.' }).int().min(0).max(100).nullable(),
        )
        .optional()
        .default(null),
    total_floors: z
        .preprocess(
            parseOptionalInt,
            z.number({ message: 'Nombre d’étages invalide.' }).int().min(0).max(100).nullable(),
        )
        .optional()
        .default(null),
    has_elevator: z
        .preprocess((v) => parseBooleanInput(v, false), z.boolean())
        .optional()
        .default(false),
    has_balcony: z
        .preprocess((v) => parseBooleanInput(v, false), z.boolean())
        .optional()
        .default(false),
    dpe_rating: z
        .preprocess(parseOptionalDpeRating, z.enum(DPE_RATINGS).nullable())
        .optional()
        .default(null),
    dpe_energy_value: z
        .preprocess(
            parseOptionalInt,
            z.number({ message: 'Valeur CEP invalide.' }).int().min(0).max(2000).nullable(),
        )
        .optional()
        .default(null),
    ges_rating: z
        .preprocess(parseOptionalDpeRating, z.enum(DPE_RATINGS).nullable())
        .optional()
        .default(null),
    ges_value: z
        .preprocess(
            parseOptionalInt,
            z.number({ message: 'Valeur EGES invalide.' }).int().min(0).max(500).nullable(),
        )
        .optional()
        .default(null),
    dpe_annual_cost: z
        .preprocess(
            parseOptionalInt,
            z.number({ message: 'Montant annuel invalide.' }).int().min(0).max(50000).nullable(),
        )
        .optional()
        .default(null),
});

export const amenitiesSchema = z.object({
    amenities: z.array(z.coerce.number().int().positive()).default([]),
});

export const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

const pricingFieldsObject = {
    rental_duration: z.preprocess(
        parseOptionalEnumInput,
        z.enum(['long_term', 'sale']).default('long_term'),
    ),
    price_per_night: z.preprocess(
        (v) => parseOptionalNumber(v, 0),
        z.number({ message: 'Montant invalide.' }),
    ),
    sale_price: z.preprocess(
        (v) => parseOptionalNumber(v, 0),
        z.number({ message: 'Montant invalide.' }),
    ),
    cleaning_fee: z.preprocess(
        (v) => parseOptionalNumber(v, 0),
        z.number({ message: 'Montant invalide.' }),
    ),
    min_nights: z.preprocess(
        (v) => parseOptionalNumber(v, 1),
        z.number({ message: 'Valeur invalide.' }).int(),
    ),
    max_nights: z.preprocess(
        (v) => parseOptionalNumber(v, null),
        z.number({ message: 'Valeur invalide.' }).int().nullable(),
    ),
    check_in_time: z.preprocess(
        (v) => parseOptionalTimeInput(v, '15:00'),
        z.string().default('15:00'),
    ),
    check_out_time: z.preprocess(
        (v) => parseOptionalTimeInput(v, '11:00'),
        z.string().default('11:00'),
    ),
    monthly_rent: z.preprocess(
        (v) => parseOptionalNumber(v, 0),
        z.number({ message: 'Montant invalide.' }),
    ),
    security_deposit: z.preprocess(
        (v) => parseOptionalNumber(v, 0),
        z.number({ message: 'Montant invalide.' }),
    ),
    monthly_charges: z.preprocess(
        (v) => parseOptionalNumber(v, 0),
        z.number({ message: 'Montant invalide.' }),
    ),
    charges_included: z.preprocess(
        (v) => parseBooleanInput(v, true),
        z.boolean(),
    ),
    charges_included_details: z
        .string()
        .trim()
        .max(1000)
        .optional()
        .nullable()
        .transform((v) => (v && v.length > 0 ? v : null)),
    charges_excluded_details: z
        .string()
        .trim()
        .max(1000)
        .optional()
        .nullable()
        .transform((v) => (v && v.length > 0 ? v : null)),
    advance_rent_months: z.preprocess(
        (v) => parseOptionalNumber(v, 1),
        z.number({ message: 'Nombre de mois invalide.' }).int(),
    ),
    min_lease_months: z.preprocess(
        (v) => parseOptionalNumber(v, 12),
        z
            .number({ message: 'Durée minimale de bail invalide.' })
            .int()
            .min(1, 'La durée minimale est de 1 mois.')
            .max(120, 'La durée maximale est de 120 mois.')
            .default(12),
    ),
    booking_mode: z.preprocess(
        parseOptionalEnumInput,
        z.enum(['instant', 'request'], {
            message: 'Veuillez choisir un mode de réservation.',
        }),
    ),
    cancellation_days: z.preprocess(
        (v) => parseOptionalNumber(v, 7),
        z
            .number({ message: 'Délai d’annulation invalide.' })
            .int()
            .min(0, 'Le délai minimum est de 0 jour.')
            .max(60, 'Le délai maximum est de 60 jours.'),
    ),
    visit_fee: z.preprocess(
        (v) => parseOptionalNumber(v, 0),
        z
            .number({ message: 'Forfait de visite invalide.' })
            .min(0, 'Le forfait de visite ne peut pas être négatif.')
            .max(10_000, 'Le forfait de visite ne peut pas dépasser 10 000 €.')
            .default(0),
    ),
};

function refinePricingFields(
    data: {
        rental_duration: RentalDuration;
        price_per_night: number;
        sale_price: number;
        cleaning_fee: number;
        visit_fee?: number;
        min_nights: number;
        max_nights: number | null;
        check_in_time: string;
        check_out_time: string;
        monthly_rent: number;
        security_deposit: number;
        monthly_charges: number;
        charges_included: boolean;
        advance_rent_months: number;
    },
    ctx: z.RefinementCtx,
): void {
    if (data.rental_duration === 'sale') {
        if (data.sale_price < 1_000) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['sale_price'],
                message: 'Le prix de vente minimum est de 1 000 €.',
            });
        } else if (data.sale_price > 100_000_000) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['sale_price'],
                message: 'Le prix de vente maximum est de 100 000 000 €.',
            });
        }
        return;
    }

    if (data.monthly_rent < 50) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['monthly_rent'],
            message: 'Le loyer mensuel minimum est de 50 €.',
        });
    } else if (data.monthly_rent > 50_000) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['monthly_rent'],
            message: 'Le loyer mensuel maximum est de 50 000 €.',
        });
    }

    if (data.security_deposit < 0 || data.security_deposit > 100_000) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['security_deposit'],
            message: 'La caution doit être comprise entre 0 € et 100 000 €.',
        });
    }

    if (data.advance_rent_months < 1 || data.advance_rent_months > 12) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['advance_rent_months'],
            message: 'Choisissez entre 1 et 12 mois de loyer à l’entrée.',
        });
    }

    if (!data.charges_included) {
        if (data.monthly_charges < 0 || data.monthly_charges > 10_000) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['monthly_charges'],
                message:
                    'Les charges mensuelles doivent être comprises entre 0 € et 10 000 €.',
            });
        }
    }
}

export const pricingSchema = z
    .object(pricingFieldsObject)
    .superRefine(refinePricingFields);

export const ADMIN_CREATE_STATUSES: readonly PropertyStatus[] = [
    'draft',
    'pending',
    'published',
];

export const adminOwnerSchema = z
    .object({
        owner_mode: z.enum(['existing', 'new']),
        owner_id: z.preprocess(
            (val) =>
                val === '' || val === null || val === undefined
                    ? null
                    : Number(val),
            z.number().int().positive().nullable(),
        ),
        owner_name: z.preprocess(
            parseTextInput,
            z.string().trim().max(120).default(''),
        ),
        owner_email: z.preprocess(
            parseTextInput,
            z.string().trim().toLowerCase().max(255).default(''),
        ),
        owner_password: z.preprocess(
            parseTextInput,
            z.string().max(128).default(''),
        ),
        initial_status: z.preprocess(
            parseOptionalEnumInput,
            z.enum(['draft', 'pending', 'published']).default('draft'),
        ),
    })
    .superRefine((data, ctx) => {
        if (data.owner_mode === 'existing') {
            if (!data.owner_id) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['owner_id'],
                    message: 'Sélectionnez le compte propriétaire du logement.',
                });
            }
            return;
        }

        if (data.owner_name.length < 2) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['owner_name'],
                message: 'Saisissez le nom complet du propriétaire.',
            });
        }

        const emailCheck = z.string().email().safeParse(data.owner_email);
        if (!emailCheck.success) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['owner_email'],
                message: 'Saisissez une adresse e-mail valide.',
            });
        }

        if (data.owner_password.length < 8) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['owner_password'],
                message:
                    'Le mot de passe initial doit contenir au moins 8 caractères.',
            });
        }
    });

export const fullPropertyDraftSchema = z
    .object({
        title: detailsSchema.shape.title,
        property_type_id: detailsSchema.shape.property_type_id,
        custom_property_type: detailsSchema.shape.custom_property_type,
        description: detailsSchema.shape.description,
        city_id: z.preprocess(
            (v) => (v === '' || v === undefined || v === null ? undefined : Number(v)),
            z.number().int().positive().optional().nullable(),
        ),
        city_name: z.string().trim().max(120).optional().nullable(),
        address: z
            .string()
            .trim()
            .min(2, 'Saisissez l’adresse.')
            .max(255),
        borough: z.string().trim().max(120).optional().nullable(),
        postal_code: z.string().trim().max(20).optional().nullable(),
        latitude: z.preprocess(
            parseOptionalCoordinate,
            z
                .number({ message: 'Latitude invalide.' })
                .min(-90, 'La latitude doit être comprise entre -90 et 90.')
                .max(90, 'La latitude doit être comprise entre -90 et 90.')
                .nullable(),
        ),
        longitude: z.preprocess(
            parseOptionalCoordinate,
            z
                .number({ message: 'Longitude invalide.' })
                .min(-180, 'La longitude doit être comprise entre -180 et 180.')
                .max(180, 'La longitude doit être comprise entre -180 et 180.')
                .nullable(),
        ),
        max_guests: capacitySchema.shape.max_guests,
        bedrooms: capacitySchema.shape.bedrooms,
        beds: capacitySchema.shape.beds,
        bathrooms: capacitySchema.shape.bathrooms,
        furnishing_type: capacitySchema.shape.furnishing_type,
        surface_area: capacitySchema.shape.surface_area,
        total_rooms: capacitySchema.shape.total_rooms,
        condo_type: capacitySchema.shape.condo_type,
        construction_year: capacitySchema.shape.construction_year,
        fireplace_type: capacitySchema.shape.fireplace_type,
        accessibility: capacitySchema.shape.accessibility,
        additional_features: capacitySchema.shape.additional_features,
        toilets: capacitySchema.shape.toilets,
        floor_number: capacitySchema.shape.floor_number,
        total_floors: capacitySchema.shape.total_floors,
        has_elevator: capacitySchema.shape.has_elevator,
        has_balcony: capacitySchema.shape.has_balcony,
        dpe_rating: capacitySchema.shape.dpe_rating,
        dpe_energy_value: capacitySchema.shape.dpe_energy_value,
        ges_rating: capacitySchema.shape.ges_rating,
        ges_value: capacitySchema.shape.ges_value,
        dpe_annual_cost: capacitySchema.shape.dpe_annual_cost,
        amenities: amenitiesSchema.shape.amenities,
        ...pricingFieldsObject,
    })
    .superRefine((data, ctx) => {
        refinePropertyTypeSelection(data, ctx);

        const hasCity =
            (typeof data.city_id === 'number' && data.city_id > 0) ||
            (typeof data.city_name === 'string' && data.city_name.trim().length >= 2);
        if (!hasCity) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['city_name'],
                message: 'Indiquez le nom de la ville (au moins 2 caractères).',
            });
        }

        const hasLat = data.latitude !== null;
        const hasLng = data.longitude !== null;
        if (hasLat !== hasLng) {
            if (!hasLat) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['latitude'],
                    message:
                        'Indiquez la latitude ou laissez les deux coordonnées vides.',
                });
            }
            if (!hasLng) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['longitude'],
                    message:
                        'Indiquez la longitude ou laissez les deux coordonnées vides.',
                });
            }
        }

        refinePricingFields(data, ctx);
    });

export type PropertyWizardDraftValues = {
    owner_mode: 'existing' | 'new';
    owner_id: string;
    owner_name: string;
    owner_email: string;
    owner_password: string;
    initial_status: 'draft' | 'pending' | 'published';
    rental_duration: RentalDuration;
    furnishing_type: FurnishingType;
    title: string;
    property_type_id: string;
    custom_property_type: string;
    description: string;
    city_id: string;
    city_name?: string;
    address: string;
    borough: string;
    postal_code: string;
    latitude: string;
    longitude: string;
    max_guests: number;
    bedrooms: number;
    beds: number;
    bathrooms: number;
    surface_area: number | null;
    total_rooms: number | null;
    condo_type: string;
    construction_year: number | null;
    fireplace_type: string;
    accessibility: string;
    additional_features: string;
    toilets: number | null;
    floor_number: number | null;
    total_floors: number | null;
    has_elevator: boolean;
    has_balcony: boolean;
    charges_included_details: string;
    charges_excluded_details: string;
    dpe_rating: string;
    dpe_energy_value: number | null;
    ges_rating: string;
    ges_value: number | null;
    dpe_annual_cost: number | null;
    amenities: number[];
    price_per_night: number;
    sale_price: number;
    cleaning_fee: number;
    visit_fee: number;
    min_nights: number;
    max_nights: number | null;
    monthly_rent: number;
    security_deposit: number;
    monthly_charges: number;
    charges_included: boolean;
    advance_rent_months: number;
    min_lease_months: number;
    check_in_time: string;
    check_out_time: string;
    booking_mode: 'instant' | 'request';
    cancellation_days: number;
};

export const DEFAULT_WIZARD_VALUES: PropertyWizardDraftValues = {
    owner_mode: 'existing',
    owner_id: '',
    owner_name: '',
    owner_email: '',
    owner_password: '',
    initial_status: 'draft',
    rental_duration: 'long_term',
    furnishing_type: 'furnished',
    title: '',
    property_type_id: '',
    custom_property_type: '',
    description: '',
    city_id: '',
    city_name: '',
    address: '',
    borough: '',
    postal_code: '',
    latitude: '',
    longitude: '',
    max_guests: 2,
    bedrooms: 1,
    beds: 1,
    bathrooms: 1,
    surface_area: null,
    total_rooms: null,
    condo_type: '',
    construction_year: null,
    fireplace_type: '',
    accessibility: '',
    additional_features: '',
    toilets: 1,
    floor_number: null,
    total_floors: null,
    has_elevator: false,
    has_balcony: false,
    charges_included_details: '',
    charges_excluded_details: '',
    dpe_rating: '',
    dpe_energy_value: null,
    ges_rating: '',
    ges_value: null,
    dpe_annual_cost: null,
    amenities: [],
    price_per_night: 0,
    sale_price: 25000000,
    cleaning_fee: 0,
    visit_fee: 0,
    min_nights: 1,
    max_nights: null,
    monthly_rent: 85000,
    security_deposit: 0,
    monthly_charges: 0,
    charges_included: true,
    advance_rent_months: 1,
    min_lease_months: 12,
    check_in_time: '15:00',
    check_out_time: '11:00',
    booking_mode: 'request',
    cancellation_days: 7,
};
