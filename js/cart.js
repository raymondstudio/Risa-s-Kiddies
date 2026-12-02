const STORAGE_KEY = "risas-kiddies-bag-v1";

function readStoredBag() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(parsed)
      ? parsed.filter((item) => typeof item.id === "string" && Number.isInteger(item.quantity) && item.quantity > 0)
      : [];
  } catch (error) {
    console.warn("Saved bag could not be read; starting with an empty bag.", error);
    return [];
  }
}

export const bag = readStoredBag();

export function saveBag() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bag));
    return true;
  } catch (error) {
    console.error("Shopping bag could not be saved to this browser.", error);
    return false;
  }
}

export function addToBag(product, quantity = 1) {
  if (!product || product.available !== true || !Number.isFinite(product.priceNGN) || product.priceNGN < 0) {
    return "unavailable";
  }
  const existing = bag.find((item) => item.id === product.id);
  if (existing) existing.quantity += quantity;
  else bag.push({ id: product.id, quantity });
  if (!saveBag()) {
    if (existing) existing.quantity -= quantity;
    else bag.pop();
    return "storage-error";
  }
  return "added";
}

export function updateQuantity(productId, delta) {
  const item = bag.find((entry) => entry.id === productId);
  if (!item) return true;
  const previousQuantity = item.quantity;
  item.quantity += delta;
  if (item.quantity <= 0) {
    const index = bag.indexOf(item);
    bag.splice(index, 1);
    if (!saveBag()) {
      bag.splice(index, 0, item);
      item.quantity = previousQuantity;
      return false;
    }
    return true;
  }
  if (!saveBag()) {
    item.quantity = previousQuantity;
    return false;
  }
  return true;
}

export function removeFromBag(productId) {
  const index = bag.findIndex((entry) => entry.id === productId);
  if (index === -1) return true;
  const [removed] = bag.splice(index, 1);
  if (!saveBag()) {
    bag.splice(index, 0, removed);
    return false;
  }
  return true;
}

export function clearBag() {
  const previous = [...bag];
  bag.splice(0, bag.length);
  if (!saveBag()) {
    bag.push(...previous);
    return false;
  }
  return true;
}

export function bagItemCount() {
  return bag.reduce((total, item) => total + item.quantity, 0);
}
