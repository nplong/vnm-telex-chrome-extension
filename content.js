// ─── Section 1: Data tables ───────────────────────────────────────────────────

const TONE_MAP = {
  sac: {
    'a':'á','e':'é','i':'í','o':'ó','u':'ú','y':'ý',
    'â':'ấ','ê':'ế','ô':'ố',
    'ă':'ắ','ơ':'ớ','ư':'ứ',
    'A':'Á','E':'É','I':'Í','O':'Ó','U':'Ú','Y':'Ý',
    'Â':'Ấ','Ê':'Ế','Ô':'Ố',
    'Ă':'Ắ','Ơ':'Ớ','Ư':'Ứ',
  },
  huyen: {
    'a':'à','e':'è','i':'ì','o':'ò','u':'ù','y':'ỳ',
    'â':'ầ','ê':'ề','ô':'ồ',
    'ă':'ằ','ơ':'ờ','ư':'ừ',
    'A':'À','E':'È','I':'Ì','O':'Ò','U':'Ù','Y':'Ỳ',
    'Â':'Ầ','Ê':'Ề','Ô':'Ồ',
    'Ă':'Ằ','Ơ':'Ờ','Ư':'Ừ',
  },
  hoi: {
    'a':'ả','e':'ẻ','i':'ỉ','o':'ỏ','u':'ủ','y':'ỷ',
    'â':'ẩ','ê':'ể','ô':'ổ',
    'ă':'ẳ','ơ':'ở','ư':'ử',
    'A':'Ả','E':'Ẻ','I':'Ỉ','O':'Ỏ','U':'Ủ','Y':'Ỷ',
    'Â':'Ẩ','Ê':'Ể','Ô':'Ổ',
    'Ă':'Ẳ','Ơ':'Ở','Ư':'Ử',
  },
  nga: {
    'a':'ã','e':'ẽ','i':'ĩ','o':'õ','u':'ũ','y':'ỹ',
    'â':'ẫ','ê':'ễ','ô':'ỗ',
    'ă':'ẵ','ơ':'ỡ','ư':'ữ',
    'A':'Ã','E':'Ẽ','I':'Ĩ','O':'Õ','U':'Ũ','Y':'Ỹ',
    'Â':'Ẫ','Ê':'Ễ','Ô':'Ỗ',
    'Ă':'Ẵ','Ơ':'Ỡ','Ư':'Ữ',
  },
  nang: {
    'a':'ạ','e':'ẹ','i':'ị','o':'ọ','u':'ụ','y':'ỵ',
    'â':'ậ','ê':'ệ','ô':'ộ',
    'ă':'ặ','ơ':'ợ','ư':'ự',
    'A':'Ạ','E':'Ẹ','I':'Ị','O':'Ọ','U':'Ụ','Y':'Ỵ',
    'Â':'Ậ','Ê':'Ệ','Ô':'Ộ',
    'Ă':'Ặ','Ơ':'Ợ','Ư':'Ự',
  },
};

// Build reverse map: toned char -> base vowel
const STRIP_TONE = (() => {
  const map = {};
  for (const toneObj of Object.values(TONE_MAP)) {
    for (const [base, toned] of Object.entries(toneObj)) {
      map[toned] = base;
    }
  }
  return map;
})();

// [trigger, lower replacement, upper replacement]
const DIGRAPHS = [
  ['dd', 'đ', 'Đ'],
  ['aa', 'â', 'Â'],
  ['aw', 'ă', 'Ă'],
  ['ee', 'ê', 'Ê'],
  ['oo', 'ô', 'Ô'],
  ['ow', 'ơ', 'Ơ'],
  ['uw', 'ư', 'Ư'],
];

const TONE_KEYS = { s: 'sac', f: 'huyen', r: 'hoi', x: 'nga', j: 'nang' };

// All base vowels (lower and upper) for vowel-group detection
const BASE_VOWELS = new Set([
  'a','e','i','o','u','y','â','ê','ô','ă','ơ','ư',
  'A','E','I','O','U','Y','Â','Ê','Ô','Ă','Ơ','Ư',
]);

function isVowelChar(ch) {
  return BASE_VOWELS.has(ch) || (ch in STRIP_TONE);
}

function stripToneChar(ch) {
  return STRIP_TONE[ch] || ch;
}

