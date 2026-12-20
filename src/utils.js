// Safe Unicode Base64 encoding & decoding
export function encodeName(name) {
  if (!name || !name.trim()) return '';
  try {
    const bytes = new TextEncoder().encode(name.trim());
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  } catch (e) {
    return encodeURIComponent(name.trim());
  }
}

export function decodeName(str) {
  if (!str) return '';
  try {
    // Restore base64 standard chars if URL-safe
    let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4) {
      base64 += '=';
    }
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  } catch (e) {
    try {
      return decodeURIComponent(str);
    } catch {
      return str;
    }
  }
}

export function getSenderName() {
  const url = new URL(window.location.href);
  
  // Check /w/CODE in path
  const pathMatch = window.location.pathname.match(/\/w\/([^/?#]+)/i);
  if (pathMatch && pathMatch[1]) {
    const decoded = decodeName(pathMatch[1]);
    if (decoded) return decoded;
  }

  // Check ?w=CODE query
  const w = url.searchParams.get('w');
  if (w) {
    const decoded = decodeName(w);
    if (decoded) return decoded;
  }

  // Check ?name=NAME query
  const name = url.searchParams.get('name') || url.searchParams.get('from');
  if (name) {
    return name.trim();
  }

  // Check hash #NAME or #CODE
  if (window.location.hash && window.location.hash.length > 1) {
    const hash = window.location.hash.slice(1);
    const decoded = decodeName(hash);
    if (decoded) return decoded;
    return hash;
  }

  return '';
}

export function triggerHaptic(pattern = 15) {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch (e) {}
  }
}

