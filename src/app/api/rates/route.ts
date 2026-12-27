import { NextResponse } from 'next/server';

const FALLBACK_RATES = {
  EUR: 1,
  RSD: 117.2,
  USD: 1.09,
};

interface OpenErApiResponse {
  result?: string;
  rates?: {
    RSD?: number;
    USD?: number;
  };
  time_last_update_utc?: string;
}

export async function GET() {
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/EUR', {
      next: { revalidate: 21600 }, // kešira kurs 6 sati na serveru
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const data = (await res.json()) as OpenErApiResponse;
    const rsd = data.rates?.RSD;
    const usd = data.rates?.USD;

    if (
      data.result !== 'success' ||
      typeof rsd !== 'number' ||
      typeof usd !== 'number'
    ) {
      throw new Error('Unexpected API payload');
    }

    return NextResponse.json({
      rates: {
        EUR: 1,
        RSD: Number(rsd.toFixed(2)),
        USD: Number(usd.toFixed(4)),
      },
      source: 'live',
      updatedAt: data.time_last_update_utc ?? new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({
      rates: FALLBACK_RATES,
      source: 'fallback',
      updatedAt: new Date().toISOString(),
    });
  }
}
