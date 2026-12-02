export const WHATSAPP_NUMBER = "2347041142662";
export const INSTAGRAM_PROFILE = "https://www.instagram.com/raymond_iorliam/";

function moneyNGN(value) {
  return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(value);
}

export function productInquiry(product) {
  const price = Number.isFinite(product.priceNGN) && product.priceNGN >= 0
    ? moneyNGN(product.priceNGN)
    : "To be confirmed";
  const request = product.available === true && Number.isFinite(product.priceNGN)
    ? "I'd love to order the following item:"
    : "I'd love to ask about the following item:";
  return `Hello Risa's Kiddies!\n\n${request}\n\nProduct: ${product.name}\nPrice: ${price}\nQuantity: 1\n\nPlease confirm the available sizes and current stock, and let me know how I can complete my order.\n\nThank you!`;
}

export function createBagOrder(items, products, currency = "NGN", exchangeRate = null) {
  if (!Array.isArray(items) || items.length === 0) return null;
  const hasUsdRate = currency === "USD" && Number.isFinite(exchangeRate) && exchangeRate > 0;
  const lines = ["Hello Risa's Kiddies!", "", "I'd love to order these items:", ""];
  let subtotal = 0;
  for (const item of items) {
    const product = products.find((entry) => entry.id === item.id);
    if (!product || product.available !== true || !Number.isFinite(product.priceNGN)
      || product.priceNGN < 0 || !Number.isInteger(item.quantity) || item.quantity < 1) {
      return null;
    }
    const lineTotal = product.priceNGN * item.quantity;
    subtotal += lineTotal;
    lines.push(`${product.name} x ${item.quantity}`);
    lines.push(`Unit price: ${moneyNGN(product.priceNGN)}`);
    lines.push(`Item total: ${moneyNGN(lineTotal)}`, "");
  }
  lines.push(`Subtotal: ${moneyNGN(subtotal)}`);
  if (hasUsdRate) {
    const moneyUSD = (amount) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount * exchangeRate);
    lines.push(`Indicative USD subtotal: ${moneyUSD(subtotal)}`);
  }
  lines.push("", "Please confirm availability and let me know how I can complete my order.", "", "Thank you!");
  return { message: lines.join("\n"), subtotal };
}

export function openWhatsApp(message) {
  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  window.open(url, "_blank", "noopener,noreferrer");
}

export async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.append(field);
  field.select();
  const copied = document.execCommand("copy");
  field.remove();
  if (!copied) throw new Error("This browser could not copy the order details.");
}
