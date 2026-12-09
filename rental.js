const RENTAL_WHATSAPP = '911234567890';
const RENTAL_MAX_DAYS = 30;

const RENTAL_MACHINES = {
    'combine-harvester': {
        name: 'Combine Harvester',
        category: 'Harvesting',
        price: 2000,
        image: '/machinery/combine-harvester.jpg'
    },
    'threshing-machine': {
        name: 'Threshing Machine',
        category: 'Post-harvest',
        price: 800,
        image: '/machinery/threshing-machine.jpg'
    },
    'precision-seed-drill': {
        name: 'Precision Seed Drill',
        category: 'Sowing',
        price: 600,
        image: '/machinery/seed-drill.jpg'
    }
};

let rentalInitialized = false;
let rentalNotify = null;
let activeRentalId = null;
let pendingRental = null;
let lastRentalTrigger = null;

export function initializeMachineryRental(showNotification) {
    if (typeof showNotification === 'function') rentalNotify = showNotification;
    if (rentalInitialized) return;

    const section = document.getElementById('harvesting-section');
    const dialog = document.getElementById('rentalDialog');
    if (!section || !dialog) return;

    rentalInitialized = true;
    bindRentalEvents(section, dialog);
}

function bindRentalEvents(section, dialog) {
    section.addEventListener('click', function (event) {
        if (!(event.target instanceof Element)) return;
        const trigger = event.target.closest('[data-rental-book]');
        if (!trigger) return;
        event.preventDefault();
        openRentalDialog(trigger.getAttribute('data-rental-book'), trigger);
    });

    dialog.addEventListener('click', function (event) {
        if (!(event.target instanceof Element)) return;

        if (event.target === dialog || event.target.closest('[data-rental-close]')) {
            closeRentalDialog();
            return;
        }

        const editButton = event.target.closest('[data-rental-edit]');
        if (editButton && pendingRental) {
            const machine = RENTAL_MACHINES[pendingRental.machineId];
            const draft = pendingRental.draft;
            pendingRental = null;
            if (machine) {
                renderRentalForm(machine, draft);
                const closeButton = dialog.querySelector('[data-rental-close]');
                if (closeButton) closeButton.focus({ preventScroll: true });
            }
        }
    });

    dialog.addEventListener('submit', handleRentalSubmit);

    dialog.addEventListener('input', function (event) {
        if (!(event.target instanceof Element)) return;
        clearFieldError(event.target);
        if (event.target.id === 'rentalDays') updateEstimate();
    });

    dialog.addEventListener('close', function () {
        document.body.classList.remove('rental-dialog-open');
        if (lastRentalTrigger && document.contains(lastRentalTrigger)) {
            lastRentalTrigger.focus({ preventScroll: true });
        }
        lastRentalTrigger = null;
    });
}

function openRentalDialog(machineId, trigger) {
    const machine = RENTAL_MACHINES[machineId];
    const dialog = document.getElementById('rentalDialog');
    if (!machine || !dialog) return;

    activeRentalId = machineId;
    pendingRental = null;
    lastRentalTrigger = trigger || null;
    renderRentalForm(machine, initialDraft());

    if (!dialog.open) dialog.showModal();
    document.body.classList.add('rental-dialog-open');

    const content = document.getElementById('rentalDialogContent');
    if (content) content.scrollTop = 0;

    const closeButton = dialog.querySelector('[data-rental-close]');
    if (closeButton) closeButton.focus({ preventScroll: true });
}

function closeRentalDialog() {
    const dialog = document.getElementById('rentalDialog');
    document.body.classList.remove('rental-dialog-open');
    if (dialog && dialog.open) {
        dialog.close();
    }
}

function initialDraft() {
    const account = readSavedAccount();
    return {
        date: todayValue(),
        days: 1,
        name: account && account.name ? String(account.name) : '',
        phone: account && account.phone ? normalizePhone(account.phone) : '',
        village: '',
        district: account && account.district ? String(account.district) : '',
        acres: account && account.acres ? String(account.acres) : '',
        operator: true,
        transport: false,
        notes: ''
    };
}

