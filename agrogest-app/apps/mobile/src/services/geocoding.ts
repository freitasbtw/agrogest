import type { Position } from '@/domain/geo';

export interface Place {
  id: string;
  /** Nome curto (cidade, fazenda, rodovia...). */
  name: string;
  /** Resto do endereço, para diferenciar resultados parecidos. */
  detail: string;
  position: Position;
  /** [oeste, sul, leste, norte], quando o lugar tem extensão (município, distrito). */
  bounds: [number, number, number, number] | null;
}

interface NominatimHit {
  place_id: number;
  name?: string;
  display_name: string;
  lat: string;
  lon: string;
  boundingbox?: [string, string, string, string];
}

/**
 * Busca de lugares no OpenStreetMap (Nominatim), grátis e sem chave. A política de uso pede
 * no máximo uma busca por segundo e nada de busca a cada letra: o app só busca ao confirmar.
 */
export async function searchPlaces(query: string, signal?: AbortSignal): Promise<Place[]> {
  const params = new URLSearchParams({
    q: query.trim(),
    format: 'jsonv2',
    limit: '6',
    countrycodes: 'br',
    'accept-language': 'pt-BR',
  });
  const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
    headers: { Accept: 'application/json' },
    signal,
  });
  if (!response.ok) throw new Error('A busca de lugares não respondeu. Tente de novo em instantes.');
  const hits = (await response.json()) as NominatimHit[];
  return hits.map((hit) => {
    // "Região Sudeste" e "Brasil" não ajudam a escolher entre resultados.
    const [first, ...rest] = hit.display_name.split(', ').filter((part) => part !== 'Brasil' && !part.startsWith('Região '));
    const box = hit.boundingbox?.map(Number);
    return {
      id: String(hit.place_id),
      name: hit.name || first,
      detail: (hit.name && hit.name !== first ? [first, ...rest] : rest).slice(0, 3).join(', '),
      position: [Number(hit.lon), Number(hit.lat)],
      // Nominatim devolve [sul, norte, oeste, leste].
      bounds: box && box.every(Number.isFinite) ? [box[2], box[0], box[3], box[1]] : null,
    };
  });
}
