import usersSeed from '../../data/users.json';
import rolesSeed from '../../data/roles.json';
import {
  ROLES_STORAGE_KEY,
  USERS_STORAGE_KEY,
  createLocalError,
  readLocalCollection,
} from '../../utils/localDb';
import {
  AUTH_TOKEN_KEY,
  getToken,
  saveToken,
  clearToken,
} from '../../utils/storage';

// Preserved as null only so existing Navbar import compiles until Navbar is updated
export const defaultUser = null;

export { AUTH_TOKEN_KEY, getToken, saveToken, clearToken };

const TOKEN_PREFIX = 'sanko_local.';

const encodeLocalToken = (payload) => {
  const json = JSON.stringify(payload);
  const encoded = btoa(unescape(encodeURIComponent(json)));
  return `${TOKEN_PREFIX}${encoded}`;
};

const decodeLocalToken = (token) => {
  if (!token || typeof token !== 'string' || !token.startsWith(TOKEN_PREFIX)) {
    return null;
  }
  try {
    const encoded = token.slice(TOKEN_PREFIX.length);
    const json = decodeURIComponent(escape(atob(encoded)));
    return JSON.parse(json);
  } catch {
    return null;
  }
};

const stripPassword = (user) => {
  if (!user) return null;
  const safeUser = { ...user };
  delete safeUser.password;
  return safeUser;
};

const findRoleForUser = (user) => {
  const roles = readLocalCollection(
    ROLES_STORAGE_KEY,
    Array.isArray(rolesSeed?.roles) ? rolesSeed.roles : []
  );
  return (
    roles.find(
      (r) =>
        String(r.roleId ?? r.id) === String(user.roleId) ||
        (user.roleName &&
          String(r.roleName ?? r.name).toLowerCase() ===
            String(user.roleName).toLowerCase())
    ) || null
  );
};

// Local login -> { success, message, token, user, role, permissions }
export const login = async (employeeCode, password, rememberMe = false) => {
  const shouldRemember = Boolean(rememberMe);
  const cleanCode = String(employeeCode || '').trim().toLowerCase();

  if (!cleanCode || !password) {
    throw createLocalError('Employee code and password are required.', 400);
  }

  const users = readLocalCollection(USERS_STORAGE_KEY, usersSeed);
  const matchedUser = users.find(
    (u) => String(u.employeeCode || '').trim().toLowerCase() === cleanCode
  );

  if (!matchedUser || matchedUser.password !== password) {
    throw createLocalError('Invalid employee code or password.', 401);
  }

  if (String(matchedUser.status || 'Active').toLowerCase() !== 'active') {
    throw createLocalError(
      'Your account is currently inactive. Please contact an Administrator.',
      403
    );
  }

  const matchedRole = findRoleForUser(matchedUser);
  const token = encodeLocalToken({
    userId: matchedUser.userId ?? matchedUser.id,
    employeeCode: matchedUser.employeeCode,
    issuedAt: Date.now(),
  });

  saveToken(token, shouldRemember);

  const safeUser = stripPassword(matchedUser);
  const permissions = Array.isArray(matchedRole?.permissions)
    ? matchedRole.permissions
    : [];

  return {
    success: true,
    message: 'Login successful.',
    token,
    user: safeUser,
    role: matchedRole,
    permissions,
  };
};

// Local session lookup -> { success, user, role, permissions }
export const getMe = async () => {
  const token = getToken();

  if (!token) {
    throw createLocalError('Authentication token is missing.', 401);
  }

  const decoded = decodeLocalToken(token);
  if (!decoded?.userId && !decoded?.employeeCode) {
    throw createLocalError('Invalid or expired session token.', 401);
  }

  const users = readLocalCollection(USERS_STORAGE_KEY, usersSeed);
  const matchedUser = users.find(
    (u) =>
      (decoded.userId !== undefined &&
        String(u.userId ?? u.id) === String(decoded.userId)) ||
      (decoded.employeeCode &&
        String(u.employeeCode || '').toLowerCase() ===
          String(decoded.employeeCode).toLowerCase())
  );

  if (!matchedUser) {
    throw createLocalError('User account not found.', 401);
  }

  if (String(matchedUser.status || 'Active').toLowerCase() !== 'active') {
    throw createLocalError('Your account is currently inactive.', 403);
  }

  const matchedRole = findRoleForUser(matchedUser);
  const permissions = Array.isArray(matchedRole?.permissions)
    ? matchedRole.permissions
    : [];

  return {
    success: true,
    user: stripPassword(matchedUser),
    role: matchedRole,
    permissions,
  };
};

// Local logout -> clears token from both storages
export const logout = async () => {
  clearToken();
  return {
    success: true,
    message: 'Logged out successfully.',
  };
};

const getSession = () => ({
  isAuthenticated: Boolean(getToken()),
  user: null,
});

export const authService = {
  login,
  getMe,
  logout,
  getToken,
  saveToken,
  clearToken,
  getSession,
};

export default authService;
