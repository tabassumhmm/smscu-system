import useSchoolInfo from '../school/useSchoolInfo'
import { school } from './data.js'

// The website reads the school's details from the `school` object in data.js.
// This copies the information saved in System Administration over that object
// (only the fields that are filled in), so the header, footer and contact page
// show the saved details. Fields left empty keep the website's original text.
const original = { ...school, phones: [...school.phones] }

function toPhones(text) {
  return String(text)
    .split(',')
    .map((label) => label.trim())
    .filter(Boolean)
    .map((label) => {
      const digits = label.replace(/\D/g, '')
      return { label, tel: digits.startsWith('01') ? '+88' + digits : '+' + digits.replace(/^\+/, '') }
    })
}

function apply(info) {
  Object.assign(school, original, { phones: [...original.phones] })
  if (!info) return
  if (info.name) school.name = info.name
  if (info.name_bn) school.nameBn = info.name_bn
  if (info.address) school.address = info.address
  if (info.address_bn) school.addressBn = info.address_bn
  if (info.email) school.email = info.email
  if (info.contact_number) {
    const phones = toPhones(info.contact_number)
    if (phones.length) school.phones = phones
  }
}

// Call once at the top of the website (SiteApp). Re-renders the site when the information changes.
export default function useLiveSchool() {
  const info = useSchoolInfo()
  apply(info)
  return info
}