// ─── Section 2: Telex engine ──────────────────────────────────────────────────

function applyTelex(text) {
  return text.split(/(\s+)/).map(token => {
    if (/^\s+$/.test(token)) return token;
    return processWord(token);
  }).join('');
}

function processWord(word) {
  // Step 1: apply digraphs left-to-right, case-aware
  let w = applyDigraphs(word);

  // Step 2: check if last char is a tone key
  const lastCh = w[w.length - 1];
  const toneName = TONE_KEYS[lastCh ? lastCh.toLowerCase() : ''];
  if (!toneName) return w;

  // Step 3: strip tone key to get stem
  const stem = w.slice(0, -1);
  if (stem.length === 0) return w;

  // Step 4: find last vowel group in stem
  const result = applyToneToStem(stem, toneName);
  if (result === null) {
    // No vowel found: return literal (tone key treated as normal letter)
    return w;
  }
  return result;
}

function applyDigraphs(word) {
  let result = '';
  let i = 0;
  while (i < word.length) {
    let matched = false;
    if (i + 1 < word.length) {
      const pair = word[i] + word[i + 1];
      const pairLower = pair.toLowerCase();
      for (const [trigger, lower, upper] of DIGRAPHS) {
        if (pairLower === trigger) {
          // Case-aware: if first char is uppercase, use upper replacement
          result += (word[i] === word[i].toUpperCase() && word[i] !== word[i].toLowerCase())
            ? upper
            : lower;
          i += 2;
          matched = true;
          break;
        }
      }
    }
    if (!matched) {
      result += word[i];
      i++;
    }
  }
  return result;
}

function applyToneToStem(stem, toneName) {
  // Find the last vowel group (contiguous vowel chars) in stem
  let groupEnd = -1;
  let groupStart = -1;

  for (let i = stem.length - 1; i >= 0; i--) {
    if (isVowelChar(stem[i])) {
      if (groupEnd === -1) groupEnd = i;
      groupStart = i;
    } else if (groupEnd !== -1) {
      // We've passed the last vowel group
      break;
    }
  }

  if (groupEnd === -1) return null; // no vowel found

  // Extract vowel group as array of base chars (strip existing tones)
  const groupChars = [];
  for (let i = groupStart; i <= groupEnd; i++) {
    groupChars.push(stem[i]);
  }

  // Strip existing tone from each char in group (for tone replacement)
  const baseChars = groupChars.map(stripToneChar);

  // Determine placement index within the vowel group
  const len = groupChars.length;
  let placeIdx;
  if (len >= 3) {
    placeIdx = 1;
  } else if (len === 2) {
    const lastBase = baseChars[1].toLowerCase();
    placeIdx = (lastBase === 'i' || lastBase === 'y') ? 0 : 1;
  } else {
    placeIdx = 0;
  }

  // Apply tone to the chosen vowel
  const toneMap = TONE_MAP[toneName];
  const targetBase = baseChars[placeIdx];
  const toned = toneMap[targetBase];
  if (!toned) return null; // char not in tone map (shouldn't happen for valid vowels)

  // Rebuild stem with toned vowel
  const newGroup = baseChars.slice();
  newGroup[placeIdx] = toned;

  return stem.slice(0, groupStart) + newGroup.join('') + stem.slice(groupEnd + 1);
}

// ─── Section 3: Mouse tracking ───────────────────────────────────────────────

let lastMouseX = window.innerWidth / 2;
let lastMouseY = window.innerHeight / 2;

document.addEventListener('mousemove', (e) => {
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
}, { passive: true });

document.addEventListener('click', (e) => {
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
}, { passive: true });

// ─── Section 4: Positioning ───────────────────────────────────────────────────

function applyPositioning(box, mode) {
  const BOX_W = 340;
  const BOX_H = 160; // estimated

  if (mode === 'center') {
    box.style.top = '50%';
    box.style.left = '50%';
    box.style.transform = 'translate(-50%, -50%)';
    box.style.bottom = 'auto';
    box.style.right = 'auto';
  } else if (mode === 'cursor') {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const offset = 10;
    let x = lastMouseX + offset;
    let y = lastMouseY + offset;
    // Clamp to viewport
    x = Math.min(x, vw - BOX_W - 8);
    y = Math.min(y, vh - BOX_H - 8);
    x = Math.max(x, 8);
    y = Math.max(y, 8);
    box.style.left = x + 'px';
    box.style.top = y + 'px';
    box.style.transform = 'none';
    box.style.bottom = 'auto';
    box.style.right = 'auto';
  } else { // corner
    box.style.bottom = '20px';
    box.style.right = '20px';
    box.style.top = 'auto';
    box.style.left = 'auto';
    box.style.transform = 'none';
  }
}

