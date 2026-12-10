import type { BranchFormValues } from '@/features/office/lib/validation'
import type { Branch, BranchInput } from '@/features/office/types/office.types'

export function emptyBranchForm(): BranchFormValues {
  return {
    nameEn: '',
    nameAr: '',
    cityEn: '',
    cityAr: '',
    addressEn: '',
    addressAr: '',
    phone: '+963 ',
    email: '',
    managerName: '',
    openingHoursEn: '',
    openingHoursAr: '',
  }
}

export function branchToForm(branch: Branch): BranchFormValues {
  return {
    nameEn: branch.name.en,
    nameAr: branch.name.ar,
    cityEn: branch.city.en,
    cityAr: branch.city.ar,
    addressEn: branch.address.en,
    addressAr: branch.address.ar,
    phone: branch.phone,
    email: branch.email,
    managerName: branch.managerName,
    openingHoursEn: branch.openingHours.en,
    openingHoursAr: branch.openingHours.ar,
  }
}

export function formToBranchInput(values: BranchFormValues, active: boolean): BranchInput {
  return {
    name: { en: values.nameEn.trim(), ar: values.nameAr.trim() },
    city: { en: values.cityEn.trim(), ar: values.cityAr.trim() },
    address: { en: values.addressEn.trim(), ar: values.addressAr.trim() },
    phone: values.phone.trim(),
    email: values.email.trim(),
    managerName: values.managerName.trim(),
    openingHours: { en: values.openingHoursEn.trim(), ar: values.openingHoursAr.trim() },
    active,
  }
}

/** Number of cars assigned to each branch id. */
export function vehicleCountByBranch(vehicles: { branchId: string }[]): Map<string, number> {
  const counts = new Map<string, number>()
  for (const vehicle of vehicles) {
    counts.set(vehicle.branchId, (counts.get(vehicle.branchId) ?? 0) + 1)
  }
  return counts
}

/** The editable fields of a branch, with the active flag replaced. */
export function branchWithActive(branch: Branch, active: boolean): BranchInput {
  return {
    name: branch.name,
    city: branch.city,
    address: branch.address,
    phone: branch.phone,
    email: branch.email,
    managerName: branch.managerName,
    openingHours: branch.openingHours,
    active,
  }
}
