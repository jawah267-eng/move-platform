#!/usr/bin/env node
/**
 * Generate ../seed.sql from AERA's actual mock modules.
 *
 * Usage:
 *   node supabase/scripts/generate-seed.mjs
 *
 * Optional environment variables:
 *   AERA_REPO=/path/to/move-platform
 *   VITE_ENTRY=/path/to/vite/dist/node/index.js
 *
 * The script loads the TypeScript mocks through Vite SSR so generated rows
 * cannot drift from the repository data. It never reads mock passwords and
 * never seeds Supabase Auth users.
 */
import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const supabaseDir = path.resolve(scriptDir, '..');
const repoRoot = process.env.AERA_REPO
  ? path.resolve(process.env.AERA_REPO)
  : path.resolve(supabaseDir, '..', 'move-platform');
const outputPath = path.join(supabaseDir, 'seed.sql');

const viteCandidates = [
  process.env.VITE_ENTRY,
  path.join(repoRoot, 'node_modules', 'vite', 'dist', 'node', 'index.js'),
  path.resolve(supabaseDir, '..', '..', 'souqtech', 'node_modules', 'vite', 'dist', 'node', 'index.js'),
].filter(Boolean);
const viteEntry = viteCandidates.find((candidate) => existsSync(candidate));
if (!viteEntry) {
  throw new Error(
    'Vite was not found. Run npm install in the AERA repo, or set VITE_ENTRY.',
  );
}

const { createServer } = await import(pathToFileURL(viteEntry).href);
const vite = await createServer({
  root: repoRoot,
  configFile: false,
  logLevel: 'silent',
  appType: 'custom',
  server: { middlewareMode: true },
  resolve: { alias: { '@': path.join(repoRoot, 'src') } },
});

const load = (modulePath) => vite.ssrLoadModule(modulePath);
const sqlString = (value) => `'${String(value).replaceAll("'", "''")}'`;
const sqlValue = (value, column) => {
  if (value === null || value === undefined) return 'null';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error(`Non-finite number: ${value}`);
    return String(value);
  }
  if (column === 'images' && Array.isArray(value)) {
    if (value.length === 0) return `'{}'::text[]`;
    return `array[${value.map(sqlString).join(', ')}]::text[]`;
  }
  if (typeof value === 'object') return `${sqlString(JSON.stringify(value))}::jsonb`;
  return sqlString(value);
};

const sections = [];
const counts = {};

function addInsert(table, columns, rows, comment) {
  const ids = rows.map((row) => row.id).filter(Boolean);
  if (new Set(ids).size !== ids.length) {
    throw new Error(`Duplicate ids generated for ${table}`);
  }
  counts[table] = rows.length;
  if (rows.length === 0) {
    sections.push(`-- ${comment}: 0 rows`);
    return;
  }
  const values = rows
    .map((row) => `  (${columns.map((column) => sqlValue(row[column], column)).join(', ')})`)
    .join(',\n');
  sections.push(
    `-- ${comment}: ${rows.length} row(s)\n` +
      `insert into public.${table} (${columns.join(', ')}) values\n${values}\n` +
      `on conflict (id) do nothing;`,
  );
}

