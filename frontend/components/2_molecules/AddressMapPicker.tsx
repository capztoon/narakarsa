"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import type { Map as LeafletMap, Marker as LeafletMarker } from "leaflet";
import { LoaderCircle, MapPin, Search, X } from "lucide-react";
import { Button } from "@/components/1_atoms";

export interface AddressMapSelection {
  fullAddress: string;
  city: string;
  postalCode: string;
  latitude: number;
  longitude: number;
}

interface AddressMapPickerProps {
  initialLocation: { latitude: number; longitude: number } | null;
  onClose: () => void;
  onSelect: (selection: AddressMapSelection) => void;
}

interface NominatimPlace {
  display_name: string;
  lat: number;
  lon: number;
  address: Record<string, string>;
}

const NOMINATIM_BASE_URL = "https://nominatim.openstreetmap.org";
const NOMINATIM_MIN_INTERVAL_MS = 1100;
let lastNominatimRequestAt = 0;

function parseNominatimPlace(value: unknown): NominatimPlace | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const latitude = typeof record.lat === "string" ? Number(record.lat) : Number.NaN;
  const longitude = typeof record.lon === "string" ? Number(record.lon) : Number.NaN;
  if (
    typeof record.display_name !== "string" ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    return null;
  }

  const addressValue = record.address;
  const address: Record<string, string> = {};
  if (addressValue && typeof addressValue === "object" && !Array.isArray(addressValue)) {
    for (const [key, item] of Object.entries(addressValue)) {
      if (typeof item === "string") address[key] = item;
    }
  }

  return {
    display_name: record.display_name,
    lat: latitude,
    lon: longitude,
    address,
  };
}

function toSelection(place: NominatimPlace): AddressMapSelection {
  return {
    fullAddress: place.display_name,
    city:
      place.address.city ??
      place.address.town ??
      place.address.village ??
      place.address.municipality ??
      place.address.county ??
      place.address.state_district ??
      place.address.state ??
      "",
    postalCode: place.address.postcode ?? "",
    latitude: place.lat,
    longitude: place.lon,
  };
}

async function requestNominatim(path: string, signal: AbortSignal): Promise<unknown> {
  const waitMs = Math.max(
    0,
    NOMINATIM_MIN_INTERVAL_MS - (Date.now() - lastNominatimRequestAt),
  );
  if (waitMs > 0) {
    await new Promise<void>((resolve) => window.setTimeout(resolve, waitMs));
  }
  if (signal.aborted) throw new DOMException("Request dibatalkan.", "AbortError");

  lastNominatimRequestAt = Date.now();
  const response = await fetch(`${NOMINATIM_BASE_URL}${path}`, {
    headers: { "Accept-Language": "id" },
    signal,
  });
  if (response.status === 429) {
    throw new Error("Pencarian sedang dibatasi. Tunggu sebentar sebelum mencoba lagi.");
  }
  if (!response.ok) {
    throw new Error("Layanan pencarian alamat sedang tidak tersedia. Coba lagi nanti.");
  }
  return response.json();
}

function toPlaceList(value: unknown): NominatimPlace[] {
  if (!Array.isArray(value)) return [];
  return value
    .map(parseNominatimPlace)
    .filter((place): place is NominatimPlace => place !== null);
}