// ─── Section 5: DOM injection / cleanup ──────────────────────────────────────

function injectBox(settings) {
  if (document.getElementById('viet-telex-box')) return; // guard duplicate

  const mode = (settings && settings.appearanceMode) || 'center';

  // Backdrop (center mode only)
  let backdrop = null;
  if (mode === 'center') {
    backdrop = document.createElement('div');
    backdrop.id = 'viet-telex-backdrop';
    backdrop.addEventListener('mousedown', (e) => {
      e.preventDefault();
      closeBox();
    });
    document.body.appendChild(backdrop);
  }

  // Box
  const box = document.createElement('div');
  box.id = 'viet-telex-box';

  // Header
  const header = document.createElement('div');
  header.id = 'viet-telex-header';

  const title = document.createElement('span');
  title.id = 'viet-telex-title';
  title.textContent = 'Vietnamese Telex';

  const closeBtn = document.createElement('span');
  closeBtn.id = 'viet-telex-close';
  closeBtn.textContent = '×';
  closeBtn.title = 'Close (Esc)';
  closeBtn.addEventListener('mousedown', (e) => {
    e.preventDefault();
    closeBox();
  });

  header.appendChild(title);
  header.appendChild(closeBtn);

  // Textarea
  const textarea = document.createElement('textarea');
  textarea.id = 'viet-telex-textarea';
  textarea.rows = 3;
  textarea.placeholder = 'Type Telex here…';
  textarea.addEventListener('input', onInput);
  textarea.addEventListener('keydown', onKeydown);

  // Hint bar
  const hint = document.createElement('span');
  hint.id = 'viet-telex-hint';
  hint.textContent = 'Enter: copy & close  •  Shift+Enter: newline  •  Esc: close';

  box.appendChild(header);
  box.appendChild(textarea);
  box.appendChild(hint);

  applyPositioning(box, mode);
  document.body.appendChild(box);

  textarea.focus();
}

function closeBox() {
  const box = document.getElementById('viet-telex-box');
  const backdrop = document.getElementById('viet-telex-backdrop');
  if (box) box.remove();
  if (backdrop) backdrop.remove();
}

function copyAndClose() {
  const textarea = document.getElementById('viet-telex-textarea');
  if (!textarea) return;
  const text = textarea.value;

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => closeBox()).catch(() => {
      execCommandCopy(text);
      closeBox();
    });
  } else {
    execCommandCopy(text);
    closeBox();
  }
}

function execCommandCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); } catch (_) {}
  ta.remove();
}

// ─── Section 6: Event handlers ────────────────────────────────────────────────

function onInput(e) {
  const textarea = e.target;
  const cursor = textarea.selectionStart;
  const oldLen = textarea.value.length;

  const converted = applyTelex(textarea.value);
  const newLen = converted.length;
  const lengthDiff = newLen - oldLen;

  textarea.value = converted;
  const newCursor = cursor + lengthDiff;
  textarea.setSelectionRange(newCursor, newCursor);
}

function onKeydown(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    copyAndClose();
  } else if (e.key === 'Escape') {
    e.preventDefault();
    closeBox();
  }
  // Shift+Enter: default behavior (inserts newline)
}

// ─── Section 7: Global Alt+V listener ────────────────────────────────────────

document.addEventListener('keydown', (e) => {
  if (
    e.altKey &&
    (e.key === 'v' || e.key === 'V') &&
    !e.ctrlKey &&
    !e.metaKey
  ) {
    e.preventDefault();
    e.stopPropagation();

    // Toggle behavior
    if (document.getElementById('viet-telex-box')) {
      closeBox();
      return;
    }

    chrome.storage.sync.get('appearanceMode', (data) => {
      injectBox(data);
    });
  }
}, true); // capture phase
