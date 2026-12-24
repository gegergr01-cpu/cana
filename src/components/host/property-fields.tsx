'use client';

import { useState } from 'react';
import { Button } from '@/components/button';
import { Badge } from '@/components/card';
import { Checkbox, Field, Input, Select, Textarea } from '@/components/form';
import { useActionFeedback } from '@/components/use-action-feedback';
import {
    createCustomPropertyTypeAction,
} from '@/lib/actions/host';
import {
    FURNISHING_TYPES,
    FURNISHING_TYPE_DESCRIPTIONS,
    FURNISHING_TYPE_LABELS,
    type FurnishingType,
    type RentalDuration,
} from '@/lib/domain/enums';
import { quoteLongTermUpfront } from '@/lib/domain/pricing';
import { CUSTOM_PROPERTY_TYPE_OPTION } from '@/lib/domain/property-schemas';
import { formatPrice, plural } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { HostFormOptions, HostProperty, Option } from '@/types';

type Errors = Partial<Record<string, string>>;

export type PropertyEditableFields = Pick<
    HostProperty,
    | 'rental_duration'
    | 'furnishing_type'
    | 'title'
    | 'property_type_id'
    | 'description'
    | 'city_id'
    | 'address'
    | 'borough'
    | 'postal_code'
    | 'latitude'
    | 'longitude'
    | 'max_guests'
    | 'bedrooms'
    | 'beds'
    | 'bathrooms'
    | 'amenities'
    | 'price_per_night'
    | 'sale_price'
    | 'cleaning_fee'
    | 'visit_fee'
    | 'min_nights'
    | 'max_nights'
    | 'monthly_rent'
    | 'security_deposit'
    | 'monthly_charges'
    | 'charges_included'
    | 'advance_rent_months'
    | 'min_lease_months'
    | 'surface_area'
    | 'total_rooms'
    | 'condo_type'
    | 'construction_year'
    | 'fireplace_type'
    | 'accessibility'
    | 'additional_features'
    | 'toilets'
    | 'floor_number'
    | 'total_floors'
    | 'has_elevator'
    | 'has_balcony'
    | 'charges_included_details'
    | 'charges_excluded_details'
    | 'dpe_rating'
    | 'dpe_energy_value'
    | 'ges_rating'
    | 'ges_value'
    | 'dpe_annual_cost'
    | 'check_in_time'
    | 'check_out_time'
    | 'cancellation_days'
    | 'booking_mode'
> & {
    city_name?: string | null;
    managed_by_admin?: boolean;
    custom_property_type?: string;
    property_type_choice?: string;
};

