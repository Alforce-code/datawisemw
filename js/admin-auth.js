/* ==========================================================================
   DataWise MW Admin Access Gate
   Note: Client-side passcode gate for this static site. Stores a SHA-256 hash
   (never plaintext) in localStorage and active session state in sessionStorage.
   For full server-side security in production, connect an auth provider such
   as Firebase Auth, Supabase Auth, or Netlify Identity.
   ========================================================================== */

(function (window) {
  'use strict';

  const HASH_KEY = 'datawisemw_admin_hash_v1';
  const SESSION_KEY = 'datawisemw_admin_session_v1';

  // SHA-256 hash of initial setup passcode (change anytime inside Admin panel)
  const DEFAULT_HASH = '0135b5ab403685ba210845408bc0f99df05ea38fcf5ed184b3962e7b2d2ba4ac';

  // Pure-JS SHA-256 fallback (works even over file:// where crypto.subtle may be absent)
  function sha256HexSync(ascii) {
    function rightRotate(value, amount) {
      return (value >>> amount) | (value << (32 - amount));
    }
    const maxWord = Math.pow(2, 32);
    const lengthProperty = 'length';
    let i, j;
    let result = '';
    const words = [];
    const asciiBitLength = ascii[lengthProperty] * 8;
    let hash = sha256HexSync.h = sha256HexSync.h || [];
    const k = sha256HexSync.k = sha256HexSync.k || [];
    let primeCounter = k[lengthProperty];
    const isComposite = {};
    for (let candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (i = 0; i < 313; i += candidate) {
          isComposite[i] = candidate;
        }
        hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
      }
    }
    ascii += '\x80';
    while (ascii[lengthProperty] % 64 - 56) ascii += '\x00';
    for (i = 0; i < ascii[lengthProperty]; i++) {
      j = ascii.charCodeAt(i);
      words[i >> 2] |= j << ((3 - i) % 4) * 8;
    }
    words[words[lengthProperty]] = ((asciiBitLength / maxWord) | 0);
    words[words[lengthProperty]] = (asciiBitLength);
    let h = hash.slice(0, 8);
    for (j = 0; j < words[lengthProperty];) {
      const w = words.slice(j, j += 16);
      const oldHash = h.slice(0);
      for (i = 0; i < 64; i++) {
        const w15 = w[i - 15], w2 = w[i - 2];
        const a = h[0], e = h[4];
        const temp1 = h[7]
          + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25))
          + ((e & h[5]) ^ ((~e) & h[6]))
          + k[i]
          + (w[i] = (i < 16) ? w[i] : (
            w[i - 16]
            + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3))
            + w[i - 7]
            + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))
          ) | 0);
        const temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22))
          + ((a & h[1]) ^ (a & h[2]) ^ (h[1] & h[2]));
        h = [(temp1 + temp2) | 0].concat(h);
        h[4] = (h[4] + temp1) | 0;
        h.length = 8;
      }
      for (i = 0; i < 8; i++) {
        h[i] = (h[i] + oldHash[i]) | 0;
      }
    }
    for (i = 0; i < 8; i++) {
      for (j = 3; j + 1; j--) {
        const b = (h[i] >> (j * 8)) & 255;
        result += ((b < 16) ? 0 : '') + b.toString(16);
      }
    }
    return result;
  }

  async function hashPasscode(text) {
    const salted = 'dwmw::' + String(text || '');
    if (window.crypto && window.crypto.subtle) {
      try {
        const data = new TextEncoder().encode(salted);
        const buf = await window.crypto.subtle.digest('SHA-256', data);
        return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
      } catch (e) {}
    }
    // UTF-8 encode to byte string for sync fallback
    const utf8 = unescape(encodeURIComponent(salted));
    return sha256HexSync(utf8);
  }

  function getStoredHash() {
    try {
      return localStorage.getItem(HASH_KEY) || DEFAULT_HASH;
    } catch (e) {
      return DEFAULT_HASH;
    }
  }

  function isAdmin() {
    try {
      return sessionStorage.getItem(SESSION_KEY) === 'active';
    } catch (e) {
      return false;
    }
  }

  async function login(passcode) {
    const h = await hashPasscode(passcode);
    if (h === getStoredHash()) {
      sessionStorage.setItem(SESSION_KEY, 'active');
      return true;
    }
    return false;
  }

  function logout() {
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch (e) {}
  }

  async function changePasscode(currentPass, newPass) {
    const ok = await login(currentPass);
    if (!ok) return { ok: false, error: 'Current password is incorrect.' };
    if (!newPass || newPass.length < 6) {
      return { ok: false, error: 'New password must be at least 6 characters.' };
    }
    const newHash = await hashPasscode(newPass);
    localStorage.setItem(HASH_KEY, newHash);
    sessionStorage.setItem(SESSION_KEY, 'active');
    return { ok: true };
  }

  window.DWAuth = {
    isAdmin,
    login,
    logout,
    changePasscode,
    hashPasscode
  };
})(window);
