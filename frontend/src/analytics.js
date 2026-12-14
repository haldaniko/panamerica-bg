const CONSENT_KEY = 'panamerica_consent_v2'
const UTM_KEY = 'panamerica_utm_v1'
const UTM_FIELDS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']
const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000

const emptyUtm = () => Object.fromEntries(UTM_FIELDS.map(field => [field, '']))

export function getConsent() {
  try {
    const stored = JSON.parse(localStorage.getItem(CONSENT_KEY) || 'null')
    if (typeof stored?.analytics !== 'boolean' || typeof stored?.marketing !== 'boolean') return null
    return { analytics: stored.analytics, marketing: stored.marketing }
  } catch {
    return null
  }
}

function consentPayload(consent) {
  return {
    analytics_storage: consent.analytics ? 'granted' : 'denied',
    ad_storage: consent.marketing ? 'granted' : 'denied',
    ad_user_data: consent.marketing ? 'granted' : 'denied',
    ad_personalization: consent.marketing ? 'granted' : 'denied',
  }
}

function startTagManager() {
  const script = document.createElement('script')
  script.id = 'panamerica-gtm'
  script.async = true
  script.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-59GGS22G'
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' })
  document.head.appendChild(script)
}

export function loadRingostat() {
  if (document.querySelector('script[data-ringostat-consent]')) return
  const script = document.createElement('script')
  script.async = true
  script.dataset.ringostatConsent = 'true'
  script.src = 'https://script.ringostat.com/v4/44/442778b36840f4629b2bc0602a2055e122ef2a5c.js'
  document.head.appendChild(script)
  const sendPageView = () => {
    if (typeof window.ringostatAnalytics === 'undefined') window.setTimeout(sendPageView, 100)
    else window.ringostatAnalytics.sendHit('pageview')
  }
  sendPageView()
}

export function setConsent(consent, { persist = true } = {}) {
  const previous = getConsent()
  const normalized = { analytics: Boolean(consent.analytics), marketing: Boolean(consent.marketing) }
  if (persist) {
    localStorage.setItem(CONSENT_KEY, JSON.stringify({ ...normalized, updated_at: Date.now() }))
  }
  window.gtag?.('consent', 'update', consentPayload(normalized))
  const tagManagerStarted = Boolean(document.getElementById('panamerica-gtm'))
  const grantedAdditionalConsent = (normalized.analytics && !previous?.analytics) || (normalized.marketing && !previous?.marketing)
  const revokedMarketing = previous?.marketing && !normalized.marketing && document.querySelector('script[data-ringostat-consent]')
  // The published container initializes its base tags on gtm.js, once per page.
  if (persist && ((tagManagerStarted && grantedAdditionalConsent) || revokedMarketing)) {
    window.setTimeout(() => window.location.reload(), 0)
    return normalized
  }
  if (!tagManagerStarted && (normalized.analytics || normalized.marketing)) startTagManager()
  if (normalized.marketing) loadRingostat()
  window.dispatchEvent(new CustomEvent('panamerica:consent', { detail: normalized }))
  return normalized
}

export function restoreConsent() {
  const consent = getConsent()
  if (consent) setConsent(consent, { persist: false })
  return consent
}

export function captureUtm(search = window.location.search) {
  const params = new URLSearchParams(search)
  if (!UTM_FIELDS.some(field => params.has(field))) return getStoredUtm()
  const values = Object.fromEntries(UTM_FIELDS.map(field => [field, (params.get(field) || '').slice(0, 255)]))
  localStorage.setItem(UTM_KEY, JSON.stringify({ values, expires_at: Date.now() + THIRTY_DAYS }))
  return values
}

export function getStoredUtm() {
  try {
    const stored = JSON.parse(localStorage.getItem(UTM_KEY) || 'null')
    if (!stored?.values || !stored.expires_at || stored.expires_at <= Date.now()) {
      localStorage.removeItem(UTM_KEY)
      return emptyUtm()
    }
    return Object.fromEntries(UTM_FIELDS.map(field => [field, String(stored.values[field] || '').slice(0, 255)]))
  } catch {
    localStorage.removeItem(UTM_KEY)
    return emptyUtm()
  }
}

export function pushDataLayerEvent(event, eventId, formName) {
  window.dataLayer = window.dataLayer || []
  window.dataLayer.push({ event, event_id: eventId, form_name: formName })
}

export function createEventId() {
  return crypto.randomUUID()
}

export function phoneClickFormName(link) {
  if (link.closest('header')) return 'header_phone'
  if (link.closest('footer')) return 'footer_phone'
  if (link.closest('.privacy-policy')) return 'privacy_policy_phone'
  if (link.closest('.car-page')) return 'car_page_phone'
  return 'website_phone'
}