export function PropertyDetailsFields({
    errors,
    types,
    property,
    onRentalDurationChange,
    onTypeAdded,
}: {
    errors: Errors;
    types: Option[];
    property?: Partial<PropertyEditableFields>;
    onRentalDurationChange?: (duration: RentalDuration) => void;
    onTypeAdded?: (option: Option) => void;
}) {
    const { pushToast } = useActionFeedback();
    const [addedTypes, setAddedTypes] = useState<Option[]>([]);
    const typeOptions = [
        ...types,
        ...addedTypes.filter(
            (added) => !types.some((existing) => existing.value === added.value),
        ),
    ];
    const initialDuration: RentalDuration =
        property?.rental_duration === 'sale' ? 'sale' : 'long_term';
    const [rentalDuration, setRentalDuration] =
        useState<RentalDuration>(initialDuration);
    const [prevPropDuration, setPrevPropDuration] = useState(
        property?.rental_duration,
    );

    if (property?.rental_duration !== prevPropDuration) {
        setPrevPropDuration(property?.rental_duration);
        const next =
            property?.rental_duration === 'sale'
                ? 'sale'
                : 'long_term';
        setRentalDuration(next);
        onRentalDurationChange?.(next);
    }
    const [selectedType, setSelectedType] = useState<string>(() => {
        if (property?.property_type_choice === CUSTOM_PROPERTY_TYPE_OPTION) {
            return CUSTOM_PROPERTY_TYPE_OPTION;
        }
        return property?.property_type_id
            ? String(property.property_type_id)
            : '';
    });
    const [customTypeName, setCustomTypeName] = useState<string>(
        property?.custom_property_type ?? '',
    );
    const [addingType, setAddingType] = useState(false);
    const [localCustomTypeError, setLocalCustomTypeError] = useState<
        string | undefined
    >(undefined);
    const customTypeError = localCustomTypeError ?? errors.custom_property_type;

    async function handleQuickAddType() {
        const clean = customTypeName.trim();
        if (clean.length < 2) {
            setLocalCustomTypeError(
                'Saisissez au moins 2 caractères pour le nouveau type.',
            );
            return;
        }
        setAddingType(true);
        setLocalCustomTypeError(undefined);
        try {
            const res = await createCustomPropertyTypeAction(clean);
            if (!res.ok) {
                setLocalCustomTypeError(
                    res.fieldErrors?.custom_property_type ??
                    res.error ??
                    'Impossible d’ajouter ce type.',
                );
                return;
            }
            if (res.data) {
                const newOption: Option = {
                    value: String(res.data.id),
                    label: res.data.name,
                };
                setAddedTypes((prev) =>
                    prev.some((o) => o.value === newOption.value)
                        ? prev
                        : [...prev, newOption],
                );
                setSelectedType(newOption.value);
                setCustomTypeName('');
                onTypeAdded?.(newOption);
                if (res.toast) {
                    pushToast(res.toast);
                }
            }
        } finally {
            setAddingType(false);
        }
    }

    return (
        <>
            <input
                type="hidden"
                name="rental_duration"
                value={rentalDuration}
            />

            <Field
                label="Titre de l’annonce immobilière"
                htmlFor="title"
                error={errors.title}
                hint={
                    rentalDuration === 'sale'
                        ? 'Entre 10 et 120 caractères, par exemple « Maison 4 chambres 140m² avec jardin - Quartier résidentiel ».'
                        : 'Entre 10 et 120 caractères, par exemple « Appartement T3 68m² avec balcon et parking - Centre-ville ».'
                }
            >
                <Input
                    id="title"
                    name="title"
                    required
                    maxLength={120}
                    defaultValue={property?.title}
                    placeholder={
                        rentalDuration === 'sale'
                            ? 'Ex. Maison 5 pièces 135m² avec jardin et garage'
                            : 'Ex. Appartement 3 pièces 72m² avec balcon et cave'
                    }
                    aria-invalid={Boolean(errors.title)}
                />
            </Field>

            <div className="space-y-3">
                <Field
                    label="Type de bien"
                    htmlFor="property_type_id"
                    error={errors.property_type_id}
                    hint="Choisissez un type existant ou sélectionnez « Autre » pour en ajouter un durablement dans la base."
                >
                    <Select
                        id="property_type_id"
                        name="property_type_id"
                        required
                        value={selectedType}
                        onChange={(event) => {
                            setSelectedType(event.target.value);
                            setLocalCustomTypeError(undefined);
                        }}
                        aria-invalid={Boolean(errors.property_type_id)}
                    >
                        <option value="" disabled>
                            Choisir…
                        </option>
                        {typeOptions.map((type) => (
                            <option key={type.value} value={type.value}>
                                {type.label}
                            </option>
                        ))}
                        <option value={CUSTOM_PROPERTY_TYPE_OPTION}>
                            Autre (ajouter manuellement)…
                        </option>
                    </Select>
                </Field>

                {selectedType === CUSTOM_PROPERTY_TYPE_OPTION && (
                    <div className="rounded-xl border border-primary-200 bg-primary-50/40 p-4 dark:border-primary-900/60 dark:bg-primary-950/20">
                        <Field
                            label="Nouveau type de bien"
                            htmlFor="custom_property_type"
                            error={customTypeError}
                            hint="Ce type sera ajouté à la taxonomie du site pour les prochaines annonces et la recherche."
                        >
                            <div className="flex flex-col gap-2 sm:flex-row">
                                <Input
                                    id="custom_property_type"
                                    name="custom_property_type"
                                    value={customTypeName}
                                    onChange={(event) => {
                                        setCustomTypeName(event.target.value);
                                        setLocalCustomTypeError(undefined);
                                    }}
                                    maxLength={80}
                                    placeholder="Ex. Loft, Tiny house, Péniche…"
                                    aria-invalid={Boolean(customTypeError)}
                                />
                                <Button
                                    type="button"
                                    variant="secondary"
                                    loading={addingType}
                                    onClick={() => void handleQuickAddType()}
                                    className="shrink-0"
                                >
                                    Enregistrer le type
                                </Button>
                            </div>
                        </Field>
                    </div>
                )}
            </div>

            <Field
                label="Description"
                htmlFor="description"
                error={errors.description}
                hint="Au moins 80 caractères : présentez le bien, les pièces, le quartier et ses atouts."
            >
                <Textarea
                    id="description"
                    name="description"
                    rows={8}
                    required
                    maxLength={5000}
                    defaultValue={property?.description}
                    aria-invalid={Boolean(errors.description)}
                />
            </Field>
        </>
    );
}

