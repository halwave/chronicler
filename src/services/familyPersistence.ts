import type { FamilyData } from '../family/schema.ts'

const databaseName = 'chronicler'
const databaseVersion = 1
const objectStoreName = 'families'
const lastFamilyKey = 'last-loaded'

export interface PersistedFamily {
  data: unknown
  avatarBlobs: [string, Blob][]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isPersistedFamily(value: unknown): value is PersistedFamily {
  if (!isRecord(value) || !Array.isArray(value.avatarBlobs)) return false
  if (!('data' in value)) return false

  return value.avatarBlobs.every(
    (entry) =>
      Array.isArray(entry) &&
      entry.length === 2 &&
      typeof entry[0] === 'string' &&
      typeof Blob !== 'undefined' &&
      entry[1] instanceof Blob,
  )
}

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('Browser storage is unavailable.'))
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, databaseVersion)

    request.onupgradeneeded = () => {
      request.result.createObjectStore(objectStoreName)
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () =>
      reject(request.error ?? new Error('Could not open browser storage.'))
    request.onblocked = () =>
      reject(new Error('Browser storage is blocked by another open tab.'))
  })
}

function readLastFamily(database: IDBDatabase): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(objectStoreName, 'readonly')
    const request = transaction.objectStore(objectStoreName).get(lastFamilyKey)
    let savedValue: unknown

    request.onsuccess = () => {
      savedValue = request.result
    }
    request.onerror = () =>
      reject(request.error ?? new Error('Could not read saved family data.'))
    transaction.oncomplete = () => resolve(savedValue)
    transaction.onerror = () =>
      reject(transaction.error ?? new Error('Could not read saved family data.'))
    transaction.onabort = () =>
      reject(transaction.error ?? new Error('Reading saved family data was aborted.'))
  })
}

function writeLastFamily(
  database: IDBDatabase,
  savedFamily: PersistedFamily,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(objectStoreName, 'readwrite')

    transaction.oncomplete = () => resolve()
    transaction.onerror = () =>
      reject(transaction.error ?? new Error('Could not save family data.'))
    transaction.onabort = () =>
      reject(transaction.error ?? new Error('Saving family data was aborted.'))

    try {
      transaction.objectStore(objectStoreName).put(savedFamily, lastFamilyKey)
    } catch (error: unknown) {
      reject(error)
    }
  })
}

function deleteLastFamily(database: IDBDatabase): Promise<void> {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(objectStoreName, 'readwrite')

    transaction.oncomplete = () => resolve()
    transaction.onerror = () =>
      reject(transaction.error ?? new Error('Could not clear saved family data.'))
    transaction.onabort = () =>
      reject(
        transaction.error ?? new Error('Clearing saved family data was aborted.'),
      )

    try {
      transaction.objectStore(objectStoreName).delete(lastFamilyKey)
    } catch (error: unknown) {
      reject(error)
    }
  })
}

export async function loadLastFamily(): Promise<PersistedFamily | undefined> {
  const database = await openDatabase()

  try {
    const savedValue = await readLastFamily(database)
    if (savedValue === undefined) return undefined
    if (!isPersistedFamily(savedValue)) {
      throw new Error('Saved family data has an unsupported format.')
    }
    return savedValue
  } finally {
    database.close()
  }
}

export async function clearLastFamily(): Promise<void> {
  const database = await openDatabase()

  try {
    await deleteLastFamily(database)
  } finally {
    database.close()
  }
}

export async function saveLastFamily(
  data: FamilyData,
  avatarBlobs: ReadonlyMap<string, Blob>,
): Promise<void> {
  const database = await openDatabase()

  try {
    await writeLastFamily(database, {
      data,
      avatarBlobs: [...avatarBlobs],
    })
  } finally {
    database.close()
  }
}
