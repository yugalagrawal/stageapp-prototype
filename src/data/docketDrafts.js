import { useState } from 'react'

// In-memory drafts of half-filled dockets, one per pickup + docket slot, so the driver can leave a docket
// (back to the list), start another, and later pick the first one up exactly where it was left.
const drafts = new Map()
export const draftKey = (pickupId, slot) => `${pickupId}#${slot ?? 'single'}`
export const getDraft = (key) => {
  if (!drafts.has(key)) drafts.set(key, {})
  return drafts.get(key)
}
export const clearDraft = (key) => drafts.delete(key)
// A draft counts once something real has been entered.
export const hasDraft = (pickupId, slot) => {
  const d = drafts.get(draftKey(pickupId, slot))
  return !!d && !!(d.mode || d.ewayBillNo || d.actualWeightKg || d.packagesCount || d.invoiceNo || d.goodsDescription || d.ewayStatus === 'manual')
}

// useState that remembers its value in the draft object.
export function useDraft(draft, name, init) {
  const [value, set] = useState(() => (name in draft ? draft[name] : init))
  draft[name] = value
  return [value, set]
}
