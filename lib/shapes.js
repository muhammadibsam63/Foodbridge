// Response shapes. Public shapes never include private pickup addresses or exact coordinates.

function plain(doc) {
  return typeof doc?.toObject === 'function' ? doc.toObject() : doc || {};
}

export function publicDonation(doc) {
  const d = plain(doc);
  if (!d._id) return null;
  return {
    _id: String(d._id),
    title: d.title,
    category: d.category,
    description: d.description,
    descriptionAiGenerated: !!d.descriptionAiGenerated,
    quantity: d.quantity,
    quantityRemaining: d.quantityRemaining ?? d.quantity,
    quantityUnit: d.quantityUnit || 'servings',
    preparationAt: d.preparationAt,
    pickupWindowStart: d.pickupWindowStart,
    pickupWindowEnd: d.pickupWindowEnd,
    storageConditions: d.storageConditions,
    imageUrl: d.imageUrl || '',
    pickupArea: d.pickupArea || 'Karachi',
    city: d.city || 'Karachi',
    specialInstructions: d.specialInstructions || '',
    allergens: Array.isArray(d.allergens) ? d.allergens : [],
    packaging: d.packaging || '',
    preparedAt: d.preparedAt || d.preparationAt || null,
    handlingInstructions: d.handlingInstructions || '',
    qualityNotes: d.qualityNotes || '',
    safetyAcknowledged: !!d.safetyAcknowledged,
    status: typeof d.status === 'string' ? d.status.toLowerCase().replace(/\s+/g, '_') : d.status,
    createdAt: d.createdAt,
    publishedAt: d.publishedAt || null,
    donorName: d.donorName || null,
    donorType: d.donorType || null,
    requestsCount: d.requestsCount || 0,
  };
}

export function fullDonation(doc) {
  const d = plain(doc);
  if (!d._id) return null;
  return {
    ...publicDonation(d),
    donor: d.donor ? String(d.donor._id || d.donor) : null,
    pickupAddress: d.pickupAddress,
    lat: d.lat ?? null,
    lng: d.lng ?? null,
    acceptedRequest: d.acceptedRequest ? String(d.acceptedRequest) : null,
    acceptedOrganization: d.acceptedOrganization ? String(d.acceptedOrganization) : null,
    safetyAcknowledged: !!d.safetyAcknowledged,
    acceptedAt: d.acceptedAt || null,
    readyAt: d.readyAt || null,
    pickedUpAt: d.pickedUpAt || null,
    completedAt: d.completedAt || null,
    cancelledAt: d.cancelledAt || null,
    expiredAt: d.expiredAt || null,
    moderationNote: d.moderationNote || '',
    statusHistory: Array.isArray(d.statusHistory)
      ? d.statusHistory.map((h) => ({
          from: h.from || null,
          to: h.to,
          at: h.at,
          actor: h.actor ? String(h.actor) : null,
          actorRole: h.actorRole || 'system',
          note: h.note || '',
        }))
      : [],
    disputedAt: d.disputedAt || null,
    disputeReason: d.disputeReason || '',
    distributedCount: d.distributedCount ?? null,
    updatedAt: d.updatedAt,
  };
}

export function publicOrganization(org) {
  const o = plain(org);
  if (!o._id) return null;
  return {
    _id: String(o._id),
    userId: String(o.user?._id || o.user),
    orgName: o.orgName,
    area: o.area,
    city: o.city || 'Karachi',
    description: o.description,
    capacityPerDay: o.capacityPerDay,
    foodTypes: o.foodTypes || [],
    vehicleType: o.vehicleType || '',
    verificationStatus: o.verificationStatus,
    verificationNote: o.verificationNote || '',
    reviewedAt: o.reviewedAt || null,
    createdAt: o.createdAt,
    lat: o.lat ?? null,
    lng: o.lng ?? null,
  };
}

export function fullOrganization(org) {
  const o = plain(org);
  if (!o._id) return null;
  return {
    ...publicOrganization(o),
    regNumber: o.regNumber,
    contactPerson: o.contactPerson,
    phone: o.phone,
    website: o.website || '',
    address: o.address,
    documents: o.documents || [],
    submittedAt: o.submittedAt,
    updatedAt: o.updatedAt,
    accountName: o.user?.name || '',
    accountEmail: o.user?.email || '',
    accountStatus: o.user?.status || '',
  };
}

export const DEFAULT_AVATAR = '/images/produce.jpg';