function renderRentalForm(machine, draft) {
    const content = document.getElementById('rentalDialogContent');
    if (!content) return;

    const today = todayValue();
    const date = draft && draft.date ? draft.date : today;
    const days = draft && draft.days ? String(draft.days) : '1';
    const operatorChecked = draft && draft.operator ? ' checked' : '';
    const transportChecked = draft && draft.transport ? ' checked' : '';

    const header = '<div class="rental-dialog-header">' +
        '<img class="rental-dialog-machine" src="' + escapeHtml(machine.image) + '" alt="" width="156" height="132">' +
        '<div class="rental-dialog-heading">' +
            '<span class="rental-dialog-kicker">Machinery rental</span>' +
            '<h2 id="rentalDialogTitle">' + escapeHtml(machine.name) + '</h2>' +
            '<p>Starting at ' + money(machine.price) + ' / day</p>' +
        '</div>' +
        '<button type="button" class="rental-dialog-close" data-rental-close aria-label="Close rental request"><i class="fas fa-times" aria-hidden="true"></i></button>' +
    '</div>';

    const body = '<div class="rental-dialog-body">' +
        '<p class="rental-dialog-intro">Tell us when and where you need the machine. This is a request, not a confirmed booking.</p>' +
        '<form id="rentalRequestForm" class="rental-form" novalidate>' +
            '<div class="rental-form-grid">' +
                '<div class="rental-field">' +
                    '<label for="rentalDate">Start date</label>' +
                    '<input id="rentalDate" name="date" type="date" min="' + today + '" value="' + escapeHtml(date) + '" required>' +
                '</div>' +
                '<div class="rental-field">' +
                    '<label for="rentalDays">Days needed</label>' +
                    '<input id="rentalDays" name="days" type="number" min="1" max="30" step="1" inputmode="numeric" value="' + escapeHtml(days) + '" required>' +
                '</div>' +
                '<div class="rental-field">' +
                    '<label for="rentalName">Your name</label>' +
                    '<input id="rentalName" name="name" type="text" autocomplete="name" maxlength="80" value="' + escapeHtml(draft && draft.name ? draft.name : '') + '" placeholder="Full name" required>' +
                '</div>' +
                '<div class="rental-field">' +
                    '<label for="rentalPhone">Mobile number</label>' +
                    '<input id="rentalPhone" name="phone" type="tel" autocomplete="tel" inputmode="tel" value="' + escapeHtml(draft && draft.phone ? draft.phone : '') + '" placeholder="10-digit mobile number" required>' +
                '</div>' +
                '<div class="rental-field">' +
                    '<label for="rentalVillage">Village / town</label>' +
                    '<input id="rentalVillage" name="village" type="text" autocomplete="address-level2" maxlength="80" value="' + escapeHtml(draft && draft.village ? draft.village : '') + '" placeholder="Where is the field?" required>' +
                '</div>' +
                '<div class="rental-field">' +
                    '<label for="rentalDistrict">District</label>' +
                    '<input id="rentalDistrict" name="district" type="text" autocomplete="address-level1" maxlength="80" value="' + escapeHtml(draft && draft.district ? draft.district : '') + '" placeholder="District" required>' +
                '</div>' +
                '<div class="rental-field rental-field-wide">' +
                    '<label for="rentalAcres">Land size <span class="rental-optional">(optional, acres)</span></label>' +
                    '<input id="rentalAcres" name="acres" type="number" min="0.5" max="5000" step="0.5" inputmode="decimal" value="' + escapeHtml(draft && draft.acres ? draft.acres : '') + '" placeholder="For example, 2.5">' +
                '</div>' +
                '<div class="rental-field rental-field-wide">' +
                    '<label for="rentalNotes">Notes <span class="rental-optional">(optional)</span></label>' +
                    '<textarea id="rentalNotes" name="notes" rows="2" maxlength="300" placeholder="Crop, field condition, operator or transport needs">' + escapeHtml(draft && draft.notes ? draft.notes : '') + '</textarea>' +
                '</div>' +
            '</div>' +
            '<div class="rental-options">' +
                '<label class="rental-check"><input type="checkbox" id="rentalOperator" name="operator"' + operatorChecked + '> Operator needed</label>' +
                '<label class="rental-check"><input type="checkbox" id="rentalTransport" name="transport"' + transportChecked + '> Transport to my field</label>' +
            '</div>' +
            '<div class="rental-estimate">' +
                '<div class="rental-estimate-line"><span>Equipment estimate <span id="rentalEstimateDays">1 day</span></span><strong id="rentalEstimateAmount">' + money(machine.price) + '</strong></div>' +
                '<p>Machine charge only. Fuel, operator and transport are confirmed before booking.</p>' +
            '</div>' +
            '<button type="submit" class="rental-submit-btn"><i class="fas fa-calendar-check" aria-hidden="true"></i> Create booking request</button>' +
            '<p class="rental-form-note"><i class="fas fa-lock" aria-hidden="true"></i> No online payment. We confirm availability and the final rate on WhatsApp.</p>' +
        '</form>' +
    '</div>';

    content.innerHTML = header + body;
    content.scrollTop = 0;
    updateEstimate();
}

