import usersSeed from '../data/users.json';
import rolesSeed from '../data/roles.json';
import machinesSeed from '../data/machines.json';

export const USERS_STORAGE_KEY = 'sanko_gosei_users_v1';
export const ROLES_STORAGE_KEY = 'sanko_gosei_roles_v1';
export const PERMISSION_CATALOG_STORAGE_KEY = 'sanko_gosei_permission_catalog_v1';
export const MACHINES_STORAGE_KEY = 'sanko_gosei_machines_v5';

const cloneData = (value) => {
  try {
    return structuredClone(value);
  } catch {
    return JSON.parse(JSON.stringify(value));
  }
};

/**
 * Hydrate a localStorage key from static JSON seed data only when the key is not yet present.
 */
export const hydrateKeyIfMissing = (key, seedData) => {
  if (typeof window === 'undefined') return;
  try {
    if (localStorage.getItem(key) === null) {
      localStorage.setItem(key, JSON.stringify(seedData));
    }
  } catch {
    // Ignore storage quota or private-mode errors
  }
};

/**
 * Read a JSON collection from localStorage, hydrating from seedData on first access.
 */
export const readLocalCollection = (key, seedData) => {
  if (typeof window === 'undefined') return cloneData(seedData);
  try {
    hydrateKeyIfMissing(key, seedData);
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : cloneData(seedData);
  } catch {
    return cloneData(seedData);
  }
};

/**
 * Persist a JSON collection to localStorage.
 */
export const writeLocalCollection = (key, value) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors
  }
};

/**
 * Build an error object matching the shape previously thrown by apiClient.
 */
export const createLocalError = (message, statusCode = 400, data = null) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.data = data || { message };
  return error;
};

/**
 * Hydrate all core localStorage collections from src/data/*.json on app startup.
 */
export const initializeLocalDatabase = () => {
  hydrateKeyIfMissing(USERS_STORAGE_KEY, usersSeed);
  hydrateKeyIfMissing(
    ROLES_STORAGE_KEY,
    Array.isArray(rolesSeed?.roles) ? rolesSeed.roles : []
  );
  hydrateKeyIfMissing(
    PERMISSION_CATALOG_STORAGE_KEY,
    rolesSeed?.permissionCatalog || { totalPermissions: 0, modules: [] }
  );
  hydrateKeyIfMissing(MACHINES_STORAGE_KEY, machinesSeed);
};
