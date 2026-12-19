// Helper DOM kecil agar kode halaman tetap ringkas dan terbaca.

/**
 * Membuat elemen: h('div', { class: 'card', onclick: fn }, child1, 'teks', ...)
 * Properti `on*` menjadi event listener, `html` mengisi innerHTML, nilai null/false diabaikan.
 */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2), value);
    else if (key === 'html') el.innerHTML = value;
    else if (key === 'style' && typeof value === 'object') Object.assign(el.style, value);
    else if (value === true) el.setAttribute(key, '');
    else el.setAttribute(key, value);
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

/** Mengganti isi elemen. */
export function mount(el, ...children) {
  el.replaceChildren();
  append(el, children);
  return el;
}

const numberFormat = new Intl.NumberFormat('id-ID');
const decimalFormat = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** 88234 → "88.234" */
export const fmtInt = (n) => numberFormat.format(n);
/** 12.345 → "12,35" */
export const fmtDec = (n) => decimalFormat.format(n);
/** Bilangan bulat tanpa desimal, selain itu 2 desimal: 17 → "17", 15.51 → "15,51" */
export const fmtNum = (n) => (Number.isInteger(n) ? numberFormat.format(n) : decimalFormat.format(n));

/** Label dan kelas warna per algoritma. */
export const ALGO_META = {
  iterative: { label: 'Iteratif', cls: 'iter' },
  recursive: { label: 'Rekursif', cls: 'rec' },
};

/** Segmented control (pilihan tunggal atau ganda). */
export function segmented({ options, value, multiple = false, block = false, label, onChange }) {
  let selected = multiple ? new Set(value) : value;
  const buttons = options.map((opt) =>
    h(
      'button',
      {
        type: 'button',
        'aria-pressed': String(multiple ? selected.has(opt.value) : selected === opt.value),
        onclick: () => {
          if (multiple) {
            if (selected.has(opt.value) && selected.size === 1) return; // minimal satu pilihan
            selected.has(opt.value) ? selected.delete(opt.value) : selected.add(opt.value);
          } else {
            selected = opt.value;
          }
          buttons.forEach((b, i) =>
            b.setAttribute('aria-pressed', String(multiple ? selected.has(options[i].value) : selected === options[i].value)),
          );
          onChange(multiple ? [...selected] : selected);
        },
      },
      opt.dot ? h('span', { class: `dot ${opt.dot}` }) : null,
      opt.label,
    ),
  );
  return h('div', { class: `segmented${block ? ' block' : ''}`, role: 'group', 'aria-label': label }, buttons);
}