function updateEstimate() {
    const machine = RENTAL_MACHINES[activeRentalId];
    const daysField = document.getElementById('rentalDays');
    const amount = document.getElementById('rentalEstimateAmount');
    const daysLabel = document.getElementById('rentalEstimateDays');
    if (!machine || !daysField || !amount || !daysLabel) return;

    let days = parseInt(daysField.value, 10);
    if (!Number.isFinite(days) || days < 1) days = 1;
    if (days > RENTAL_MAX_DAYS) days = RENTAL_MAX_DAYS;

    amount.textContent = money(machine.price * days);
    daysLabel.textContent = days === 1 ? '1 day' : days + ' days';
}

function handleRentalSubmit(event) {
    const form = event.target;
    if (!form || form.id !== 'rentalRequestForm') return;
    event.preventDefault();

    const machine = RENTAL_MACHINES[activeRentalId];
    if (!machine) return;

    const dateField = document.getElementById('rentalDate');
    const daysField = document.getElementById('rentalDays');
    const nameField = document.getElementById('rentalName');
    const phoneField = document.getElementById('rentalPhone');
    const villageField = document.getElementById('rentalVillage');
    const districtField = document.getElementById('rentalDistrict');
    const acresField = document.getElementById('rentalAcres');
    const notesField = document.getElementById('rentalNotes');
    const operatorField = document.getElementById('rentalOperator');
    const transportField = document.getElementById('rentalTransport');

    if (!dateField || !daysField || !nameField || !phoneField || !villageField || !districtField || !acresField || !notesField) return;

    const date = dateField.value;
    if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date)) {
        rentalError('Please choose a valid start date.', dateField);
        return;
    }
    if (date < todayValue()) {
        rentalError('Please choose a date from today onwards.', dateField);
        return;
    }

    const days = Number(daysField.value);
    if (!Number.isInteger(days) || days < 1 || days > RENTAL_MAX_DAYS) {
        rentalError('Please choose between 1 and 30 days.', daysField);
        return;
    }

    const name = nameField.value.trim();
    if (name.length < 2) {
        rentalError('Please enter your full name.', nameField);
        return;
    }

    const phone = normalizePhone(phoneField.value);
    if (phone.length !== 10) {
        rentalError('Please enter a valid 10-digit mobile number.', phoneField);
        return;
    }
    phoneField.value = phone;

    const village = villageField.value.trim();
    if (village.length < 2) {
        rentalError('Please enter your village or town.', villageField);
        return;
    }

    const district = districtField.value.trim();
    if (district.length < 2) {
        rentalError('Please enter your district.', districtField);
        return;
    }

    const acresText = acresField.value.trim();
    let acres = null;
    if (acresText) {
        acres = Number(acresText);
        if (!Number.isFinite(acres) || acres <= 0 || acres > 5000) {
            rentalError('Please enter a land size between 0.5 and 5,000 acres.', acresField);
            return;
        }
    }

    const notes = notesField.value.trim();
    const operator = !!(operatorField && operatorField.checked);
    const transport = !!(transportField && transportField.checked);

    const draft = {
        date: date,
        days: days,
        name: name,
        phone: phone,
        village: village,
        district: district,
        acres: acresText,
        operator: operator,
        transport: transport,
        notes: notes
    };

    pendingRental = {
        id: makeRequestId(),
        machineId: activeRentalId,
        date: date,
        days: days,
        estimate: machine.price * days,
        name: name,
        phone: phone,
        village: village,
        district: district,
        acres: acres,
        operator: operator,
        transport: transport,
        notes: notes,
        draft: draft
    };

    renderRentalConfirmation(pendingRental);
}