export function AddressMapPicker({
  initialLocation,
  onClose,
  onSelect,
}: AddressMapPickerProps) {
  const mapElementRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<LeafletMarker | null>(null);
  const requestControllerRef = useRef<AbortController | null>(null);
  const onCloseRef = useRef(onClose);
  const requestIdRef = useRef(0);
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState<NominatimPlace[]>([]);
  const [selection, setSelection] = useState<AddressMapSelection | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isResolvingAddress, setIsResolvingAddress] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);

  const resolveAddress = useCallback(
    async (latitude: number, longitude: number) => {
      requestControllerRef.current?.abort();
      const controller = new AbortController();
      requestControllerRef.current = controller;
      const requestId = ++requestIdRef.current;
      setSelection(null);
      setPlaces([]);
      setIsResolvingAddress(true);
      setMapError(null);

      try {
        const params = new URLSearchParams({
          format: "jsonv2",
          lat: latitude.toString(),
          lon: longitude.toString(),
          zoom: "18",
          addressdetails: "1",
        });
        const result = parseNominatimPlace(
          await requestNominatim(`/reverse?${params.toString()}`, controller.signal),
        );
        if (requestId !== requestIdRef.current) return;
        if (!result) {
          setMapError("Alamat untuk titik ini tidak ditemukan. Coba pilih titik lain.");
          return;
        }
        setSelection(toSelection(result));
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
        setMapError(
          error instanceof Error
            ? error.message
            : "Alamat gagal dicari. Periksa koneksi lalu coba lagi.",
        );
      } finally {
        if (requestId === requestIdRef.current) setIsResolvingAddress(false);
      }
    },
    [],
  );

  const placeMarker = useCallback(
    async (latitude: number, longitude: number) => {
      const map = mapRef.current;
      if (!map) return;

      const leaflet = await import("leaflet");
      const position: [number, number] = [latitude, longitude];
      if (!markerRef.current) {
        const icon = leaflet.divIcon({
          className: "address-map-marker",
          html: '<span aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 22s8-7.2 8-13a8 8 0 1 0-16 0c0 5.8 8 13 8 13Z"/><circle cx="12" cy="9" r="2.5"/></svg></span>',
          iconSize: [32, 42],
          iconAnchor: [16, 42],
        });
        const marker = leaflet.marker(position, { icon, draggable: true }).addTo(map);
        marker.on("dragend", () => {
          const movedTo = marker.getLatLng();
          void resolveAddress(movedTo.lat, movedTo.lng);
        });
        markerRef.current = marker;
      } else {
        markerRef.current.setLatLng(position);
      }
      map.flyTo(position, Math.max(map.getZoom(), 15));
    },
    [resolveAddress],
  );

  const initialLatitude = initialLocation?.latitude ?? null;
  const initialLongitude = initialLocation?.longitude ?? null;

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const searchTerm = query.trim();
    if (!searchTerm) {
      setMapError("Masukkan nama jalan, tempat, atau kota yang ingin dicari.");
      return;
    }

    requestControllerRef.current?.abort();
    const controller = new AbortController();
    requestControllerRef.current = controller;
    const requestId = ++requestIdRef.current;
    setIsSearching(true);
    setMapError(null);
    setPlaces([]);

    try {
      const params = new URLSearchParams({
        q: `${searchTerm}, Indonesia`,
        format: "jsonv2",
        addressdetails: "1",
        limit: "5",
        countrycodes: "id",
      });
      const results = toPlaceList(
        await requestNominatim(`/search?${params.toString()}`, controller.signal),
      );
      if (requestId !== requestIdRef.current) return;
      setPlaces(results);
      if (results.length === 0) {
        setMapError("Alamat tidak ditemukan. Coba gunakan nama area yang lebih umum.");
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setMapError(
        error instanceof Error
          ? error.message
          : "Pencarian gagal. Periksa koneksi lalu coba lagi.",
      );
    } finally {
      if (requestId === requestIdRef.current) setIsSearching(false);
    }
  }

  async function choosePlace(place: NominatimPlace) {
    setSelection(toSelection(place));
    setPlaces([]);
    setMapError(null);
    await placeMarker(place.lat, place.lon);
  }

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    let isCancelled = false;
    let resizeTimer: number | undefined;

    async function initializeMap() {
      if (!mapElementRef.current) return;

      try {
        const leaflet = await import("leaflet");
        if (isCancelled || !mapElementRef.current) return;

        const initialPosition: [number, number] =
          initialLatitude !== null && initialLongitude !== null
            ? [initialLatitude, initialLongitude]
            : [-2.5, 118];
        const map = leaflet
          .map(mapElementRef.current, {
            center: initialPosition,
            zoom: initialLatitude !== null ? 15 : 4,
            scrollWheelZoom: true,
          })
          .setView(initialPosition, initialLatitude !== null ? 15 : 4);
        leaflet
          .tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution:
              '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
          })
          .addTo(map);
        mapRef.current = map;
        map.on("click", (event) => {
          void placeMarker(event.latlng.lat, event.latlng.lng);
          void resolveAddress(event.latlng.lat, event.latlng.lng);
        });
        setMapReady(true);
        resizeTimer = window.setTimeout(() => map.invalidateSize(), 100);

        if (initialLatitude !== null && initialLongitude !== null) {
          await placeMarker(initialLatitude, initialLongitude);
          await resolveAddress(initialLatitude, initialLongitude);
        }
      } catch (error) {
        if (isCancelled) return;
        console.error("Unable to initialize the address map.", error);
        setMapError("Peta gagal dimuat. Periksa koneksi internet lalu coba lagi.");
      }
    }

    void initializeMap();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    searchInputRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onCloseRef.current();
    }
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      isCancelled = true;
      if (resizeTimer !== undefined) window.clearTimeout(resizeTimer);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      requestControllerRef.current?.abort();
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [
    initialLatitude,
    initialLongitude,
    placeMarker,
    resolveAddress,
  ]);

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="address-map-title"
        className="relative flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-outline px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 id="address-map-title" className="text-lg font-semibold text-on-surface">
              Pilih area di peta
            </h2>
            <p className="mt-1 text-xs leading-5 text-on-surface-muted">
              Cari alamat atau tekan peta untuk memilih titik.
            </p>
          </div>
          <button
            type="button"
            aria-label="Tutup peta"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-on-surface-muted transition hover:bg-surface hover:text-on-surface"
          >
            <X size={18} />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3 sm:p-6">
          <form onSubmit={handleSearch} className="flex gap-2">
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">Cari alamat atau kota di Indonesia</span>
              <Search
                size={17}
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-muted"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari nama jalan, gedung, atau kota"
                className="h-12 w-full rounded-xl border border-outline-strong/50 bg-white pl-11 pr-4 text-sm text-on-surface outline-none placeholder:text-on-surface-muted/70 focus:border-2 focus:border-primary"
              />
            </label>
            <Button type="submit" disabled={isSearching} className="h-12 shrink-0 px-4">
              {isSearching ? (
                <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
              ) : (
                "Cari"
              )}
            </Button>
          </form>

          {places.length > 0 && (
            <ul
              aria-label="Hasil pencarian alamat"
              className="max-h-48 divide-y divide-outline overflow-y-auto rounded-2xl border border-outline bg-white"
            >
              {places.map((place) => (
                <li key={`${place.lat}:${place.lon}`}>
                  <button
                    type="button"
                    onClick={() => void choosePlace(place)}
                    className="flex w-full items-start gap-2 px-4 py-3 text-left text-sm transition hover:bg-surface"
                  >
                    <MapPin size={16} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                    <span>{place.display_name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="relative overflow-hidden rounded-2xl border border-outline">
            <div
              ref={mapElementRef}
              role="application"
              aria-label="Peta OpenStreetMap untuk memilih lokasi"
              className="address-map h-[min(46dvh,34rem)] min-h-64 w-full bg-surface sm:h-[min(54dvh,34rem)] sm:min-h-72"
            />
            {!mapReady && !mapError && (
              <div className="absolute inset-0 flex items-center justify-center gap-2 bg-surface/90 text-sm text-on-surface-muted">
                <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
                Memuat peta...
              </div>
            )}
          </div>

          {mapError && (
            <p role="alert" className="rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger">
              {mapError}
            </p>
          )}
          {isResolvingAddress && (
            <p className="text-xs text-on-surface-muted">Mencari nama alamat...</p>
          )}
          {selection && (
            <div className="flex items-start gap-2 rounded-xl bg-surface px-4 py-3">
              <MapPin size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-primary" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-on-surface">{selection.fullAddress}</p>
                <p className="mt-1 text-xs text-on-surface-muted">
                  {selection.latitude.toFixed(6)}, {selection.longitude.toFixed(6)}
                </p>
              </div>
            </div>
          )}
          <p className="text-xs leading-5 text-on-surface-muted">
            Peta dari OpenStreetMap. Pencarian alamat gratis dari Nominatim; gunakan tombol Cari
            seperlunya, bukan autocomplete.
          </p>
        </div>

        <footer className="flex shrink-0 flex-col-reverse gap-2 border-t border-outline px-4 py-3 sm:flex-row sm:justify-end sm:gap-3 sm:px-6 sm:py-4">
          <Button type="button" variant="outlined" className="w-full sm:w-auto" onClick={onClose}>
            Batal
          </Button>
          <Button
            type="button"
            className="w-full sm:w-auto"
            disabled={!selection || isResolvingAddress}
            onClick={() => {
              if (selection) onSelect(selection);
            }}
          >
            Gunakan lokasi ini
          </Button>
        </footer>
      </section>
    </div>
  );
}
