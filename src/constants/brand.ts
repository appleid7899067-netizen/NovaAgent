/**
 * Product identity, in one place.
 *
 * Everything a user reads as "who made this" comes from here: the document
 * title, the PWA manifest and the meta tags. Changing the product name is a
 * one-line edit plus `public/site.webmanifest`; `brand.test.ts` fails when the
 * two disagree.
 */
export const BRAND = {
  name: "PANUPHAN AI",
  shortName: "PANUPHAN AI",
  description: "PANUPHAN AI — พื้นที่ทำงาน AI ที่เรียบง่าย เริ่มสร้างได้ทันที",
  themeColor: "#08090d",
} as const;
