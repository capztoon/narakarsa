import { NextResponse } from "next/server";

interface GeoapifyProperties {
  formatted?: unknown;
  lat?: unknown;
  lon?: unknown;
  city?: unknown;
  town?: unknown;
  village?: unknown;
  municipality?: unknown;
  county?: unknown;
  state_district?: unknown;
  state?: unknown;
  postcode?: unknown;
}

function getAddressResults(value: unknown) {
  if (!value || typeof value !== "object" || !("features" in value)) return [];
  const features = value.features;
  if (!Array.isArray(features)) return [];

  return features.flatMap((feature) => {
    if (!feature || typeof feature !== "object" || !("properties" in feature)) {
      return [];
    }

    const value = feature.properties;
    if (!value || typeof value !== "object" || Array.isArray(value)) return [];
    const properties = value as GeoapifyProperties;
    if (
      typeof properties.formatted !== "string" ||
      typeof properties.lat !== "number" ||
      typeof properties.lon !== "number" ||
      !Number.isFinite(properties.lat) ||
      !Number.isFinite(properties.lon)
    ) {
      return [];
    }

    const city = [
      properties.city,
      properties.town,
      properties.village,
      properties.municipality,
      properties.county,
      properties.state_district,
      properties.state,
    ].find((part): part is string => typeof part === "string");

    return [{
      display_name: properties.formatted,
      lat: properties.lat,
      lon: properties.lon,
      city: city ?? "",
      postalCode: typeof properties.postcode === "string" ? properties.postcode : "",
    }];
  });
}

function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

export async function GET(request: Request) {
  const apiKey = process.env.GEOAPIFY_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: "Geoapify belum dikonfigurasi. Tambahkan GEOAPIFY_API_KEY di environment." },
      { status: 503 },
    );
  }

  const params = new URL(request.url).searchParams;
  const type = params.get("type");
  if (type !== "search" && type !== "reverse") {
    return badRequest("Jenis pencarian alamat tidak valid.");
  }

  const geoapifyParams = new URLSearchParams({
    apiKey,
    lang: "id",
  });

  if (type === "search") {
    const text = params.get("text")?.trim();
    if (!text || text.length > 200) {
      return badRequest("Masukkan alamat dengan panjang maksimal 200 karakter.");
    }
    geoapifyParams.set("text", `${text}, Indonesia`);
    geoapifyParams.set("filter", "countrycode:id");
    geoapifyParams.set("limit", "5");
  } else {
    const latitude = Number(params.get("lat"));
    const longitude = Number(params.get("lon"));
    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return badRequest("Koordinat lokasi tidak valid.");
    }
    geoapifyParams.set("lat", latitude.toString());
    geoapifyParams.set("lon", longitude.toString());
    geoapifyParams.set("limit", "1");
  }

  const geoapifyUrl = new URL(`https://api.geoapify.com/v1/geocode/${type}`);
  geoapifyUrl.search = geoapifyParams.toString();

  let response: Response;
  try {
    response = await fetch(geoapifyUrl, {
      signal: request.signal,
      cache: "no-store",
    });
  } catch (error) {
    if (request.signal.aborted) return new Response(null, { status: 499 });
    console.error("Unable to reach the Geoapify geocoding API.", error);
    return NextResponse.json(
      { error: "Tidak dapat menghubungi layanan pencarian alamat. Coba lagi." },
      { status: 503 },
    );
  }

  if (!response.ok) {
    if (response.status === 429) {
      return NextResponse.json(
        { error: "Kuota pencarian alamat sedang habis. Coba lagi nanti." },
        { status: 429 },
      );
    }
    console.error("Geoapify geocoding request failed with status.", response.status);
    return NextResponse.json(
      { error: "Layanan pencarian alamat sedang tidak tersedia. Coba lagi nanti." },
      { status: 502 },
    );
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch (error) {
    console.error("Geoapify returned an unreadable geocoding response.", error);
    return NextResponse.json(
      { error: "Layanan pencarian alamat mengirim respons yang tidak valid." },
      { status: 502 },
    );
  }

  return NextResponse.json(
    { results: getAddressResults(data) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