function renderRentalConfirmation(request) {
    const machine = RENTAL_MACHINES[request.machineId];
    const content = document.getElementById('rentalDialogContent');
    if (!machine || !content) return;

    const rows = '<div class="rental-summary-row"><span>Machine</span><strong>' + escapeHtml(machine.name) + '</strong></div>' +
        '<div class="rental-summary-row"><span>Start date</span><strong>' + escapeHtml(formatDate(request.date)) + '</strong></div>' +
        '<div class="rental-summary-row"><span>Duration</span><strong>' + request.days + (request.days === 1 ? ' day' : ' days') + '</strong></div>' +
        '<div class="rental-summary-row rental-summary-total"><span>Estimated equipment charge</span><strong>' + money(request.estimate) + '</strong></div>' +
        '<div class="rental-summary-row"><span>Location</span><strong>' + escapeHtml(request.village) + ', ' + escapeHtml(request.district) + '</strong></div>' +
        (request.acres ? '<div class="rental-summary-row"><span>Land size</span><strong>' + escapeHtml(String(request.acres)) + ' acres</strong></div>' : '') +
        '<div class="rental-summary-row"><span>Operator</span><strong>' + (request.operator ? 'Needed' : 'Not needed') + '</strong></div>' +
        '<div class="rental-summary-row"><span>Transport</span><strong>' + (request.transport ? 'Needed' : 'Not needed') + '</strong></div>' +
        '<div class="rental-summary-row"><span>Contact</span><strong>' + escapeHtml(request.name) + '<br>' + escapeHtml(request.phone) + '</strong></div>' +
        (request.notes ? '<div class="rental-summary-row"><span>Notes</span><strong>' + escapeHtml(request.notes) + '</strong></div>' : '');

    const header = '<div class="rental-dialog-header">' +
        '<img class="rental-dialog-machine" src="' + escapeHtml(machine.image) + '" alt="" width="156" height="132">' +
        '<div class="rental-dialog-heading">' +
            '<span class="rental-dialog-kicker">Request created</span>' +
            '<h2 id="rentalDialogTitle">Request ready</h2>' +
            '<p>' + escapeHtml(machine.name) + ' &middot; ' + money(machine.price) + ' / day</p>' +
        '</div>' +
        '<button type="button" class="rental-dialog-close" data-rental-close aria-label="Close rental request"><i class="fas fa-times" aria-hidden="true"></i></button>' +
    '</div>';

    const body = '<div class="rental-dialog-body rental-confirmation">' +
        '<span class="rental-success-icon"><i class="fas fa-check" aria-hidden="true"></i></span>' +
        '<h3>Send this request on WhatsApp</h3>' +
        '<p>We will check availability and reply with the final rate, operator and transport details. Your booking is not confirmed until our team replies.</p>' +
        '<div class="rental-request-id"><span>Request ID</span><strong>' + escapeHtml(request.id) + '</strong></div>' +
        '<div class="rental-summary-card">' + rows + '</div>' +
        '<a class="rental-whatsapp-btn" href="' + escapeHtml(buildRentalWhatsAppUrl(request)) + '" target="_blank" rel="noopener noreferrer"><i class="fab fa-whatsapp" aria-hidden="true"></i> Send request on WhatsApp</a>' +
        '<button type="button" class="rental-secondary-btn" data-rental-edit>Edit request</button>' +
        '<button type="button" class="rental-text-btn" data-rental-close>Close</button>' +
        '<p class="rental-form-note"><i class="fas fa-lock" aria-hidden="true"></i> No payment has been collected.</p>' +
    '</div>';

    content.innerHTML = header + body;
    content.scrollTop = 0;
    const closeButton = content.querySelector('[data-rental-close]');
    if (closeButton) closeButton.focus({ preventScroll: true });
}

