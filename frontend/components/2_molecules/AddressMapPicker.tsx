"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Script from "next/script";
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

function getAddressComponent(
  components: google.maps.GeocoderAddressComponent[] | undefined,
  type: string,
) {
  return components?.find((component) => component.types.includes(type))?.long_name ?? "";
}

function createSelection(
  address: string,
  components: google.maps.GeocoderAddressComponent[] | undefined,
  location: google.maps.LatLng,
): AddressMapSelection {
  return {
    fullAddress: address,
    city:
      getAddressComponent(components, "locality") ||
      getAddressComponent(components, "administrative_area_level_2") ||
      getAddressComponent(components, "administrative_area_level_1"),
    postalCode: getAddressComponent(components, "postal_code"),
    latitude: location.lat(),
    longitude: location.lng(),
  };
}

export function AddressMapPicker({
  initialLocation,
  onClose,
  onSelect,
}: AddressMapPickerProps) {
  const mapElementRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markerRef = useRef<google.maps.Marker | null>(null);
  const geocoderRef = useRef<google.maps.Geocoder | null>(null);
  const listenersRef = useRef<google.maps.MapsEventListener[]>([]);
  const onCloseRef = useRef(onClose);
  const geocodeRequestRef = useRef(0);
  const [selection, setSelection] = useState<AddressMapSelection | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [isResolvingAddress, setIsResolvingAddress] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  const reverseGeocode = useCallback((location: google.maps.LatLng) => {
    const geocoder = geocoderRef.current;
    if (!geocoder) return;

    const requestId = ++geocodeRequestRef.current;
    setSelection(null);
    setIsResolvingAddress(true);
    setMapError(null);
    geocoder.geocode({ location, region: "ID" }, (results, status) => {
      if (requestId !== geocodeRequestRef.current) return;

      setIsResolvingAddress(false);
      if (status !== google.maps.GeocoderStatus.OK || !results?.[0]) {
        setMapError("Alamat untuk titik ini tidak ditemukan. Coba pilih titik lain.");
        return;
      }

      setSelection(createSelection(results[0].formatted_address, results[0].address_components, location));
    });
  }, []);

  const initializeMap = useCallback(() => {
    if (!mapElementRef.current || !searchInputRef.current || !window.google?.maps) {
      setMapError("Peta gagal dimuat. Periksa konfigurasi Google Maps API.");
      return;
    }
    if (mapRef.current) return;

    const initialPosition = initialLocation
      ? { lat: initialLocation.latitude, lng: initialLocation.longitude }
      : { lat: -2.5, lng: 118 };
    const map = new google.maps.Map(mapElementRef.current, {
      center: initialPosition,
      zoom: initialLocation ? 16 : 4,
      streetViewControl: false,
      mapTypeControl: false,
      fullscreenControl: false,
      gestureHandling: "greedy",
    });
    const marker = new google.maps.Marker({
      map,
      position: initialLocation ? initialPosition : undefined,
      draggable: true,
    });
    const geocoder = new google.maps.Geocoder();
    const autocomplete = new google.maps.places.Autocomplete(searchInputRef.current, {
      componentRestrictions: { country: "id" },
      fields: ["address_components", "formatted_address", "geometry"],
    });

    mapRef.current = map;
    markerRef.current = marker;
    geocoderRef.current = geocoder;

    listenersRef.current.push(
      map.addListener("click", (event: google.maps.MapMouseEvent) => {
        if (!event.latLng) return;
        marker.setPosition(event.latLng);
        reverseGeocode(event.latLng);
      }),
      marker.addListener("dragend", () => {
        const location = marker.getPosition();
        if (location) reverseGeocode(location);
      }),
      autocomplete.addListener("place_changed", () => {
        const place = autocomplete.getPlace();
        const location = place.geometry?.location;
        if (!location) {
          setMapError("Pilih salah satu alamat dari daftar pencarian.");
          return;
        }

        marker.setPosition(location);
        map.panTo(location);
        map.setZoom(16);
        if (place.formatted_address) {
          geocodeRequestRef.current += 1;
          setIsResolvingAddress(false);
          setMapError(null);
          setSelection(
            createSelection(place.formatted_address, place.address_components, location),
          );
        } else {
          reverseGeocode(location);
        }
      }),
    );

    setMapReady(true);
    if (initialLocation) {
      marker.setPosition(initialPosition);
      reverseGeocode(new google.maps.LatLng(initialPosition));
    }
  }, [initialLocation, reverseGeocode]);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const listeners = listenersRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    searchInputRef.current?.focus();
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onCloseRef.current();
    }
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      listeners.forEach((listener) => listener.remove());
      listeners.length = 0;
      markerRef.current?.setMap(null);
      mapRef.current = null;
      markerRef.current = null;
      geocoderRef.current = null;
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {apiKey && (
        <Script
          src={`https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&libraries=places&language=id&region=ID`}
          strategy="afterInteractive"
          onReady={initializeMap}
          onError={() => setMapError("Google Maps gagal dimuat. Periksa API key dan API yang aktif.")}
        />
      )}
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="address-map-title"
        className="relative flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-outline px-5 py-4 sm:px-6">
          <div>
            <h2 id="address-map-title" className="text-lg font-semibold text-on-surface">
              Pilih alamat domisili
            </h2>
            <p className="mt-1 text-xs leading-5 text-on-surface-muted">
              Cari alamat atau tekan peta untuk menentukan titik rumahmu.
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

        <div className="space-y-3 overflow-y-auto p-4 sm:p-6">
          <label className="relative block">
            <span className="sr-only">Cari alamat di Google Maps</span>
            <Search
              size={17}
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-muted"
            />
            <input
              ref={searchInputRef}
              type="search"
              placeholder="Cari nama jalan, gedung, atau area"
              className="h-12 w-full rounded-xl border border-outline-strong/50 bg-white pl-11 pr-4 text-sm text-on-surface outline-none placeholder:text-on-surface-muted/70 focus:border-2 focus:border-primary"
            />
          </label>

          <div className="relative overflow-hidden rounded-2xl border border-outline">
            <div
              ref={mapElementRef}
              role="application"
              aria-label="Peta untuk memilih alamat domisili"
              className="h-[min(54dvh,34rem)] min-h-72 w-full bg-surface"
            />
            {!mapReady && !mapError && apiKey && (
              <div className="absolute inset-0 flex items-center justify-center gap-2 bg-surface/90 text-sm text-on-surface-muted">
                <LoaderCircle size={18} className="animate-spin" />
                Memuat peta...
              </div>
            )}
          </div>

          {!apiKey && (
            <p role="alert" className="rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger">
              Google Maps API key belum tersedia. Isi NEXT_PUBLIC_GOOGLE_MAPS_API_KEY di
              frontend/.env.local lalu mulai ulang aplikasi.
            </p>
          )}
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
            Peta dan pencarian alamat disediakan Google Maps.
          </p>
        </div>

        <footer className="flex justify-end gap-3 border-t border-outline px-5 py-4 sm:px-6">
          <Button type="button" variant="outlined" onClick={onClose}>
            Batal
          </Button>
          <Button
            type="button"
            disabled={!selection || isResolvingAddress}
            onClick={() => {
              if (!selection) return;
              onSelect(selection);
            }}
          >
            Gunakan alamat ini
          </Button>
        </footer>
      </section>
    </div>
  );
}
