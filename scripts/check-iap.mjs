// Reads, through the App Store Connect API, what Apple has for Wobblo's coin packs: their state, price, countries
// and names, and the live version and its build. Prints no secrets. Run by .github/workflows/iap-check.yml.
import crypto from 'node:crypto';

// Cleaned the way ios.yml cleans them (spaces, a pasted file name, small letters).
const clean = (value) => (value ?? '').replace(/\s+/g, '');
const ASC_KEY_ID = clean(process.env.ASC_KEY_ID).replace(/^AuthKey_/i, '').replace(/\.p8$/i, '').toUpperCase();
const ASC_ISSUER_ID = clean(process.env.ASC_ISSUER_ID);
const p8 = (process.env.ASC_KEY_P8 ?? '').trim();
const body = p8.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
const ASC_KEY_P8 = `-----BEGIN PRIVATE KEY-----\n${body.match(/.{1,64}/g).join('\n')}\n-----END PRIVATE KEY-----\n`;
const BUNDLE_ID = 'com.ringh0st.slimemerge';
const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
const now = Math.floor(Date.now() / 1000);
const unsigned = `${b64({ alg: 'ES256', kid: ASC_KEY_ID, typ: 'JWT' })}.${b64({ iss: ASC_ISSUER_ID, iat: now, exp: now + 1000, aud: 'appstoreconnect-v1' })}`;
const signature = crypto.sign('sha256', Buffer.from(unsigned), { key: ASC_KEY_P8, dsaEncoding: 'ieee-p1363' }).toString('base64url');
const token = `${unsigned}.${signature}`;

async function api(path) {
  const response = await fetch(path.startsWith('http') ? path : `https://api.appstoreconnect.apple.com${path}`, { headers: { Authorization: `Bearer ${token}` } });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) return { error: `${response.status} ${body.errors?.[0]?.detail ?? body.errors?.[0]?.title ?? ''}` };
  return body;
}

const apps = await api(`/v1/apps?filter[bundleId]=${BUNDLE_ID}`);
const app = apps.data?.[0];
if (!app) throw new Error(`App not found: ${JSON.stringify(apps.error ?? apps)}`);
console.log(`App: ${app.attributes.name} (${app.id})`);

const versions = await api(`/v1/apps/${app.id}/appStoreVersions?limit=3&include=build`);
for (const version of versions.data ?? []) {
  const buildId = version.relationships?.build?.data?.id;
  const build = versions.included?.find((item) => item.id === buildId);
  console.log(`Version ${version.attributes.versionString}: ${version.attributes.appStoreState} · build ${build?.attributes?.version ?? '?'} (${build ? 'attached' : 'none'})`);
}

/** Every page of a list. */
async function all(path) {
  const items = [];
  let next = path;
  while (next) {
    const page = await api(next);
    if (page.error) return { error: page.error };
    items.push(...(page.data ?? []));
    next = page.links?.next;
  }
  return items;
}

const appAvailability = await api(`/v1/apps/${app.id}/appAvailabilityV2`);
const appTerritories = appAvailability.error ? appAvailability : await all(`/v2/appAvailabilities/${appAvailability.data.id}/territoryAvailabilities?limit=200&include=territory`);
if (appTerritories.error) console.log(`App availability: ${appTerritories.error}`);
else {
  const finland = appTerritories.find((item) => item.relationships?.territory?.data?.id === 'FIN');
  console.log(`App availability: ${appTerritories.filter((item) => item.attributes.available).length} of ${appTerritories.length} territories, Finland ${finland ? JSON.stringify(finland.attributes) : 'not listed'}`);
}

const iaps = await api(`/v1/apps/${app.id}/inAppPurchasesV2?limit=50`);
if (iaps.error) console.log(`In-app purchases: ${iaps.error}`);
for (const iap of iaps.data ?? []) {
  const a = iap.attributes;
  console.log(`\n${a.productId} · ${a.name} · type ${a.inAppPurchaseType} · state ${a.state}`);
  const availability = await api(`/v2/inAppPurchases/${iap.id}/inAppPurchaseAvailability`);
  const territories = availability.error ? availability : await all(`/v1/inAppPurchaseAvailabilities/${availability.data.id}/availableTerritories?limit=200`);
  console.log(`  available: ${territories.error ?? `${territories.length} territories, Finland ${territories.some((item) => item.id === 'FIN') ? 'yes' : 'NO'}, new territories ${availability.data?.attributes?.availableInNewTerritories}`}`);
  const schedule = await api(`/v2/inAppPurchases/${iap.id}/iapPriceSchedule?include=manualPrices,baseTerritory`);
  console.log(`  price: ${schedule.error ?? `base ${schedule.data?.relationships?.baseTerritory?.data?.id ?? '?'}, ${schedule.included?.filter((item) => item.type === 'inAppPurchasePrices').length ?? 0} manual price(s)`}`);
  const names = await api(`/v2/inAppPurchases/${iap.id}/inAppPurchaseLocalizations`);
  console.log(`  names: ${names.error ?? (names.data ?? []).map((item) => `${item.attributes.locale} "${item.attributes.name}" ${item.attributes.state ?? ''}`).join(', ')}`);
}

const builds = await api(`/v1/builds?filter[app]=${app.id}&sort=-uploadedDate&limit=3&include=preReleaseVersion`);
for (const build of builds.data ?? []) {
  const pre = builds.included?.find((item) => item.id === build.relationships?.preReleaseVersion?.data?.id);
  console.log(`Build ${pre?.attributes?.version ?? '?'} (${build.attributes.version}): ${build.attributes.processingState}, uploaded ${build.attributes.uploadedDate}`);
}
