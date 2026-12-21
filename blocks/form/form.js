import { toClassName } from '../../scripts/aem.js';

const FIELD_TYPES = [
  'text', 'email', 'tel', 'number', 'zip', 'date', 'select', 'textarea',
  'checkbox', 'radio', 'hidden', 'heading', 'note', 'submit',
];
const CONFIG_KEYS = ['action', 'success', 'submit-label'];

let formCount = 0;

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([key, value]) => {
    if (value === undefined || value === null || value === false) return;
    if (key === 'class') node.className = value;
    else if (value === true) node.setAttribute(key, '');
    else node.setAttribute(key, value);
  });
  children.flat().forEach((child) => {
    if (child === undefined || child === null || child === '') return;
    node.append(child);
  });
  return node;
}

const cellText = (cell) => (cell ? cell.textContent.replace(/\s+/g, ' ').trim() : '');

/** Returns the rich content of a cell (unwraps a single <p>) as nodes. */
function richNodes(cell) {
  if (!cell) return [];
  const { children } = cell;
  if (children.length === 1 && children[0].tagName === 'P') return [...children[0].childNodes];
  return [...cell.childNodes];
}

function autocompleteFor(name, type) {
  if (type === 'email') return 'email';
  if (type === 'tel') return 'tel';
  if (type === 'zip') return 'postal-code';
  const n = name.toLowerCase();
  if (/first/.test(n)) return 'given-name';
  if (/last|surname/.test(n)) return 'family-name';
  if (/company|organi[sz]ation/.test(n)) return 'organization';
  if (/street|address/.test(n)) return 'street-address';
  if (/city|town/.test(n)) return 'address-level2';
  if (/state|province/.test(n)) return 'address-level1';
  if (/zip|postal/.test(n)) return 'postal-code';
  if (/country/.test(n)) return 'country-name';
  if (n === 'name' || /full-?name/.test(n)) return 'name';
  return undefined;
}

function splitOptions(text) {
  return text.split(',').map((o) => o.trim()).filter(Boolean);
}

function buildLabel(id, labelNodes, required) {
  const label = el('label', { for: id });
  label.append(...labelNodes);
  if (required) {
    label.append(' ', el('span', { class: 'form-req', 'aria-hidden': 'true' }, '*'));
  }
  return label;
}

function buildField(row, formId, usedNames) {
  const cells = [...row.children];
  const labelCell = cells[0];
  const labelText = cellText(labelCell);
  let type = toClassName(cellText(cells[1])) || 'text';
  if (!FIELD_TYPES.includes(type)) type = 'text';
  const flags = splitOptions(cellText(cells[4]).toLowerCase());
  const required = flags.includes('required');
  const extra = cellText(cells[3]);

  const widthClass = flags.includes('half') ? 'form-half' : 'form-full';

  if (type === 'heading') {
    if (!labelText) return null;
    const h = el('h3', { class: 'form-heading' });
    h.append(...richNodes(labelCell));
    return el('div', { class: 'form-item form-full form-item-heading' }, h);
  }
  if (type === 'note') {
    if (!labelCell || !labelCell.textContent.trim()) return null;
    const note = el('div', { class: 'form-note' });
    note.append(...labelCell.childNodes);
    return el('div', { class: 'form-item form-full form-item-note' }, note);
  }
  if (type === 'submit') {
    return { submitLabel: labelText };
  }

  // keep the authored field name (case preserved for the submit payload), sanitised
  const authoredName = cellText(cells[2]).replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
  let name = authoredName || toClassName(labelText) || `field-${usedNames.size + 1}`;
  if (type !== 'radio' && type !== 'checkbox') {
    let unique = name;
    let i = 2;
    while (usedNames.has(unique)) { unique = `${name}-${i}`; i += 1; }
    name = unique;
  }
  usedNames.add(name);
  const id = `${formId}-${name}`;

  if (type === 'hidden') {
    return el('input', { type: 'hidden', name, value: extra });
  }

  const item = el('div', { class: `form-item form-item-${type} ${widthClass}` });

  if (type === 'checkbox' || type === 'radio') {
    const options = splitOptions(extra);
    if (type === 'checkbox' && options.length === 0) {
      // single checkbox (e.g. consent) — label is rich text
      const input = el('input', {
        type: 'checkbox', id, name, value: 'yes', required,
      });
      const text = el('span', { class: 'form-check-text' });
      text.append(...richNodes(labelCell));
      if (required) text.append(' ', el('span', { class: 'form-req', 'aria-hidden': 'true' }, '*'));
      item.append(el('label', { class: 'form-check', for: id }, input, text));
      return item;
    }
    const opts = options.length ? options : ['Yes', 'No'];
    const legend = el('legend');
    legend.append(...richNodes(labelCell));
    if (required) legend.append(' ', el('span', { class: 'form-req', 'aria-hidden': 'true' }, '*'));
    const fieldset = el('fieldset', { class: 'form-group' }, legend);
    const list = el('div', { class: `form-options${opts.length > 3 ? ' form-options-cols' : ''}` });
    opts.forEach((opt, i) => {
      const optId = `${id}-${i + 1}`;
      // radio: native required on the group; checkbox group: validated on submit
      const input = el('input', {
        type,
        id: optId,
        name,
        value: opt,
        required: type === 'radio' && required,
      });
      list.append(el('label', { class: 'form-check', for: optId }, input, el('span', {}, opt)));
    });
    if (type === 'checkbox' && required) fieldset.dataset.required = 'true';
    fieldset.append(list);
    item.append(fieldset);
    return item;
  }

  const labelNodes = richNodes(labelCell);
  const label = buildLabel(id, labelNodes.length ? labelNodes : [name], required);
  let control;
  if (type === 'select') {
    control = el('select', { id, name, required });
    const options = splitOptions(extra);
    const hasPlaceholder = options.length && /^--.*--$|^select\b/i.test(options[0]);
    if (!options.length || (required && !hasPlaceholder && options.length > 1)) {
      control.append(el('option', { value: '' }, '--None--'));
    }
    options.forEach((opt, i) => {
      const isPlaceholder = i === 0 && hasPlaceholder;
      control.append(el('option', { value: isPlaceholder ? '' : opt }, opt));
    });
    const wrap = el('div', { class: 'form-select' }, control);
    item.append(label, wrap);
    return item;
  }
  if (type === 'textarea') {
    control = el('textarea', {
      id, name, required, rows: '4', placeholder: extra || undefined,
    });
  } else {
    let inputType = type;
    const attrs = {};
    if (type === 'zip') {
      inputType = 'text';
      attrs.inputmode = 'numeric';
    }
    control = el('input', {
      type: inputType,
      id,
      name,
      required,
      placeholder: extra || undefined,
      autocomplete: autocompleteFor(name, type),
      ...attrs,
    });
  }
  item.append(label, control);
  return item;
}