function buildRentalWhatsAppUrl(request) {
    const machine = RENTAL_MACHINES[request.machineId];
    if (!machine) return 'https://wa.me/' + RENTAL_WHATSAPP;

    const lines = [
        'Hello DAMGO, I would like to request a machine rental.',
        '',
        'Request ID: ' + request.id,
        'Machine: ' + machine.name + ' (' + money(machine.price) + '/day)',
        'Start date: ' + formatDate(request.date),
        'Duration: ' + request.days + (request.days === 1 ? ' day' : ' days'),
        'Estimated equipment charge: ' + money(request.estimate),
        'Operator needed: ' + (request.operator ? 'Yes' : 'No'),
        'Transport needed: ' + (request.transport ? 'Yes' : 'No'),
        'Location: ' + request.village + ', ' + request.district
    ];

    if (request.acres) lines.push('Land size: ' + request.acres + ' acres');
    if (request.notes) lines.push('Notes: ' + request.notes);

    lines.push('Name: ' + request.name);
    lines.push('Phone: ' + request.phone);
    lines.push('');
    lines.push('Please confirm availability and the final charges. This is a request, not a confirmed booking.');

    return 'https://wa.me/' + RENTAL_WHATSAPP + '?text=' + encodeURIComponent(lines.join(String.fromCharCode(10)));
}

function rentalError(message, field) {
    if (rentalNotify) rentalNotify(message, 'error');
    if (!field) return;
    field.classList.add('rental-field-invalid');
    field.setAttribute('aria-invalid', 'true');
    field.focus();
}

function clearFieldError(target) {
    if (!target || !target.classList || !target.matches('input, textarea, select')) return;
    target.classList.remove('rental-field-invalid');
    target.removeAttribute('aria-invalid');
}

function makeRequestId() {
    const stamp = dateValue(new Date()).slice(2).replace(/-/g, '');
    return 'RENT-' + stamp + '-' + String(Date.now()).slice(-4);
}

function formatDate(value) {
    if (!value) return '';
    const date = new Date(value + 'T00:00:00');
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function todayValue() {
    return dateValue(new Date());
}

function dateValue(date) {
    return String(date.getFullYear()) + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
}

function readSavedAccount() {
    try {
        const raw = localStorage.getItem('damgoAccount');
        if (!raw) return null;
        const account = JSON.parse(raw);
        return account && typeof account === 'object' ? account : null;
    } catch (error) {
        return null;
    }
}

function normalizePhone(value) {
    let digits = String(value || '').replace(/[^0-9]/g, '');
    if (digits.length === 12 && digits.indexOf('91') === 0) digits = digits.slice(2);
    if (digits.length === 11 && digits.charAt(0) === '0') digits = digits.slice(1);
    return digits;
}

function money(value) {
    const amount = Number(value);
    return '₹' + (Number.isFinite(amount) ? amount.toLocaleString('en-IN') : '0');
}

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
        if (character === '&') return '&amp;';
        if (character === '<') return '&lt;';
        if (character === '>') return '&gt;';
        if (character === '"') return '&quot;';
        return '&#39;';
    });
}
