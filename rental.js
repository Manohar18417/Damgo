const RENTAL_WHATSAPP = '911234567890';
const RENTAL_MAX_DAYS = 30;

const RENTAL_MACHINES = {
    'combine-harvester': {
        name: 'Combine Harvester',
        short: 'harvester',
        category: 'Harvesting',
        price: 2000,
        image: '/machinery/combine-harvester.jpg'
    },
    'threshing-machine': {
        name: 'Threshing Machine',
        short: 'thresher',
        category: 'Post-harvest',
        price: 800,
        image: '/machinery/threshing-machine.jpg'
    },
    'precision-seed-drill': {
        name: 'Precision Seed Drill',
        short: 'seed drill',
        category: 'Sowing',
        price: 600,
        image: '/machinery/seed-drill.jpg'
    }
};

// The booking form accepts every state and union territory, even where a
// state desk is not live yet. The network below is the launch coverage.
const RENTAL_INDIAN_STATES = [
    'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
    'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
    'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
    'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
    'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
    'Andaman and Nicobar Islands', 'Chandigarh',
    'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir',
    'Ladakh', 'Lakshadweep', 'Puducherry'
];

// State desks group independent local owners. The desk is a coordination point,
// not a company storefront, so no personal seller details are published here.
const RENTAL_STATE_DESKS = [
    {
        id: 'telangana',
        state: 'Telangana',
        districts: 'Hyderabad, Medchal-Malkajgiri, Rangareddy, Nalgonda',
        machines: ['combine-harvester', 'threshing-machine', 'precision-seed-drill']
    },
    {
        id: 'andhra-pradesh',
        state: 'Andhra Pradesh',
        districts: 'Guntur, Krishna, Kurnool, East Godavari',
        machines: ['combine-harvester', 'threshing-machine']
    },
    {
        id: 'karnataka',
        state: 'Karnataka',
        districts: 'Bengaluru Rural, Mysuru, Raichur, Belagavi',
        machines: ['combine-harvester', 'precision-seed-drill']
    },
    {
        id: 'maharashtra',
        state: 'Maharashtra',
        districts: 'Pune, Nashik, Nagpur, Kolhapur',
        machines: ['threshing-machine', 'precision-seed-drill']
    },
    {
        id: 'tamil-nadu',
        state: 'Tamil Nadu',
        districts: 'Coimbatore, Erode, Salem, Thanjavur',
        machines: ['combine-harvester', 'threshing-machine']
    },
    {
        id: 'madhya-pradesh',
        state: 'Madhya Pradesh',
        districts: 'Bhopal, Indore, Ujjain, Hoshangabad',
        machines: ['combine-harvester', 'precision-seed-drill']
    },
    {
        id: 'gujarat',
        state: 'Gujarat',
        districts: 'Ahmedabad, Rajkot, Vadodara, Junagadh',
        machines: ['threshing-machine', 'precision-seed-drill']
    },
    {
        id: 'punjab',
        state: 'Punjab',
        districts: 'Ludhiana, Patiala, Bathinda, Sangrur',
        machines: ['combine-harvester', 'precision-seed-drill']
    },
    {
        id: 'uttar-pradesh',
        state: 'Uttar Pradesh',
        districts: 'Lucknow, Kanpur, Meerut, Varanasi',
        machines: ['combine-harvester', 'precision-seed-drill']
    },
    {
        id: 'rajasthan',
        state: 'Rajasthan',
        districts: 'Jaipur, Kota, Udaipur, Alwar',
        machines: ['precision-seed-drill', 'threshing-machine']
    }
];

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
    setupRentalNetwork(section);

    section.addEventListener('click', function (event) {
        if (!(event.target instanceof Element)) return;

        const trigger = event.target.closest('[data-rental-book]');
        if (trigger) {
            event.preventDefault();
            openRentalDialog(trigger.getAttribute('data-rental-book'), trigger);
            return;
        }

        const partnerTrigger = event.target.closest('[data-partner-desk]');
        if (partnerTrigger) {
            event.preventDefault();
            const desk = RENTAL_STATE_DESKS.find(function (item) {
                return item.id === partnerTrigger.getAttribute('data-partner-desk');
            });
            if (desk) openRentalDialog(desk.machines[0], partnerTrigger, desk.state);
            return;
        }

        if (event.target.closest('[data-rental-match]')) {
            event.preventDefault();
            openRentalMatch();
        }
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

function setupRentalNetwork(section) {
    const stateFilter = document.getElementById('rentalStateFilter');
    const categoryFilter = document.getElementById('rentalCategoryFilter');
    const grid = document.getElementById('rentalPartnerGrid');
    if (!stateFilter || !categoryFilter || !grid) return;

    stateFilter.insertAdjacentHTML('beforeend', RENTAL_STATE_DESKS.map(function (desk) {
        return '<option value="' + escapeHtml(desk.id) + '">' + escapeHtml(desk.state) + '</option>';
    }).join(''));

    stateFilter.addEventListener('change', renderRentalNetwork);
    categoryFilter.addEventListener('change', renderRentalNetwork);
    renderRentalNetwork();
}

function renderRentalNetwork() {
    const grid = document.getElementById('rentalPartnerGrid');
    const stateFilter = document.getElementById('rentalStateFilter');
    const categoryFilter = document.getElementById('rentalCategoryFilter');
    const countLabel = document.getElementById('rentalPartnerCount');
    if (!grid || !stateFilter || !categoryFilter) return;

    const stateId = stateFilter.value;
    const category = categoryFilter.value;
    const desks = RENTAL_STATE_DESKS.filter(function (desk) {
        if (stateId && desk.id !== stateId) return false;
        if (!category) return true;
        return desk.machines.some(function (machineId) {
            return RENTAL_MACHINES[machineId].category === category;
        });
    });

    if (countLabel) {
        countLabel.textContent = desks.length === 0
            ? 'No state desks found'
            : desks.length + (desks.length === 1 ? ' state desk' : ' state desks') +
                (stateId || category ? ' found' : ' across India');
    }

    if (!desks.length) {
        grid.innerHTML = '<div class="rental-partner-empty">' +
            '<i class="fas fa-magnifying-glass" aria-hidden="true"></i>' +
            '<h3>No desk matches this combination yet</h3>' +
            '<p>Our network may still have an owner nearby. Send us your district and machine, and we will check manually.</p>' +
            '<button type="button" class="rental-network-btn" data-rental-match>Request a partner match</button>' +
        '</div>';
        return;
    }

    grid.innerHTML = desks.map(rentalPartnerCard).join('');
}

function rentalPartnerCard(desk) {
    const machines = desk.machines.map(function (machineId) {
        return RENTAL_MACHINES[machineId];
    });
    const featured = machines[0];
    const startingPrice = featured.price;
    const machineNames = machines.map(function (machine) {
        return machine.name;
    }).join(' &middot; ');

    return '<article class="rental-partner-card">' +
        '<div class="rental-partner-top">' +
            '<span class="rental-partner-state"><i class="fas fa-location-dot" aria-hidden="true"></i> ' + escapeHtml(desk.state) + '</span>' +
            '<span class="rental-partner-status"><span class="rental-partner-dot" aria-hidden="true"></span> Accepting requests</span>' +
        '</div>' +
        '<h3>' + escapeHtml(desk.state) + ' rental desk</h3>' +
        '<p class="rental-partner-owner">Local machinery owners coordinated by DAMGO</p>' +
        '<ul class="rental-partner-facts">' +
            '<li><i class="fas fa-map" aria-hidden="true"></i><span><strong>Covers</strong> ' + escapeHtml(desk.districts) + '</span></li>' +
            '<li><i class="fas fa-tractor" aria-hidden="true"></i><span><strong>Machines</strong> ' + machineNames + '</span></li>' +
            '<li><i class="fas fa-route" aria-hidden="true"></i><span><strong>Next step</strong> We match your request to a local owner</span></li>' +
        '</ul>' +
        '<div class="rental-partner-footer">' +
            '<p class="rental-partner-from">From <strong>' + money(startingPrice) + '</strong><small> / day</small></p>' +
            '<button type="button" class="rental-partner-book" data-partner-desk="' + escapeHtml(desk.id) + '">' +
                'Request ' + escapeHtml(featured.short) + ' <i class="fas fa-arrow-right" aria-hidden="true"></i>' +
            '</button>' +
        '</div>' +
    '</article>';
}

function openRentalMatch() {
    const stateFilter = document.getElementById('rentalStateFilter');
    const categoryFilter = document.getElementById('rentalCategoryFilter');
    const desk = stateFilter && stateFilter.value ? RENTAL_STATE_DESKS.find(function (item) {
        return item.id === stateFilter.value;
    }) : null;
    const category = categoryFilter && categoryFilter.value ? categoryFilter.value : 'Any machine';

    const lines = [
        'Hello DAMGO, I need help finding a machinery rental partner.',
        '',
        'State: ' + (desk ? desk.state : 'Not selected'),
        'Machine needed: ' + category,
        'District: ',
        'Land size: ',
        'Preferred start date: ',
        '',
        'Please check nearby owners, transport and the final rate for my field.'
    ];

    const link = document.createElement('a');
    link.href = 'https://wa.me/' + RENTAL_WHATSAPP + '?text=' + encodeURIComponent(lines.join(String.fromCharCode(10)));
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
}

function openRentalDialog(machineId, trigger, statePrefill) {
    const machine = RENTAL_MACHINES[machineId];
    const dialog = document.getElementById('rentalDialog');
    if (!machine || !dialog) return;

    activeRentalId = machineId;
    pendingRental = null;
    lastRentalTrigger = trigger || null;
    renderRentalForm(machine, initialDraft(statePrefill));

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

function initialDraft(statePrefill) {
    const account = readSavedAccount();
    const savedState = account && account.state ? String(account.state) : '';
    const preferredState = statePrefill || savedState;
    const state = RENTAL_INDIAN_STATES.indexOf(preferredState) !== -1 ? preferredState : '';

    return {
        date: todayValue(),
        days: 1,
        name: account && account.name ? String(account.name) : '',
        phone: account && account.phone ? normalizePhone(account.phone) : '',
        state: state,
        village: '',
        district: account && account.district ? String(account.district) : '',
        acres: account && account.acres ? String(account.acres) : '',
        operator: true,
        transport: false,
        notes: ''
    };
}

function rentalStateOptions(selected) {
    return RENTAL_INDIAN_STATES.map(function (state) {
        return '<option value="' + escapeHtml(state) + '"' + (state === selected ? ' selected' : '') + '>' +
            escapeHtml(state) + '</option>';
    }).join('');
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
                    '<label for="rentalState">State</label>' +
                    '<select id="rentalState" name="state" autocomplete="address-level1" required>' +
                        '<option value="">Select your state</option>' +
                        rentalStateOptions(draft && draft.state ? draft.state : '') +
                    '</select>' +
                '</div>' +
                '<div class="rental-field">' +
                    '<label for="rentalDistrict">District</label>' +
                    '<input id="rentalDistrict" name="district" type="text" autocomplete="address-level2" maxlength="80" value="' + escapeHtml(draft && draft.district ? draft.district : '') + '" placeholder="District" required>' +
                '</div>' +
                '<div class="rental-field rental-field-wide">' +
                    '<label for="rentalVillage">Village / town</label>' +
                    '<input id="rentalVillage" name="village" type="text" autocomplete="address-level3" maxlength="80" value="' + escapeHtml(draft && draft.village ? draft.village : '') + '" placeholder="Where is the field?" required>' +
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
    const stateField = document.getElementById('rentalState');
    const villageField = document.getElementById('rentalVillage');
    const districtField = document.getElementById('rentalDistrict');
    const acresField = document.getElementById('rentalAcres');
    const notesField = document.getElementById('rentalNotes');
    const operatorField = document.getElementById('rentalOperator');
    const transportField = document.getElementById('rentalTransport');

    if (!dateField || !daysField || !nameField || !phoneField || !stateField || !villageField || !districtField || !acresField || !notesField) return;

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

    const state = stateField.value;
    if (RENTAL_INDIAN_STATES.indexOf(state) === -1) {
        rentalError('Please select your state.', stateField);
        return;
    }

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
        state: state,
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
        state: state,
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
        '<div class="rental-summary-row"><span>Location</span><strong>' + escapeHtml(request.village) + ', ' + escapeHtml(request.district) + ', ' + escapeHtml(request.state) + '</strong></div>' +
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
        'Location: ' + request.village + ', ' + request.district + ', ' + request.state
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
