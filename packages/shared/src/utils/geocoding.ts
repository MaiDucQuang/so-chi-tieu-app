/**
 * Chuyển tọa độ GPS (lat, lon) thành địa chỉ tiếng Việt qua OpenStreetMap Nominatim.
 * Nếu đang Offline hoặc bị lỗi mạng, trả về chuỗi tọa độ để vẫn lưu được vị trí.
 */
export async function reverseGeocodeNominatim(
  latitude: number,
  longitude: number
): Promise<string> {
  const coordFallback = `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      latitude
    )}&lon=${encodeURIComponent(longitude)}&accept-language=vi`;

    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
      },
    });
    if (!res.ok) return coordFallback;
    const data = (await res.json()) as {
      display_name?: string;
      address?: {
        road?: string;
        house_number?: string;
        suburb?: string;
        city_district?: string;
        district?: string;
        city?: string;
        town?: string;
        state?: string;
      };
    };

    const addr = data.address;
    if (addr) {
      const street = [addr.house_number, addr.road].filter(Boolean).join(' ');
      const area = addr.suburb || addr.city_district || addr.district;
      const city = addr.city || addr.town || addr.state;
      const concise = [street, area, city].filter(Boolean).join(', ');
      if (concise) return concise;
    }
    return data.display_name ?? coordFallback;
  } catch {
    return coordFallback;
  }
}