export function LocationFields({
    errors,
    property,
    countries,
    onCityAdded,
}: {
    errors: Errors;
    property: Pick<
        PropertyEditableFields,
        'city_id' | 'address' | 'borough' | 'postal_code' | 'latitude' | 'longitude'
    > & { city_name?: string | null };
    countries?: HostFormOptions['countries'];
    onCityAdded?: (data: {
        city: { id: number; name: string; country_id: number };
        country: { id: number; name: string; code?: string; flag_emoji?: string | null };
        postal_code?: string | null;
    }) => void;
}) {
    void onCityAdded;
    const existingCities = countries
        ? Array.from(
            new Set(
                countries
                    .flatMap((c) => c.cities.map((ci) => ci.name.trim()))
                    .filter(Boolean),
            ),
        ).sort((a, b) => a.localeCompare(b))
        : [];

    const initialCityName =
        property.city_name ||
        (() => {
            if (!property.city_id || !countries) return '';
            for (const c of countries) {
                const found = c.cities.find((ci) => ci.id === property.city_id);
                if (found) return found.name;
            }
            return '';
        })();

    const [cityName, setCityName] = useState<string>(initialCityName);
    const [postalCode, setPostalCode] = useState<string>(
        property.postal_code ?? '',
    );

    return (
        <>
            <Field
                label="Ville"
                htmlFor="city_name"
                error={errors.city_name || errors.city_id}
                hint="Indiquez directement le nom de la ville (ex. Paris, Nantes, Abidjan, Lyon, Dakar...)."
            >
                <Input
                    id="city_name"
                    name="city_name"
                    required
                    value={cityName}
                    onChange={(e) => setCityName(e.target.value)}
                    list="cities-suggestions-list"
                    placeholder="Ex. Paris, Nantes, Abidjan, Dakar, Nice..."
                    autoComplete="address-level2"
                    aria-invalid={Boolean(errors.city_name || errors.city_id)}
                />
                {property.city_id && cityName === initialCityName && (
                    <input
                        type="hidden"
                        name="city_id"
                        value={String(property.city_id)}
                    />
                )}
                {existingCities.length > 0 && (
                    <datalist id="cities-suggestions-list">
                        {existingCities.map((name) => (
                            <option key={name} value={name} />
                        ))}
                    </datalist>
                )}
            </Field>
            <Field
                label="Arrondissement / Quartier"
                htmlFor="borough"
                error={errors.borough}
                hint="Facultatif — permet aux visiteurs de rechercher par arrondissement (ex. Rosemont, Plateau-Mont-Royal...)."
            >
                <Input
                    id="borough"
                    name="borough"
                    defaultValue={property.borough ?? ''}
                    placeholder="Ex. Rosemont–La Petite-Patrie"
                    aria-invalid={Boolean(errors.borough)}
                />
            </Field>
            <Field
                label="Adresse"
                htmlFor="address"
                error={errors.address}
                hint="Elle n’est communiquée au locataire ou client qu’après confirmation."
            >
                <Input
                    id="address"
                    name="address"
                    required
                    autoComplete="street-address"
                    defaultValue={property.address ?? ''}
                    aria-invalid={Boolean(errors.address)}
                />
            </Field>
            <Field
                label="Code postal"
                htmlFor="postal_code"
                error={errors.postal_code}
            >
                <Input
                    id="postal_code"
                    name="postal_code"
                    autoComplete="postal-code"
                    className="max-w-40"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                />
            </Field>
            <div className="grid gap-6 sm:grid-cols-2">
                <Field
                    label="Latitude"
                    htmlFor="latitude"
                    error={errors.latitude}
                    hint="Optionnel (entre -90 et 90), ex. 48.8566."
                >
                    <Input
                        id="latitude"
                        name="latitude"
                        type="number"
                        step="any"
                        min={-90}
                        max={90}
                        placeholder="ex. 48.8566"
                        defaultValue={property.latitude ?? ''}
                        aria-invalid={Boolean(errors.latitude)}
                    />
                </Field>
                <Field
                    label="Longitude"
                    htmlFor="longitude"
                    error={errors.longitude}
                    hint="Optionnel (entre -180 et 180), ex. 2.3522."
                >
                    <Input
                        id="longitude"
                        name="longitude"
                        type="number"
                        step="any"
                        min={-180}
                        max={180}
                        placeholder="ex. 2.3522"
                        defaultValue={property.longitude ?? ''}
                        aria-invalid={Boolean(errors.longitude)}
                    />
                </Field>
            </div>
        </>
    );
}

