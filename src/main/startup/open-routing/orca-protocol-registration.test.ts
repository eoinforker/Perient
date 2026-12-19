import { describe, expect, it, vi } from 'vitest'
import { registerOrcaProtocolClient } from './orca-protocol-registration'

describe('registerOrcaProtocolClient', () => {
  it('registers ceruden, cerufox, perient, and orca on packaged Windows desktop launches', () => {
    const app = {
      isPackaged: true,
      isDefaultProtocolClient: vi.fn(() => false),
      setAsDefaultProtocolClient: vi.fn(() => true)
    }

    expect(registerOrcaProtocolClient(app, { platform: 'win32', desktopLaunch: true })).toBe(true)
    expect(app.setAsDefaultProtocolClient).toHaveBeenCalledWith('ceruden')
    expect(app.setAsDefaultProtocolClient).toHaveBeenCalledWith('cerufox')
    expect(app.setAsDefaultProtocolClient).toHaveBeenCalledWith('perient')
    expect(app.setAsDefaultProtocolClient).toHaveBeenCalledWith('orca')
  })

  it('registers only the missing schemes when one is already default', () => {
    const app = {
      isPackaged: true,
      isDefaultProtocolClient: vi.fn((scheme: string) => scheme === 'orca'),
      setAsDefaultProtocolClient: vi.fn(() => true)
    }

    expect(registerOrcaProtocolClient(app, { platform: 'win32', desktopLaunch: true })).toBe(true)
    expect(app.setAsDefaultProtocolClient).toHaveBeenCalledTimes(3)
    expect(app.setAsDefaultProtocolClient).toHaveBeenCalledWith('ceruden')
    expect(app.setAsDefaultProtocolClient).toHaveBeenCalledWith('cerufox')
    expect(app.setAsDefaultProtocolClient).toHaveBeenCalledWith('perient')
  })

  it('continues registering remaining schemes when one throws', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const app = {
      isPackaged: true,
      isDefaultProtocolClient: vi.fn(() => false),
      setAsDefaultProtocolClient: vi.fn((scheme: string) => {
        if (scheme === 'ceruden' || scheme === 'perient') {
          throw new Error('registry denied')
        }
        return true
      })
    }

    expect(registerOrcaProtocolClient(app, { platform: 'win32', desktopLaunch: true })).toBe(true)
    expect(app.setAsDefaultProtocolClient).toHaveBeenCalledWith('cerufox')
    expect(app.setAsDefaultProtocolClient).toHaveBeenCalledWith('orca')
    warn.mockRestore()
  })

  it('does not register outside packaged Windows desktop launches', () => {
    const setAsDefaultProtocolClient = vi.fn(() => true)
    const app = {
      isPackaged: false,
      isDefaultProtocolClient: vi.fn(() => false),
      setAsDefaultProtocolClient
    }

    expect(registerOrcaProtocolClient(app, { platform: 'win32', desktopLaunch: true })).toBe(false)
    expect(
      registerOrcaProtocolClient(
        { ...app, isPackaged: true },
        { platform: 'darwin', desktopLaunch: true }
      )
    ).toBe(false)
    expect(
      registerOrcaProtocolClient(
        { ...app, isPackaged: true },
        { platform: 'win32', desktopLaunch: false }
      )
    ).toBe(false)
    expect(setAsDefaultProtocolClient).not.toHaveBeenCalled()
  })
})
