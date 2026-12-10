// The site's public address and name. The website reads these, and
// `npm run build:hooks` compiles this file to local_pb/pb_hooks/site.js so the
// server's emails link to the same place.
//
// No imports: this has to run inside PocketBase too.

export const SITE_ORIGIN = "https://www.stuyarista.org";
export const SITE_NAME = "Stuyvesant ARISTA";