export function CapacityFields({
    errors,
    property,
}: {
    errors: Errors;
    property: Pick<
        PropertyEditableFields,
        | 'rental_duration'
        | 'furnishing_type'
        | 'max_guests'
        | 'bedrooms'
        | 'beds'
        | 'bathrooms'
        | 'surface_area'
        | 'total_rooms'
        | 'condo_type'
        | 'construction_year'
        | 'fireplace_type'
        | 'accessibility'
        | 'additional_features'
        | 'toilets'
        | 'floor_number'
        | 'total_floors'
        | 'has_elevator'
        | 'has_balcony'
        | 'dpe_rating'
        | 'dpe_energy_value'
        | 'ges_rating'
        | 'ges_value'
        | 'dpe_annual_cost'
    >;
}) {
    const isSale = property.rental_duration === 'sale';
    const isLongTerm = !isSale;
    const [furnishingType, setFurnishingType] = useState<FurnishingType>(
        property.furnishing_type ?? 'furnished',
    );
    const [bedrooms, setBedrooms] = useState<number>(property.bedrooms ?? 1);
    const [bathrooms, setBathrooms] = useState<number>(property.bathrooms ?? 1);
    const [hasElevator, setHasElevator] = useState<boolean>(
        Boolean(property.has_elevator),
    );
    const [hasBalcony, setHasBalcony] = useState<boolean>(
        Boolean(property.has_balcony),
    );

    const derivedGuests = Math.max(1, (bedrooms || 1) * 2);
    const derivedBeds = Math.max(0, bedrooms || 0);

    return (
        <div className="space-y-6">
            {/* Meublé ? Oui / Non */}
            <div className="space-y-2.5">
                <span className="block text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    Meublé ?
                </span>
                <div className="flex flex-wrap gap-3">
                    {[
                        { value: 'furnished' as const, label: 'Oui' },
                        { value: 'unfurnished' as const, label: 'Non' },
                    ].map((opt) => {
                        const isSelected =
                            opt.value === 'furnished'
                                ? furnishingType === 'furnished'
                                : furnishingType !== 'furnished';
                        return (
                            <label
                                key={opt.value}
                                className={cn(
                                    'flex cursor-pointer items-center gap-2.5 rounded-xl border px-4 py-2.5 text-sm font-semibold transition select-none',
                                    isSelected
                                        ? 'border-secondary-600 bg-secondary-50/70 text-secondary-900 dark:border-secondary-500 dark:bg-secondary-950/40 dark:text-secondary-100'
                                        : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300',
                                )}
                            >
                                <input
                                    type="radio"
                                    name="furnishing_type"
                                    value={opt.value}
                                    checked={isSelected}
                                    onChange={() => setFurnishingType(opt.value)}
                                    className="size-4 accent-secondary-600"
                                />
                                <span>{opt.label}</span>
                            </label>
                        );
                    })}
                </div>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
                <Field
                    label="Nombre de pièces"
                    htmlFor="total_rooms"
                    error={errors.total_rooms}
                    hint="Nombre total de pièces (ex. 9 pièces)."
                >
                    <Input
                        id="total_rooms"
                        name="total_rooms"
                        type="number"
                        min={1}
                        max={100}
                        defaultValue={property.total_rooms ?? ''}
                        placeholder="Ex. 9"
                        aria-invalid={Boolean(errors.total_rooms)}
                    />
                </Field>

                <Field
                    label="Superficie nette (pc)"
                    htmlFor="surface_area"
                    error={errors.surface_area}
                    hint="Superficie en pieds carrés (pc)."
                >
                    <Input
                        id="surface_area"
                        name="surface_area"
                        type="number"
                        min={5}
                        max={100000}
                        defaultValue={property.surface_area ?? ''}
                        placeholder="Ex. 1784"
                        aria-invalid={Boolean(errors.surface_area)}
                    />
                </Field>

                <Field
                    label="Nombre de chambres"
                    htmlFor="bedrooms"
                    error={errors.bedrooms}
                    hint="Ex. 0 pour un studio, 1, 2, 3 ou plus."
                >
                    <Input
                        id="bedrooms"
                        name="bedrooms"
                        type="number"
                        required
                        min={0}
                        max={30}
                        value={bedrooms}
                        onChange={(e) =>
                            setBedrooms(Number(e.target.value) || 0)
                        }
                        aria-invalid={Boolean(errors.bedrooms)}
                    />
                </Field>

                <Field
                    label="Nombre de salles de bain"
                    htmlFor="bathrooms"
                    error={errors.bathrooms}
                    hint="La salle de bain comprend déjà le WC."
                >
                    <Input
                        id="bathrooms"
                        name="bathrooms"
                        type="number"
                        required
                        min={1}
                        max={20}
                        value={bathrooms}
                        onChange={(e) =>
                            setBathrooms(
                                Math.max(1, Number(e.target.value) || 1),
                            )
                        }
                        aria-invalid={Boolean(errors.bathrooms)}
                    />
                </Field>
            </div>

            {/* Caractéristiques détaillées */}
            <div className="space-y-4 rounded-2xl border border-zinc-200 bg-zinc-50/50 p-4 dark:border-zinc-800 dark:bg-zinc-900/40">
                <div>
                    <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        Caractéristiques du bien (facultatif)
                    </h4>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        Complétez les caractéristiques affichées sur la fiche du bien.
                    </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                        label="Type de copropriété"
                        htmlFor="condo_type"
                        error={errors.condo_type}
                        hint="Ex. Divise, Indivise (facultatif)."
                    >
                        <Input
                            id="condo_type"
                            name="condo_type"
                            defaultValue={property.condo_type ?? ''}
                            placeholder="Ex. Divise"
                        />
                    </Field>

                    <Field
                        label="Année de construction"
                        htmlFor="construction_year"
                        error={errors.construction_year}
                        hint="Ex. 2004 (facultatif)."
                    >
                        <Input
                            id="construction_year"
                            name="construction_year"
                            type="number"
                            min={1800}
                            max={2100}
                            defaultValue={property.construction_year ?? ''}
                            placeholder="Ex. 2004"
                        />
                    </Field>

                    <Field
                        label="Foyer / Poêle"
                        htmlFor="fireplace_type"
                        error={errors.fireplace_type}
                        hint="Ex. Foyer au gaz, Foyer au bois (facultatif)."
                    >
                        <Input
                            id="fireplace_type"
                            name="fireplace_type"
                            defaultValue={property.fireplace_type ?? ''}
                            placeholder="Ex. Foyer au gaz"
                        />
                    </Field>

                    <Field
                        label="Accessibilité"
                        htmlFor="accessibility"
                        error={errors.accessibility}
                        hint="Ex. Entrée adaptée, Rampe d’accès (facultatif)."
                    >
                        <Input
                            id="accessibility"
                            name="accessibility"
                            defaultValue={property.accessibility ?? ''}
                            placeholder="Ex. Entrée adaptée"
                        />
                    </Field>

                    <Field
                        label="Caractéristiques additionnelles"
                        htmlFor="additional_features"
                        error={errors.additional_features}
                        hint="Ex. Animaux acceptés sous conditions, Ascenseur, Balcon privé."
                        className="sm:col-span-2"
                    >
                        <Input
                            id="additional_features"
                            name="additional_features"
                            defaultValue={property.additional_features ?? ''}
                            placeholder="Ex. Animaux acceptés sous conditions, Ascenseur, Balcon privé"
                        />
                    </Field>
                </div>
            </div>

            {/* Immeuble & extérieurs (Ascenseur et Balcon facultatifs) */}
            <div className="space-y-4 rounded-2xl border border-zinc-200 bg-zinc-50/50 p-4 dark:border-zinc-800 dark:bg-zinc-900/40">
                <div>
                    <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        Immeuble & extérieurs (facultatif)
                    </h4>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                        label="Étage du logement"
                        htmlFor="floor_number"
                        error={errors.floor_number}
                        hint="Facultatif (0 pour RDC)."
                    >
                        <Input
                            id="floor_number"
                            name="floor_number"
                            type="number"
                            min={0}
                            max={100}
                            defaultValue={property.floor_number ?? ''}
                            placeholder="Ex. 2"
                            aria-invalid={Boolean(errors.floor_number)}
                        />
                    </Field>

                    <Field
                        label="Nombre total d’étages"
                        htmlFor="total_floors"
                        error={errors.total_floors}
                        hint="Facultatif."
                    >
                        <Input
                            id="total_floors"
                            name="total_floors"
                            type="number"
                            min={0}
                            max={100}
                            defaultValue={property.total_floors ?? ''}
                            placeholder="Ex. 5"
                            aria-invalid={Boolean(errors.total_floors)}
                        />
                    </Field>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                    <label
                        className={cn(
                            'flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3.5 transition select-none',
                            hasElevator
                                ? 'border-secondary-500 bg-secondary-50/70 dark:border-secondary-500 dark:bg-secondary-950/40'
                                : 'border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-900',
                        )}
                    >
                        <div>
                            <span className="block text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                                Ascenseur (facultatif)
                            </span>
                            <span className="text-xs text-zinc-500 dark:text-zinc-400">
                                {hasElevator ? 'Oui' : 'Non renseigné / Non'}
                            </span>
                        </div>
                        <input
                            type="checkbox"
                            checked={hasElevator}
                            onChange={(e) => setHasElevator(e.target.checked)}
                            className="size-4 accent-secondary-600"
                        />
                        <input
                            type="hidden"
                            name="has_elevator"
                            value={hasElevator ? 'true' : 'false'}
                        />
                    </label>

                    <label
                        className={cn(
                            'flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3.5 transition select-none',
                            hasBalcony
                                ? 'border-secondary-500 bg-secondary-50/70 dark:border-secondary-500 dark:bg-secondary-950/40'
                                : 'border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-900',
                        )}
                    >
                        <div>
                            <span className="block text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                                Balcon (facultatif)
                            </span>
                            <span className="text-xs text-zinc-500 dark:text-zinc-400">
                                {hasBalcony ? 'Oui' : 'Non renseigné / Non'}
                            </span>
                        </div>
                        <input
                            type="checkbox"
                            checked={hasBalcony}
                            onChange={(e) => setHasBalcony(e.target.checked)}
                            className="size-4 accent-secondary-600"
                        />
                        <input
                            type="hidden"
                            name="has_balcony"
                            value={hasBalcony ? 'true' : 'false'}
                        />
                    </label>
                </div>
            </div>

            <input type="hidden" name="max_guests" value={derivedGuests} />
            <input type="hidden" name="beds" value={derivedBeds} />
        </div>
    );
}

