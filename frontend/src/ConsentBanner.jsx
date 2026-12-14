import React, { useEffect, useRef, useState } from 'react'
import { getConsent, restoreConsent, setConsent } from './analytics.js'

function PrivacyPolicyLink({ onNavigate }) {
  return <p className="consent-policy">
    <a href="/privacy-policy" onClick={onNavigate}>Политика за поверителност</a>
  </p>
}

export default function ConsentBanner() {
  const [visible, setVisible] = useState(false)
  const [settings, setSettings] = useState(false)
  const [analytics, setAnalytics] = useState(false)
  const [marketing, setMarketing] = useState(false)
  const dialog = useRef(null)

  function openSettings() {
    const current = getConsent()
    setAnalytics(current?.analytics ?? false)
    setMarketing(current?.marketing ?? false)
    setSettings(true)
  }

  useEffect(() => {
    if (!restoreConsent()) setVisible(true)
    const onDocumentClick = event => {
      if (!event.target.closest('[data-cookie-settings]')) return
      event.preventDefault()
      openSettings()
    }
    document.addEventListener('click', onDocumentClick)
    return () => document.removeEventListener('click', onDocumentClick)
  }, [])

  useEffect(() => {
    if (settings) dialog.current.showModal()
  }, [settings])

  function closeSettings() {
    dialog.current.close()
    setSettings(false)
  }

  function save(choice) {
    setConsent(choice)
    if (settings) closeSettings()
    setVisible(false)
  }

  const acceptAll = () => save({ analytics: true, marketing: true })
  const rejectAll = () => save({ analytics: false, marketing: false })

  return <>
    {visible && <section className="consent-banner" aria-labelledby="consent-title">
      <div className="consent-copy">
        <h2 id="consent-title">Ценим Вашата поверителност</h2>
        <p>Използваме бисквитки, за да работи сайтът, а с Ваше съгласие — за анализ на посещенията и измерване на рекламните кампании.</p>
        <PrivacyPolicyLink />
      </div>
      <div className="consent-actions">
        <button type="button" className="consent-outline" onClick={openSettings}>Настройки</button>
        <button type="button" onClick={rejectAll}>Отказвам всички</button>
        <button type="button" onClick={acceptAll}>Приемам всички</button>
      </div>
    </section>}
    {settings && <dialog ref={dialog} className="consent-dialog" aria-labelledby="consent-settings-title"
      onCancel={event => { event.preventDefault(); closeSettings() }}>
      <div className="consent-dialog-panel">
        <div className="consent-dialog-header">
          <h2 id="consent-settings-title">Настройки за бисквитки</h2>
          <button type="button" className="consent-close" onClick={closeSettings} aria-label="Затвори">×</button>
        </div>
        <div className="consent-dialog-body">
          <p>Изберете кои допълнителни бисквитки и сходни технологии да разрешите. Можете да промените избора си по всяко време.</p>
          <PrivacyPolicyLink onNavigate={closeSettings} />
          <div className="consent-category">
            <div className="consent-category-heading"><h3>Необходими</h3><span>Винаги активни</span></div>
            <p>Осигуряват основните функции на сайта и запазват избора Ви за бисквитки.</p>
          </div>
          <div className="consent-category">
            <label className="consent-category-heading">
              <strong>Аналитика</strong>
              <input type="checkbox" className="consent-toggle" role="switch" checked={analytics} onChange={event => setAnalytics(event.target.checked)} />
            </label>
            <p>Помага ни да разберем как посетителите използват сайта чрез Google Analytics.</p>
          </div>
          <div className="consent-category">
            <label className="consent-category-heading">
              <strong>Маркетинг</strong>
              <input type="checkbox" className="consent-toggle" role="switch" checked={marketing} onChange={event => setMarketing(event.target.checked)} />
            </label>
            <p>Позволява измерване на рекламните кампании и на обажданията чрез Ringostat.</p>
          </div>
        </div>
        <div className="consent-actions consent-dialog-actions">
          <button type="button" onClick={rejectAll}>Отказвам всички</button>
          <button type="button" onClick={() => save({ analytics, marketing })}>Запази настройките</button>
          <button type="button" onClick={acceptAll}>Приемам всички</button>
        </div>
      </div>
    </dialog>}
  </>
}
