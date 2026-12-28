// The wind in Ithaca right now, for the leaves. Visitors only ever talk to this site:
// Cloudflare asks Open-Meteo (open-meteo.com, CC BY 4.0) and keeps the answer for 15 minutes.
const SOURCE = 'https://api.open-meteo.com/v1/forecast?latitude=42.44&longitude=-76.5'
  + '&current=wind_speed_10m,wind_gusts_10m,wind_direction_10m&wind_speed_unit=mph';

export async function onRequestGet() {
  try {
    const answer = await fetch(SOURCE, { cf: { cacheTtl: 900, cacheEverything: true }, signal: AbortSignal.timeout(4000) });
    if (!answer.ok) throw new Error(answer.status);
    const { current } = await answer.json();
    return Response.json(
      { speed: current.wind_speed_10m, gust: current.wind_gusts_10m, from: current.wind_direction_10m },
      { headers: { 'cache-control': 'public, max-age=900' } },
    );
  } catch {
    return new Response(null, { status: 502, headers: { 'cache-control': 'no-store' } });
  }
}