export function AmenitiesFields({
    errors,
    property,
    amenities,
    isOptional = false,
}: {
    errors: Errors;
    property: Pick<PropertyEditableFields, 'amenities'>;
    amenities: HostFormOptions['amenities'];
    isOptional?: boolean;
}) {
    return (
        <div className="space-y-6">
            {isOptional && (
                <p className="rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                    Case <strong>facultative</strong> : cochez uniquement les
                    équipements présents dans le bien, ou passez directement à
                    l’étape suivante.
                </p>
            )}
            <div className="grid gap-8 sm:grid-cols-2">
                {amenities.map((group) => (
                    <fieldset
                        key={group.category}
                        className="flex flex-col gap-2"
                    >
                        <legend className="mb-2 font-semibold">
                            {group.category}
                        </legend>
                        {group.items.map((amenity) => (
                            <label
                                key={amenity.id}
                                className="flex items-center gap-2 text-sm"
                            >
                                <Checkbox
                                    name="amenities[]"
                                    value={amenity.id}
                                    defaultChecked={property.amenities.includes(
                                        amenity.id,
                                    )}
                                />
                                {amenity.name}
                            </label>
                        ))}
                    </fieldset>
                ))}
                {errors.amenities && (
                    <p className="text-sm text-red-600 sm:col-span-2 dark:text-red-400">
                        {errors.amenities}
                    </p>
                )}
            </div>
        </div>
    );
}

