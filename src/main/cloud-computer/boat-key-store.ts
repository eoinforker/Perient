import { createEncryptedApiKeyFileStore } from '../credentials/encrypted-api-key-file-store'

const store = createEncryptedApiKeyFileStore({
  fileName: 'boat-api-key.enc',
  envelopePrefix: 'ceruden-boat-api-key:v1:',
  providerLabel: 'Boat',
  logScope: 'cloud-computer'
})

export const hasBoatKey = store.has
export const saveBoatKey = store.save
export const clearBoatKey = store.clear
/** The key, or null when none is saved; throws when it's saved but can't be decrypted. */
export const readBoatKey = store.read
