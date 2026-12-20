import React, { StrictMode, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Agentify } from '@agentify/sdk'

function ReadingList() {
  const assistant = useRef(null)
  const [saved, setSaved] = useState(false)
  useEffect(() => {
    const instance = Agentify.init({ language: 'en', mascot: 'mimo' })
    instance.registerFlow({
      id: 'save',
      title: 'Save an essay',
      steps: [{ target: 'bookmark', message: 'Select Save for later.', waitFor: 'click' }],
    })
    assistant.current = instance
    return () => {
      instance.destroy()
      assistant.current = null
    }
  }, [])

  return (
    <main style={{ maxWidth: '32rem', margin: '14vh auto', fontFamily: 'system-ui', color: '#20294a' }}>
      <small>FIELD NOTES / ESSAY 01</small>
      <h1>Designing quiet interfaces</h1>
      <button onClick={() => assistant.current?.startFlow('save')}>Start tour</button>{' '}
      <button data-agent="bookmark" onClick={() => setSaved(true)}>Save for later</button>
      <p role="status">{saved && 'Saved to your reading list for this visit.'}</p>
    </main>
  )
}

createRoot(document.getElementById('root')).render(<StrictMode><ReadingList /></StrictMode>)