export function PricingFields({
    errors,
    property,
    bookingModes,
}: {
    errors: Errors;
    property: Pick<
        PropertyEditableFields,
        | 'rental_duration'
        | 'price_per_night'
        | 'sale_price'
        | 'cleaning_fee'
        | 'visit_fee'
        | 'min_nights'
        | 'max_nights'
        | 'monthly_rent'
        | 'security_deposit'
        | 'monthly_charges'
        | 'charges_included'
        | 'charges_included_details'
        | 'charges_excluded_details'
        | 'advance_rent_months'
        | 'min_lease_months'
        | 'check_in_time'
        | 'check_out_time'
        | 'cancellation_days'
        | 'booking_mode'
    >;
    bookingModes: Option[];
}) {
    const isSale = property.rental_duration === 'sale';
    const isLongTerm = !isSale;

    const [rentEuros, setRentEuros] = useState<string>(() =>
        property.monthly_rent > 0 ? String(property.monthly_rent / 100) : '',
    );
    const [depositEuros, setDepositEuros] = useState<string>(() =>
        property.security_deposit >= 0 && property.monthly_rent > 0
            ? String(property.security_deposit / 100)
            : '',
    );
    const [chargesIncluded, setChargesIncluded] = useState<boolean>(
        property.charges_included ?? true,
    );
    const [chargesEuros, setChargesEuros] = useState<string>(() =>
        property.monthly_charges > 0
            ? String(property.monthly_charges / 100)
            : '',
    );
    const [advanceMonths, setAdvanceMonths] = useState<string>(() =>
        String(Math.max(1, property.advance_rent_months || 1)),
    );
    const [minLeaseMonths, setMinLeaseMonths] = useState<string>(() =>
        String(Math.max(1, property.min_lease_months || 12)),
    );
    const [visitFeeEuros, setVisitFeeEuros] = useState<string>(() =>
        property.visit_fee && property.visit_fee > 0
            ? String(property.visit_fee / 100)
            : '0',
    );

    const parsedRentCents = Math.max(
        0,
        Math.round((Number(rentEuros) || 0) * 100),
    );
    const parsedDepositCents = Math.max(
        0,
        Math.round((Number(depositEuros) || 0) * 100),
    );
    const parsedChargesCents = Math.max(
        0,
        Math.round((Number(chargesEuros) || 0) * 100),
    );
    const parsedMonths = Math.max(
        1,
        Math.min(12, Math.trunc(Number(advanceMonths) || 1)),
    );

    const longTermPreview = quoteLongTermUpfront({
        monthlyRent: parsedRentCents,
        securityDeposit: parsedDepositCents,
        monthlyCharges: parsedChargesCents,
        chargesIncluded,
        advanceRentMonths: parsedMonths,
    });

    return (
        <>
            <input
                type="hidden"
                name="rental_duration"
                value={property.rental_duration ?? 'long_term'}
            />

            {isLongTerm ? (
                <div className="space-y-6">
                    <div className="rounded-2xl border border-secondary-200 bg-secondary-50/70 p-4 dark:border-secondary-900/60 dark:bg-secondary-950/30">
                        <div className="flex items-center gap-2">
                            <span className="flex size-6 items-center justify-center rounded-full bg-secondary-600 text-xs font-bold text-white shadow-xs">
                                ✓
                            </span>
                            <h3 className="text-sm font-semibold text-secondary-950 dark:text-secondary-100">
                                Loyer, Charges & Conditions du bail (Location classique)
                            </h3>
                        </div>
                        <p className="mt-1.5 text-xs text-secondary-800 dark:text-secondary-300">
                            Configurez les conditions financières du contrat de bail : loyer mensuel, répartition des charges, caution et organisation des visites.
                        </p>
                    </div>

                    <div className="grid gap-6 sm:grid-cols-2">
                        <Field
                            label="Loyer mensuel (€)"
                            htmlFor="monthly_rent"
                            error={errors.monthly_rent}
                            hint="Montant mensuel hors charges (ou tout compris si charges incluses)."
                        >
                            <Input
                                id="monthly_rent"
                                name="monthly_rent"
                                type="number"
                                required
                                min={50}
                                step="0.01"
                                value={rentEuros}
                                onChange={(e) => setRentEuros(e.target.value)}
                                aria-invalid={Boolean(errors.monthly_rent)}
                            />
                        </Field>

                        <input type="hidden" name="advance_rent_months" value="1" />
                        <input type="hidden" name="min_lease_months" value="12" />
                        <input type="hidden" name="security_deposit" value="0" />

                        {!chargesIncluded && (
                            <Field
                                label="Charges mensuelles (€)"
                                htmlFor="monthly_charges"
                                error={errors.monthly_charges}
                                hint="Ajoutées au loyer à payer à l’entrée (hors caution)."
                            >
                                <Input
                                    id="monthly_charges"
                                    name="monthly_charges"
                                    type="number"
                                    min={0}
                                    step="0.01"
                                    value={chargesEuros}
                                    onChange={(e) =>
                                        setChargesEuros(e.target.value)
                                    }
                                    aria-invalid={Boolean(
                                        errors.monthly_charges,
                                    )}
                                />
                            </Field>
                        )}
                        <Field
                            label="Forfait de réservation de visite (€)"
                            htmlFor="visit_fee"
                            error={errors.visit_fee}
                            hint="Montant forfaitaire demandé au candidat pour confirmer et bloquer son créneau de visite. Indiquez 0 € pour proposer des visites gratuites."
                        >
                            <Input
                                id="visit_fee"
                                name="visit_fee"
                                type="number"
                                min={0}
                                max={1000}
                                step="1"
                                value={visitFeeEuros}
                                onChange={(e) =>
                                    setVisitFeeEuros(e.target.value)
                                }
                                aria-invalid={Boolean(errors.visit_fee)}
                            />
                        </Field>
                    </div>

                    <fieldset className="flex flex-col gap-3">
                        <legend className="mb-1 text-sm font-medium">
                            Régime des charges locatives
                        </legend>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <label className="flex cursor-pointer gap-3 rounded-xl border border-zinc-200 p-4 has-checked:border-primary-500 has-checked:bg-primary-50 dark:border-zinc-700 dark:has-checked:bg-primary-950">
                                <input
                                    type="radio"
                                    name="charges_included"
                                    value="true"
                                    checked={chargesIncluded}
                                    onChange={() => setChargesIncluded(true)}
                                    className="mt-1 accent-primary-600"
                                />
                                <span>
                                    <span className="block font-medium">
                                        Charges comprises
                                    </span>
                                    <span className="text-xs text-zinc-600 dark:text-zinc-400">
                                        Total d’entrée = Loyer + Caution
                                    </span>
                                </span>
                            </label>
                            <label className="flex cursor-pointer gap-3 rounded-xl border border-zinc-200 p-4 has-checked:border-primary-500 has-checked:bg-primary-50 dark:border-zinc-700 dark:has-checked:bg-primary-950">
                                <input
                                    type="radio"
                                    name="charges_included"
                                    value="false"
                                    checked={!chargesIncluded}
                                    onChange={() => setChargesIncluded(false)}
                                    className="mt-1 accent-primary-600"
                                />
                                <span>
                                    <span className="block font-medium">
                                        Charges en sus
                                    </span>
                                    <span className="text-xs text-zinc-600 dark:text-zinc-400">
                                        Total d’entrée = Loyer + Provisions sur charges + Caution
                                    </span>
                                </span>
                            </label>
                        </div>
                    </fieldset>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field
                            label="Ce qui est inclus dans les charges"
                            htmlFor="charges_included_details"
                            error={errors.charges_included_details}
                            hint="Ex. Eau froide, entretien des parties communes, taxe d’ordures ménagères, ascenseur…"
                        >
                            <Textarea
                                id="charges_included_details"
                                name="charges_included_details"
                                rows={3}
                                defaultValue={property.charges_included_details ?? ''}
                                placeholder="Ex. Eau froide, entretien des parties communes, ordures ménagères…"
                            />
                        </Field>

                        <Field
                            label="Ce qui n’est pas inclus dans les charges"
                            htmlFor="charges_excluded_details"
                            error={errors.charges_excluded_details}
                            hint="Ex. Électricité, chauffage individuel, gaz, abonnement internet…"
                        >
                            <Textarea
                                id="charges_excluded_details"
                                name="charges_excluded_details"
                                rows={3}
                                defaultValue={property.charges_excluded_details ?? ''}
                                placeholder="Ex. Électricité, chauffage individuel, internet…"
                            />
                        </Field>
                    </div>

                    <div className="rounded-xl border border-secondary-200 bg-secondary-50/70 p-4 dark:border-secondary-900 dark:bg-secondary-950/40">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-sm font-semibold text-secondary-950 dark:text-secondary-100">
                                Aperçu du montant total à payer à l’entrée
                            </h3>
                            <Badge tone="secondary">
                                Calcul automatique du bail
                            </Badge>
                        </div>
                        <dl className="mt-3 space-y-1.5 text-sm">
                            <div className="flex justify-between gap-4">
                                <dt className="text-zinc-600 dark:text-zinc-400">
                                    Loyer ({plural(parsedMonths, 'mois')} ×{' '}
                                    {formatPrice(longTermPreview.monthly_rent)})
                                </dt>
                                <dd className="font-medium">
                                    {formatPrice(longTermPreview.upfront_rent)}
                                </dd>
                            </div>
                            <div className="flex justify-between gap-4">
                                <dt className="text-zinc-600 dark:text-zinc-400">
                                    Charges
                                </dt>
                                <dd className="font-medium">
                                    {chargesIncluded
                                        ? 'Charges comprises (0 €)'
                                        : formatPrice(
                                            longTermPreview.upfront_charges,
                                        )}
                                </dd>
                            </div>
                            <div className="flex justify-between gap-4">
                                <dt className="text-zinc-600 dark:text-zinc-400">
                                    Caution (toujours sans charges)
                                </dt>
                                <dd className="font-medium">
                                    {formatPrice(
                                        longTermPreview.security_deposit,
                                    )}
                                </dd>
                            </div>
                            <div className="flex justify-between gap-4 border-t border-secondary-200 pt-2 text-base font-bold text-secondary-900 dark:border-secondary-800 dark:text-secondary-100">
                                <dt>Total à payer à l’entrée</dt>
                                <dd>
                                    {formatPrice(longTermPreview.total_price)}
                                </dd>
                            </div>
                        </dl>
                    </div>

                    {/* Hidden inputs to guarantee consistent database schema for standard rental */}
                    <input type="hidden" name="price_per_night" value="0" />
                    <input type="hidden" name="cleaning_fee" value="0" />
                    <input type="hidden" name="min_nights" value="1" />
                    <input type="hidden" name="max_nights" value="" />
                    <input type="hidden" name="check_in_time" value="15:00" />
                    <input type="hidden" name="check_out_time" value="11:00" />
                    <input type="hidden" name="cancellation_days" value="7" />
                    <input type="hidden" name="booking_mode" value="request" />
                </div>
            ) : (
                <div className="space-y-6">
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                        <div className="flex items-center gap-2">
                            <span className="flex size-6 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white shadow-xs">
                                ✓
                            </span>
                            <h3 className="text-sm font-semibold text-emerald-950 dark:text-emerald-100">
                                Prix de vente & Organisation des visites
                            </h3>
                        </div>
                        <p className="mt-1.5 text-xs text-emerald-800 dark:text-emerald-300">
                            Indiquez le prix de vente du bien ainsi que les modalités éventuelles de visite pour les acheteurs intéressés.
                        </p>
                    </div>

                    <div className="grid gap-6 sm:grid-cols-2">
                        <Field
                            label="Prix de vente (€)"
                            htmlFor="sale_price"
                            error={errors.sale_price}
                            hint="Prix net vendeur ou frais d’agence inclus."
                        >
                            <Input
                                id="sale_price"
                                name="sale_price"
                                type="number"
                                required
                                min={1000}
                                step="1"
                                defaultValue={
                                    property.sale_price && property.sale_price > 0
                                        ? property.sale_price / 100
                                        : ''
                                }
                                placeholder="Ex. 250000"
                                aria-invalid={Boolean(errors.sale_price)}
                            />
                        </Field>

                        <Field
                            label="Forfait de visite (€) — optionnel"
                            htmlFor="visit_fee"
                            error={errors.visit_fee}
                            hint="Laissez 0 € pour des visites gratuites."
                        >
                            <Input
                                id="visit_fee"
                                name="visit_fee"
                                type="number"
                                min={0}
                                step="1"
                                value={visitFeeEuros}
                                onChange={(e) => setVisitFeeEuros(e.target.value)}
                                aria-invalid={Boolean(errors.visit_fee)}
                            />
                        </Field>
                    </div>

                    <input type="hidden" name="cancellation_days" value="7" />
                    <input type="hidden" name="booking_mode" value="request" />
                </div>
            )}

            {isLongTerm && (
                <fieldset className="flex flex-col gap-3">
                    <legend className="mb-1 text-sm font-medium">
                        Mode de réservation et de paiement
                    </legend>
                    {bookingModes.map((mode) => (
                        <label
                            key={mode.value}
                            className="flex cursor-pointer gap-3 rounded-xl border border-zinc-200 p-4 has-checked:border-primary-500 has-checked:bg-primary-50 dark:border-zinc-700 dark:has-checked:bg-primary-950"
                        >
                            <input
                                type="radio"
                                name="booking_mode"
                                value={mode.value}
                                defaultChecked={
                                    property.booking_mode === mode.value
                                }
                                className="mt-1 accent-primary-600"
                            />
                            <span>
                                <span className="block font-medium">
                                    {mode.label}
                                </span>
                                <span className="text-sm text-zinc-600 dark:text-zinc-400">
                                    {mode.value === 'instant'
                                        ? 'Le locataire réserve sa date d’entrée et règle immédiatement le total en ligne.'
                                        : 'Vous acceptez ou refusez chaque demande avant que le paiement en ligne ne soit déclenché.'}
                                </span>
                            </span>
                        </label>
                    ))}
                    {errors.booking_mode && (
                        <p className="text-sm text-red-600 dark:text-red-400">
                            {errors.booking_mode}
                        </p>
                    )}
                </fieldset>
            )}
        </>
    );
}