try {
  const platform = await load('/src/features/platform/seed.ts');
  const officeModule = await load('/src/features/office/data/mockOffice.ts');
  const branchesModule = await load('/src/features/office/data/mockBranches.ts');
  const vehiclesModule = await load('/src/features/office/data/mockVehicles.ts');
  const officeBookingsModule = await load('/src/features/office/data/mockBookings.ts');
  const disputeBookingsModule = await load('/src/features/disputes/data/mockBookings.ts');
  const disputesModule = await load('/src/features/disputes/data/mockDisputes.ts');
  const verificationModule = await load(
    '/src/features/verification/data/seedVerificationRequests.ts',
  );

  const platformState = platform.createSeedState();
  const verificationRequests = verificationModule.createSeedVerificationRequests({
    users: platformState.users,
    offices: platformState.offices,
    cars: platformState.cars,
  });

  // Offices: platform offices + the office-module office (same id) + offices
  // embedded only in dispute bookings.
  const officeById = new Map();
  for (const office of platform.seedOffices) {
    officeById.set(office.id, {
      id: office.id,
      name: office.name,
      city: office.city,
      address: office.address,
      contact_name: null,
      email: office.email,
      phone: office.phone,
      rating: office.rating,
      status: office.active ? 'active' : 'disabled',
    });
  }
  const mergeOffice = (office) => {
    const existing = officeById.get(office.id);
    if (existing) {
      existing.contact_name ??= office.contactName ?? null;
      existing.email ??= office.email ?? null;
      existing.phone ??= office.phone ?? null;
      return;
    }
    officeById.set(office.id, {
      id: office.id,
      name: office.name,
      city: office.city,
      address: office.address ?? null,
      contact_name: office.contactName ?? null,
      email: office.email ?? null,
      phone: office.phone ?? null,
      rating: office.rating ?? null,
      status: 'active',
    });
  };
  mergeOffice(officeModule.mockOffice);
  for (const booking of disputeBookingsModule.mockBookings) mergeOffice(booking.office);

  const branchById = new Map(branchesModule.mockBranches.map((branch) => [branch.id, branch]));

  // Vehicles: platform cars + office vehicles + dispute-only embedded vehicles.
  const vehicleById = new Map();
  for (const car of platform.seedCars) {
    vehicleById.set(car.id, {
      id: car.id,
      office_id: car.officeId,
      branch_id: null,
      make: car.make,
      model: car.model,
      year: car.year,
      plate: car.plate,
      category: car.category,
      transmission: car.transmission,
      seats: car.seats,
      fuel: car.fuel,
      colour: null,
      price_per_day: car.pricePerDay,
      deposit_amount: car.deposit,
      currency: 'USD',
      status: car.status,
      hidden: false,
      location: car.location,
      description: car.description,
      features: car.features,
      image_url: car.images[0] ?? null,
      images: car.images,
      range_km: null,
      insurance_included: car.insuranceIncluded,
      insurance_plan_label: car.insurancePlan,
      insurance_details: null,
    });
  }
  for (const vehicle of vehiclesModule.mockVehicles) {
    const branch = branchById.get(vehicle.branchId);
    if (!branch) throw new Error(`Unknown branch ${vehicle.branchId}`);
    vehicleById.set(vehicle.id, {
      id: vehicle.id,
      office_id: branch.officeId,
      branch_id: vehicle.branchId,
      make: vehicle.make,
      model: vehicle.model,
      year: vehicle.year,
      plate: vehicle.plate,
      category: null,
      transmission: vehicle.transmission,
      seats: vehicle.seats,
      fuel: vehicle.energy,
      colour: vehicle.colour,
      price_per_day: vehicle.dailyRate,
      deposit_amount: null,
      currency: 'USD',
      status: vehicle.status,
      hidden: vehicle.hidden,
      location: branch.city,
      description: vehicle.description,
      features: vehicle.features,
      image_url: vehicle.image,
      images: [vehicle.image],
      range_km: vehicle.rangeKm ?? null,
      insurance_included: false,
      insurance_plan_label: null,
      insurance_details: null,
      created_at: vehicle.createdAt,
    });
  }
  for (const booking of disputeBookingsModule.mockBookings) {
    if (vehicleById.has(booking.vehicle.id)) continue;
    const vehicle = booking.vehicle;
    vehicleById.set(vehicle.id, {
      id: vehicle.id,
      office_id: booking.office.id,
      branch_id: null,
      make: vehicle.make,
      model: vehicle.model,
      year: vehicle.year,
      plate: vehicle.plate,
      category: null,
      transmission: null,
      seats: null,
      fuel: vehicle.energy,
      colour: vehicle.colour,
      price_per_day: null,
      deposit_amount: null,
      currency: 'USD',
      status: 'available',
      hidden: false,
      location: booking.office.city,
      description: null,
      features: [],
      image_url: vehicle.image,
      images: [vehicle.image],
      range_km: null,
      insurance_included: false,
      insurance_plan_label: null,
      insurance_details: null,
    });
  }

  const userById = new Map(platform.seedUsers.map((user) => [user.id, user]));
  const contractByBookingId = new Map(
    platform.seedContracts.map((contract) => [contract.bookingId, contract]),
  );
  const paymentByBookingId = new Map(
    platform.seedPayments.map((payment) => [payment.bookingId, payment]),
  );
  const carById = new Map(platform.seedCars.map((car) => [car.id, car]));
  const identityToRenterVerification = (status) =>
    status === 'VERIFIED' ? 'verified' : status === 'PENDING' ? 'pending' : 'not_verified';

  const bookingRows = [];
  for (const booking of platform.seedBookings) {
    const user = userById.get(booking.userId);
    const contract = contractByBookingId.get(booking.id);
    const car = carById.get(booking.carId);
    bookingRows.push({
      id: booking.id,
      source_module: 'platform',
      renter_profile_id: null,
      legacy_renter_id: booking.userId,
      renter_snapshot: user
        ? {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            identityStatus: user.identity.status,
          }
        : { id: booking.userId },
      vehicle_id: booking.carId,
      office_id: booking.officeId,
      office_snapshot: officeById.get(booking.officeId) ?? null,
      branch_id: null,
      status: booking.status.toLowerCase(),
      requested_at: booking.createdAt,
      pickup_at: booking.startAt,
      return_at: booking.endAt,
      rental_days: booking.price.days,
      daily_rate: booking.price.dailyRate,
      rent_amount: booking.price.subtotal,
      insurance_fee: booking.price.insuranceFee,
      deposit_amount: booking.price.deposit,
      deposit_held: ['CONFIRMED', 'ACTIVE'].includes(booking.status),
      total_due: booking.price.total,
      currency: booking.price.currency,
      mileage_allowance_per_day: null,
      payment_method: paymentByBookingId.get(booking.id)?.method ?? null,
      renter_verification: user
        ? identityToRenterVerification(user.identity.status)
        : null,
      contract_number: contract?.number ?? null,
      contract_signed_at:
        contract && ['ACTIVE', 'COMPLETED'].includes(contract.status)
          ? contract.updatedAt
          : null,
      insurance_snapshot: car
        ? { included: car.insuranceIncluded, planLabel: car.insurancePlan }
        : null,
      contract_clauses: [],
      pickup_location: booking.pickupLocation,
      notes: booking.notes ? { en: booking.notes, ar: booking.notes } : null,
      rejection_reason: null,
      created_at: booking.createdAt,
      updated_at: booking.updatedAt,
    });
  }

  for (const booking of officeBookingsModule.mockBookings) {
    const branch = branchById.get(booking.branchId);
    const rentalDays = Math.round(booking.totalAmount / booking.dailyRate);
    const insuranceFee = booking.insurance.dailyPrice * rentalDays;
    bookingRows.push({
      id: booking.id,
      source_module: 'office',
      renter_profile_id: null,
      legacy_renter_id: booking.renter.id,
      renter_snapshot: booking.renter,
      vehicle_id: booking.vehicleId,
      office_id: branch.officeId,
      office_snapshot: officeById.get(branch.officeId) ?? null,
      branch_id: booking.branchId,
      status: booking.status,
      requested_at: booking.requestedAt,
      pickup_at: booking.pickupAt,
      return_at: booking.returnAt,
      rental_days: rentalDays,
      daily_rate: booking.dailyRate,
      rent_amount: booking.totalAmount,
      insurance_fee: insuranceFee,
      deposit_amount: booking.deposit,
      deposit_held: booking.depositHeld,
      total_due: booking.totalAmount + insuranceFee + booking.deposit,
      currency: 'USD',
      mileage_allowance_per_day: booking.mileageAllowancePerDay,
      payment_method: booking.paymentMethod,
      renter_verification: booking.renterVerification,
      contract_number: booking.contractNumber,
      contract_signed_at: booking.contractSignedAt ?? null,
      insurance_snapshot: booking.insurance,
      contract_clauses: booking.contractClauses,
      pickup_location: branch.address,
      notes: booking.notes ?? null,
      rejection_reason: booking.rejectionReason ?? null,
      created_at: booking.requestedAt,
      updated_at: booking.updatedAt,
    });
  }

  for (const booking of disputeBookingsModule.mockBookings) {
    const rentalDays = Math.round(booking.totalAmount / booking.dailyRate);
    bookingRows.push({
      id: booking.id,
      source_module: 'disputes',
      renter_profile_id: null,
      legacy_renter_id: booking.renter.id,
      renter_snapshot: booking.renter,
      vehicle_id: booking.vehicle.id,
      // Canonical ownership comes from the office module. Five dispute
      // bookings name a different office for an existing vehicle; the embedded
      // office is preserved in office_snapshot and flagged in the README.
      office_id: vehicleById.get(booking.vehicle.id).office_id,
      office_snapshot: booking.office,
      branch_id: null,
      // Dispute bookings have no status field; every case has handover and
      // return evidence, so the rental itself is complete.
      status: 'completed',
      requested_at: booking.contractSignedAt,
      pickup_at: booking.pickupAt,
      return_at: booking.returnAt,
      rental_days: rentalDays,
      daily_rate: booking.dailyRate,
      rent_amount: booking.totalAmount,
      insurance_fee: 0,
      deposit_amount: booking.deposit,
      deposit_held: booking.depositHeld,
      total_due: booking.totalAmount + booking.deposit,
      currency: 'USD',
      mileage_allowance_per_day: booking.mileageAllowancePerDay,
      payment_method: null,
      renter_verification: null,
      contract_number: booking.contractNumber,
      contract_signed_at: booking.contractSignedAt,
      insurance_snapshot: booking.insurance,
      contract_clauses: [],
      pickup_location: booking.office.city,
      notes: null,
      rejection_reason: null,
      created_at: booking.contractSignedAt,
      updated_at: booking.returnAt,
    });
  }

  for (const booking of bookingRows) {
    const vehicle = vehicleById.get(booking.vehicle_id);
    if (!vehicle) throw new Error(`Booking ${booking.id} references missing vehicle`);
    if (vehicle.office_id !== booking.office_id) {
      throw new Error(
        `Booking ${booking.id} office ${booking.office_id} does not own ${booking.vehicle_id}`,
      );
    }
  }

  addInsert(
    'offices',
    ['id', 'name', 'city', 'address', 'contact_name', 'email', 'phone', 'rating', 'status'],
    [...officeById.values()],
    'Offices (platform + office module + dispute-embedded offices)',
  );
  addInsert(
    'office_branches',
    [
      'id', 'office_id', 'name', 'city', 'address', 'phone', 'email',
      'manager_name', 'opening_hours', 'active',
    ],
    branchesModule.mockBranches.map((branch) => ({
      id: branch.id,
      office_id: branch.officeId,
      name: branch.name,
      city: branch.city,
      address: branch.address,
      phone: branch.phone,
      email: branch.email,
      manager_name: branch.managerName,
      opening_hours: branch.openingHours,
      active: branch.active,
    })),
    'Office branches',
  );

  const identityRecordRows = platform.seedUsers.map((user) => ({
    id: `identity_${user.id}`,
    profile_id: null,
    legacy_user_id: user.id,
    status: user.identity.status,
    submitted_at: user.identity.submittedAt,
    reviewed_at: user.identity.reviewedAt,
    reviewer: user.identity.reviewer,
    rejection_reason: user.identity.rejectionReason,
    expires_at: user.identity.expiresAt,
    created_at: user.createdAt,
  }));
  addInsert(
    'identity_records',
    [
      'id', 'profile_id', 'legacy_user_id', 'status', 'submitted_at',
      'reviewed_at', 'reviewer', 'rejection_reason', 'expires_at', 'created_at',
    ],
    identityRecordRows,
    'Identity records (legacy mock user ids; no Auth users are seeded)',
  );
  addInsert(
    'identity_documents',
    ['id', 'identity_record_id', 'kind', 'file_name', 'storage_path', 'uploaded_at'],
    platform.seedUsers.flatMap((user) =>
      user.identity.documents.map((document, index) => ({
        id: `identity_doc_${user.id}_${document.kind}_${index + 1}`,
        identity_record_id: `identity_${user.id}`,
        kind: document.kind,
        file_name: document.fileName,
        storage_path: null,
        uploaded_at: document.uploadedAt,
      })),
    ),
    'Identity documents (file names only, as in the mocks)',
  );

  const vehicleColumns = [
    'id', 'office_id', 'branch_id', 'make', 'model', 'year', 'plate',
    'category', 'transmission', 'seats', 'fuel', 'colour', 'price_per_day',
    'deposit_amount', 'currency', 'status', 'hidden', 'location', 'description',
    'features', 'image_url', 'images', 'range_km', 'insurance_included',
    'insurance_plan_label', 'insurance_details',
  ];
  addInsert(
    'vehicles',
    vehicleColumns,
    [...vehicleById.values()],
    'Vehicles (platform cars + office vehicles + dispute-only vehicles)',
  );

  addInsert(
    'bookings',
    [
      'id', 'source_module', 'renter_profile_id', 'legacy_renter_id',
      'renter_snapshot', 'vehicle_id', 'office_id', 'office_snapshot',
      'branch_id', 'status',
      'requested_at', 'pickup_at', 'return_at', 'rental_days', 'daily_rate',
      'rent_amount', 'insurance_fee', 'deposit_amount', 'deposit_held',
      'total_due', 'currency', 'mileage_allowance_per_day', 'payment_method',
      'renter_verification', 'contract_number', 'contract_signed_at',
      'insurance_snapshot', 'contract_clauses', 'pickup_location', 'notes',
      'rejection_reason', 'created_at', 'updated_at',
    ],
    bookingRows,
    'Bookings (platform + office + dispute bookings)',
  );

  addInsert(
    'contracts',
    [
      'id', 'number', 'booking_id', 'renter_profile_id', 'legacy_renter_id',
      'office_id', 'vehicle_id', 'status', 'snapshot', 'created_at', 'updated_at',
    ],
    platform.seedContracts.map((contract) => ({
      id: contract.id,
      number: contract.number,
      booking_id: contract.bookingId,
      renter_profile_id: null,
      legacy_renter_id: contract.userId,
      office_id: contract.officeId,
      vehicle_id: contract.carId,
      status: contract.status,
      snapshot: contract.snapshot,
      created_at: contract.createdAt,
      updated_at: contract.updatedAt,
    })),
    'Contracts',
  );
  addInsert(
    'contract_versions',
    ['id', 'contract_id', 'version', 'reason', 'snapshot', 'created_at'],
    platform.seedContracts.flatMap((contract) =>
      contract.versions.map((version) => ({
        id: `${contract.id}_v${version.version}`,
        contract_id: contract.id,
        version: version.version,
        reason: version.reason,
        snapshot: version.snapshot,
        created_at: version.createdAt,
      })),
    ),
    'Contract versions',
  );
  addInsert(
    'contract_approvals',
    [
      'id', 'contract_id', 'party', 'profile_id', 'legacy_user_id',
      'signer_name', 'approved_at', 'note', 'simulated',
    ],
    platform.seedContracts.flatMap((contract) =>
      contract.approvals.map((approval, index) => ({
        id: `${contract.id}_approval_${approval.party}_${index + 1}`,
        contract_id: contract.id,
        party: approval.party,
        profile_id: null,
        legacy_user_id: approval.userId,
        signer_name: approval.name,
        approved_at: approval.at,
        note: approval.note,
        simulated: approval.simulated,
      })),
    ),
    'Contract approvals (simulated in the demo)',
  );
  addInsert(
    'payments',
    [
      'id', 'booking_id', 'profile_id', 'legacy_user_id', 'amount', 'currency',
      'method', 'status', 'created_at',
    ],
    platform.seedPayments.map((payment) => ({
      id: payment.id,
      booking_id: payment.bookingId,
      profile_id: null,
      legacy_user_id: payment.userId,
      amount: payment.amount,
      currency: payment.currency,
      method: payment.method,
      status: payment.status,
      created_at: payment.createdAt,
    })),
    'Payments',
  );

  const insuranceRows = [];
  for (const booking of officeBookingsModule.mockBookings) {
    const branch = branchById.get(booking.branchId);
    insuranceRows.push({
      id: `pol_${booking.id}`,
      booking_id: booking.id,
      vehicle_id: booking.vehicleId,
      office_id: branch.officeId,
      provider: null,
      provider_name: booking.insurance.provider,
      policy_number: booking.insurance.policyNumber,
      plan: booking.insurance.plan,
      plan_label: null,
      coverage: booking.insurance.coverage,
      coverage_label: null,
      excess_amount: booking.insurance.excess,
      deductible_amount: null,
      daily_price: booking.insurance.dailyPrice,
      price: null,
      currency: 'USD',
      valid_from: booking.insurance.validFrom,
      valid_to: booking.insurance.validTo,
      coverage_items: booking.insurance.coverageItems,
      exclusions: booking.insurance.exclusions,
      exclusions_label: null,
      status: 'active',
    });
  }
  for (const booking of disputeBookingsModule.mockBookings) {
    insuranceRows.push({
      id: `pol_${booking.id}`,
      booking_id: booking.id,
      vehicle_id: booking.vehicle.id,
      office_id: vehicleById.get(booking.vehicle.id).office_id,
      provider: null,
      provider_name: booking.insurance.provider,
      policy_number: booking.insurance.policyNumber,
      plan: null,
      plan_label: null,
      coverage: booking.insurance.coverage,
      coverage_label: null,
      excess_amount: booking.insurance.excess,
      deductible_amount: null,
      daily_price: null,
      price: null,
      currency: 'USD',
      valid_from: null,
      valid_to: null,
      coverage_items: [],
      exclusions: [],
      exclusions_label: null,
      status: 'active',
    });
  }
  addInsert(
    'insurance_policies',
    [
      'id', 'booking_id', 'vehicle_id', 'office_id', 'provider', 'provider_name',
      'policy_number', 'plan', 'plan_label', 'coverage', 'coverage_label',
      'excess_amount', 'deductible_amount', 'daily_price', 'price', 'currency',
      'valid_from', 'valid_to', 'coverage_items', 'exclusions',
      'exclusions_label', 'status',
    ],
    insuranceRows,
    'Insurance policies from booking snapshots',
  );

  addInsert(
    'notifications',
    [
      'id', 'profile_id', 'legacy_user_id', 'role', 'title', 'body', 'href',
      'read', 'created_at',
    ],
    platform.seedNotifications.map((notification) => ({
      id: notification.id,
      profile_id: null,
      legacy_user_id: notification.userId,
      role: notification.role,
      title: notification.title,
      body: notification.body,
      href: notification.href,
      read: notification.read,
      created_at: notification.createdAt,
    })),
    'Notifications',
  );
  addInsert(
    'reviews',
    ['id', 'vehicle_id', 'profile_id', 'legacy_user_id', 'rating', 'body', 'created_at'],
    platform.seedReviews.map((review) => ({
      id: review.id,
      vehicle_id: review.carId,
      profile_id: null,
      legacy_user_id: review.userId,
      rating: review.rating,
      body: review.body,
      created_at: review.createdAt,
    })),
    'Reviews',
  );

  addInsert(
    'verification_requests',
    [
      'id', 'kind', 'entity_id', 'applicant_profile_id', 'legacy_applicant_id',
      'applicant_name', 'status', 'details', 'submitted_at', 'reviewer',
      'reviewed_at', 'rejection_reason', 'created_at', 'updated_at',
    ],
    verificationRequests.map((request) => ({
      id: request.id,
      kind: request.kind,
      entity_id: request.entityId,
      applicant_profile_id: null,
      legacy_applicant_id: request.applicantId,
      applicant_name: request.applicantName,
      status: request.status,
      details: request.details,
      submitted_at: request.submittedAt,
      reviewer: request.reviewer,
      reviewed_at: request.reviewedAt,
      rejection_reason: request.rejectionReason,
      created_at: request.submittedAt,
      updated_at: request.updatedAt,
    })),
    'Verification requests',
  );
  addInsert(
    'verification_documents',
    [
      'id', 'verification_request_id', 'kind', 'file_name', 'media_type',
      'storage_path', 'uploaded_at',
    ],
    verificationRequests.flatMap((request) =>
      request.documents.map((document) => ({
        id: document.id,
        verification_request_id: request.id,
        kind: document.kind,
        file_name: document.fileName,
        media_type: document.mediaType,
        storage_path: null,
        uploaded_at: document.uploadedAt,
      })),
    ),
    'Verification documents (file names only)',
  );
  addInsert(
    'verification_checks',
    [
      'id', 'verification_request_id', 'authority', 'status', 'requested_at',
      'responded_at', 'message',
    ],
    verificationRequests.flatMap((request) =>
      Object.values(request.checks).map((check) => ({
        id: `${request.id}_${check.authority.toLowerCase()}`,
        verification_request_id: request.id,
        authority: check.authority,
        status: check.status,
        requested_at: check.requestedAt,
        responded_at: check.respondedAt,
        message: check.message,
      })),
    ),
    'Verification authority checks (simulated in the demo)',
  );
  addInsert(
    'verification_events',
    ['id', 'verification_request_id', 'action', 'actor', 'occurred_at', 'message'],
    verificationRequests.flatMap((request) =>
      request.history.map((event) => ({
        id: event.id,
        verification_request_id: request.id,
        action: event.action,
        actor: event.actor,
        occurred_at: event.at,
        message: event.message,
      })),
    ),
    'Verification events',
  );

  addInsert(
    'disputes',
    [
      'id', 'booking_id', 'status', 'priority', 'reason', 'description',
      'assigned_reviewer_profile_id', 'created_at', 'updated_at',
    ],
    disputesModule.mockDisputes.map((dispute) => ({
      id: dispute.id,
      booking_id: dispute.bookingId,
      status: dispute.status,
      priority: dispute.priority,
      reason: dispute.reason,
      description: dispute.description,
      assigned_reviewer_profile_id: null,
      created_at: dispute.createdAt,
      updated_at: dispute.updatedAt,
    })),
    'Disputes',
  );

  const inspectionRows = [];
  for (const booking of officeBookingsModule.mockBookings) {
    for (const report of [booking.handover, booking.return].filter(Boolean)) {
      inspectionRows.push({ bookingId: booking.id, disputeId: null, report });
    }
  }
  for (const dispute of disputesModule.mockDisputes) {
    for (const report of [dispute.evidence.handover, dispute.evidence.return]) {
      inspectionRows.push({ bookingId: dispute.bookingId, disputeId: dispute.id, report });
    }
  }
  addInsert(
    'inspection_reports',
    [
      'id', 'booking_id', 'dispute_id', 'kind', 'inspected_at', 'inspector',
      'mileage', 'energy_level', 'condition', 'notes',
    ],
    inspectionRows.map(({ bookingId, disputeId, report }) => ({
      id: report.id,
      booking_id: bookingId,
      dispute_id: disputeId,
      kind: report.kind,
      inspected_at: report.inspectedAt,
      inspector: report.inspector,
      mileage: report.mileage,
      energy_level: report.energyLevel,
      condition: report.condition,
      notes: report.notes,
    })),
    'Inspection reports (office handover/return + dispute evidence)',
  );
  addInsert(
    'inspection_damages',
    [
      'id', 'inspection_report_id', 'area', 'severity', 'pre_existing', 'note',
      'repair_estimate', 'currency',
    ],
    inspectionRows.flatMap(({ report }) =>
      report.damages.map((damage) => ({
        id: damage.id,
        inspection_report_id: report.id,
        area: damage.area,
        severity: damage.severity,
        pre_existing: damage.preExisting,
        note: damage.note,
        repair_estimate: damage.repairEstimate ?? null,
        currency: 'USD',
      })),
    ),
    'Inspection damages',
  );
  addInsert(
    'inspection_images',
    ['id', 'inspection_report_id', 'src', 'storage_path', 'alt', 'position'],
    inspectionRows.flatMap(({ report }) =>
      report.images.map((image, index) => ({
        id: image.id,
        inspection_report_id: report.id,
        src: image.src,
        storage_path: null,
        alt: image.alt,
        position: index,
      })),
    ),
    'Inspection images',
  );

  addInsert(
    'dispute_statements',
    [
      'id', 'dispute_id', 'party', 'kind', 'author_profile_id', 'author', 'body',
      'created_at',
    ],
    disputesModule.mockDisputes.flatMap((dispute) =>
      dispute.statements.map((statement) => ({
        id: statement.id,
        dispute_id: dispute.id,
        party: statement.party,
        kind: statement.kind,
        author_profile_id: null,
        author: statement.author,
        body: statement.body,
        created_at: statement.createdAt,
      })),
    ),
    'Dispute statements',
  );
  addInsert(
    'dispute_statement_replies',
    ['id', 'statement_id', 'party', 'author_profile_id', 'author', 'body', 'created_at'],
    disputesModule.mockDisputes.flatMap((dispute) =>
      dispute.statements.flatMap((statement) =>
        (statement.replies ?? []).map((reply) => ({
          id: reply.id,
          statement_id: statement.id,
          party: reply.party,
          author_profile_id: null,
          author: reply.author,
          body: reply.body,
          created_at: reply.createdAt,
        })),
      ),
    ),
    'Dispute statement replies',
  );
  addInsert(
    'dispute_timeline_events',
    [
      'id', 'dispute_id', 'kind', 'actor_profile_id', 'actor', 'title', 'detail',
      'internal', 'created_at',
    ],
    disputesModule.mockDisputes.flatMap((dispute) =>
      dispute.timeline.map((event) => ({
        id: event.id,
        dispute_id: dispute.id,
        kind: event.kind,
        actor_profile_id: null,
        actor: event.actor,
        title: event.title,
        detail: event.detail ?? null,
        internal: event.internal ?? false,
        created_at: event.createdAt,
      })),
    ),
    'Dispute timeline events',
  );
  addInsert(
    'dispute_review_notes',
    ['id', 'dispute_id', 'author_profile_id', 'author', 'body', 'created_at'],
    disputesModule.mockDisputes.flatMap((dispute) =>
      dispute.reviewNotes.map((note) => ({
        id: note.id,
        dispute_id: dispute.id,
        author_profile_id: null,
        author: note.author,
        body: note.body,
        created_at: note.createdAt,
      })),
    ),
    'Dispute review notes (staff-only under RLS)',
  );
  addInsert(
    'dispute_recommendations',
    [
      'id', 'dispute_id', 'outcome', 'resolution', 'compensation_amount',
      'currency', 'reasoning', 'reviewer_profile_id', 'reviewer', 'created_at',
    ],
    disputesModule.mockDisputes
      .filter((dispute) => dispute.recommendation)
      .map((dispute) => ({
        id: `rec_${dispute.id}`,
        dispute_id: dispute.id,
        outcome: dispute.recommendation.outcome,
        resolution: dispute.recommendation.resolution,
        compensation_amount: dispute.recommendation.compensation,
        currency: 'USD',
        reasoning: dispute.recommendation.reasoning,
        reviewer_profile_id: null,
        reviewer: dispute.recommendation.reviewer,
        created_at: dispute.recommendation.createdAt,
      })),
    'Dispute recommendations',
  );
  addInsert(
    'dispute_recommendation_internal_notes',
    ['id', 'dispute_id', 'body', 'created_at'],
    disputesModule.mockDisputes
      .filter((dispute) => dispute.recommendation)
      .map((dispute) => ({
        id: `recnote_${dispute.id}`,
        dispute_id: dispute.id,
        body: dispute.recommendation.internalNotes,
        created_at: dispute.recommendation.createdAt,
      })),
    'Dispute recommendation internal notes (staff-only under RLS)',
  );

  const header = `-- AERA optional DEMO seed data
-- Generated by supabase/scripts/generate-seed.mjs from the repository mocks.
--
-- Hasan's decision: run this after migrations/0001_init.sql for testing.
-- It is deliberately separate from the migration. Skipping it gives an empty
-- production database; before going live, truncate the demo rows (see README).
-- There is no reference/lookup seed data: enums and constraints live in the
-- migration, so every row below is demo data.
--
-- No Supabase Auth users or passwords are seeded. Demo user references are
-- kept in legacy_*_id columns and snapshots until real accounts are linked.
-- Inserts use ON CONFLICT (id) DO NOTHING, so re-running does not duplicate
-- rows, but it also does not update rows that already exist.

begin;

`;
  await writeFile(outputPath, `${header}${sections.join('\n\n')}\n\ncommit;\n`, 'utf8');
  console.log(`Wrote ${outputPath}`);
  console.table(counts);
} finally {
  await vite.close();
}