function collectData(form) {
  const data = {};
  const fd = new FormData(form);
  fd.forEach((value, key) => {
    if (data[key] !== undefined) data[key] = `${data[key]}, ${value}`;
    else data[key] = value;
  });
  return data;
}

function checkGroups(form) {
  let valid = true;
  form.querySelectorAll('fieldset[data-required="true"]').forEach((fs) => {
    const boxes = [...fs.querySelectorAll('input[type="checkbox"]')];
    const ok = boxes.some((b) => b.checked);
    if (boxes[0]) {
      boxes[0].setCustomValidity(ok ? '' : 'Please select at least one option.');
    }
    if (!ok) valid = false;
  });
  return valid;
}

export default function decorate(block) {
  formCount += 1;
  const formId = `mf-form-${formCount}`;
  const rows = [...block.children];
  const config = {};
  const fieldRows = [];

  rows.forEach((row) => {
    const cells = [...row.children];
    const key = toClassName(cellText(cells[0]));
    const secondIsType = FIELD_TYPES.includes(toClassName(cellText(cells[1])));
    if (CONFIG_KEYS.includes(key) && cells.length <= 2 && !secondIsType) {
      if (key === 'action') {
        const a = cells[1] && cells[1].querySelector('a[href]');
        config.action = a ? a.href : cellText(cells[1]);
      } else if (key === 'success') {
        config.success = cells[1] ? [...cells[1].childNodes] : [];
      } else {
        config.submitLabel = cellText(cells[1]);
      }
    } else if (cells.length && cellText(row) !== '') {
      fieldRows.push(row);
    }
  });

  const isInline = block.classList.contains('inline');
  if (block.classList.contains('dark') || block.closest('.form-dark')) {
    block.classList.add('form-theme-dark');
  }
  const form = el('form', { class: 'form-body', id: formId });
  const fields = el('div', { class: 'form-fields' });
  const usedNames = new Set();
  let submitLabel = config.submitLabel || '';

  fieldRows.forEach((row) => {
    try {
      const result = buildField(row, formId, usedNames);
      if (!result) return;
      if (result.submitLabel !== undefined) {
        if (!config.submitLabel && result.submitLabel) submitLabel = result.submitLabel;
        return;
      }
      fields.append(result);
    } catch (e) {
      // eslint-disable-next-line no-console
      console.warn('form: could not build field', e);
    }
  });

  if (isInline && !fields.querySelector('input:not([type="hidden"]), select, textarea')) {
    // newsletter default: a single email field
    const id = `${formId}-email`;
    fields.append(el(
      'div',
      { class: 'form-item form-item-email form-full' },
      el('label', { for: id }, 'Email'),
      el('input', {
        type: 'email', id, name: 'email', required: true, placeholder: 'Your email address', autocomplete: 'email',
      }),
    ));
  }
  if (isInline) {
    fields.querySelectorAll('label:not(.form-check)').forEach((l) => l.classList.add('form-sr-only'));
  }

  const button = el('button', { type: 'submit', class: 'button primary form-submit' }, submitLabel || (isInline ? 'Subscribe' : 'Submit'));
  const actions = el('div', { class: 'form-actions' }, button);

  const success = el('div', {
    class: 'form-success', role: 'status', 'aria-live': 'polite', hidden: true,
  });
  const error = el('div', { class: 'form-error', role: 'alert', hidden: true });

  form.append(fields, actions);

  form.addEventListener('change', (e) => {
    if (e.target.matches('fieldset[data-required="true"] input')) checkGroups(form);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    error.hidden = true;
    const groupsValid = checkGroups(form);
    if (!form.checkValidity() || !groupsValid) {
      form.reportValidity();
      return;
    }
    const showSuccess = () => {
      success.replaceChildren();
      if (config.success && config.success.length) {
        config.success.forEach((n) => success.append(n.cloneNode(true)));
      } else {
        success.append(el('p', {}, isInline ? 'Thanks — you\u2019re signed up.' : 'Thanks — your request has been sent.'));
      }
      success.hidden = false;
      if (isInline) {
        form.hidden = true;
      } else {
        form.reset();
      }
      success.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };

    if (!config.action) {
      showSuccess();
      return;
    }

    button.disabled = true;
    form.setAttribute('aria-busy', 'true');
    try {
      const resp = await fetch(config.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: collectData(form) }),
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      showSuccess();
    } catch (err) {
      error.textContent = 'Sorry, something went wrong while sending your request. Please try again.';
      error.hidden = false;
    } finally {
      button.disabled = false;
      form.removeAttribute('aria-busy');
    }
  });

  if (config.action) form.dataset.action = config.action;
  block.replaceChildren(form, success, error);
}
