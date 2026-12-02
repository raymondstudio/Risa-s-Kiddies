const EXCHANGE_API = "https://open.er-api.com/v6/latest/NGN";
const FALLBACK_USD_PER_NGN = null;
let rateState = { rate: null, updatedAt: null, source: "unavailable" };

export async function loadExchangeRate() {
  try {
    const response = await fetch(EXCHANGE_API, { cache: "no-store" });
    if (!response.ok) throw new Error(`Exchange-rate service returned ${response.status}`);
    const payload = await response.json();
    const rate = payload?.result === "success" ? Number(payload?.rates?.USD) : NaN;
    if (!Number.isFinite(rate) || rate <= 0) throw new Error("Exchange-rate response did not contain a valid NGN to USD rate");
    rateState = { rate, updatedAt: payload.time_last_update_utc || new Date().toISOString(), source: "live" };
  } catch (error) {
    if (FALLBACK_USD_PER_NGN !== null && Number.isFinite(FALLBACK_USD_PER_NGN) && FALLBACK_USD_PER_NGN > 0) {
      rateState = { rate: FALLBACK_USD_PER_NGN, updatedAt: null, source: "configured fallback" };
      return rateState;
    }
    console.warn("Live USD conversion is unavailable; NGN display and shopping continue.", error);
    rateState = { rate: null, updatedAt: null, source: "unavailable" };
  }
  return rateState;
}

export function getRateState() {
  return rateState;
}

export function formatPrice(priceNGN, currency = "NGN") {
  if (!Number.isFinite(priceNGN) || priceNGN < 0) {
    return currency === "USD" ? "USD estimate unavailable" : "Price to be confirmed";
  }
  if (currency === "USD") {
    if (rateState.rate === null) return "USD estimate unavailable";
    return `≈ ${new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(priceNGN * rateState.rate)}`;
  }
  return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(priceNGN);
}

export function formatRateNote(currency, productsHavePrices) {
  const rateStatus = rateState.updatedAt
    ? `The live USD reference rate was last updated ${new Date(rateState.updatedAt).toLocaleString()}.`
    : rateState.source === "configured fallback"
      ? "A configured fallback rate is in use, but its refresh date has not been supplied."
      : "A live exchange rate is currently unavailable.";
  if (!productsHavePrices) {
    return `Prices are awaiting owner approval. USD estimates require a confirmed price. ${rateStatus}`;
  }
  if (currency !== "USD") {
    return `NGN prices shown. ${rateStatus}`;
  }
  if (!rateState.rate) return "USD estimates are temporarily unavailable. NGN prices remain unchanged.";
  return `USD amounts are indicative. ${rateStatus}`;
}
