import usersSeed from '../../data/users.json';
import rolesSeed from '../../data/roles.json';
import {
  ROLES_STORAGE_KEY,
  USERS_STORAGE_KEY,
  createLocalError,
  readLocalCollection,
  writeLocalCollection,
} from '../../utils/localDb';

export const USER_DEPARTMENTS = [
  'Administration',
  'Maintenance',
  'Production',
  'Tool Room',
  'Quality & Process',
  'Electrical & Controls',
];

export const initialUsers = usersSeed;

const DEFAULT_ROLES = Array.isArray(rolesSeed?.roles) ? rolesSeed.roles : [];

const stripPassword = (user) => {
  if (!user || typeof user !== 'object') return null;
  const safe = { ...user };
  delete safe.password;
  return safe;
};

const normalizeUser = (user) => {
  if (!user || typeof user !== 'object') return null;
  const safe = stripPassword(user);
  const userId = safe.userId ?? safe.id ?? safe._id ?? null;

  return {
    ...safe,
    userId,
    id: userId,
    employeeCode: safe.employeeCode ?? '',
    fullName: safe.fullName ?? '',
    email: safe.email ?? '',
    phoneNumber: safe.phoneNumber ?? '',
    department: safe.department ?? '',
    plant: safe.plant ?? '',
    roleId: safe.roleId ?? safe.role?.roleId ?? safe.role?.id ?? null,
    roleName: safe.roleName ?? safe.role?.roleName ?? safe.role?.name ?? '',
    status: safe.status ?? 'Active',
  };
};

const normalizeUserRole = (role) => {
  if (!role || typeof role !== 'object') return null;
  const roleId = role.roleId ?? role.id ?? role._id ?? null;
  const roleName = role.roleName ?? role.name ?? '';

  return {
    ...role,
    roleId,
    id: roleId,
    roleName,
    name: roleName,
  };
};

const resolveRoleName = (roleId, fallbackName = '') => {
  const roles = readLocalCollection(ROLES_STORAGE_KEY, DEFAULT_ROLES);
  const matched = roles.find(
    (r) => String(r.roleId ?? r.id) === String(roleId)
  );
  return matched ? matched.roleName ?? matched.name ?? fallbackName : fallbackName;
};

// Fetch all employees from localStorage with optional search & filter params
export const getUsers = async (params = {}) => {
  const rawUsers = readLocalCollection(USERS_STORAGE_KEY, usersSeed);
  const roles = readLocalCollection(ROLES_STORAGE_KEY, DEFAULT_ROLES);

  const enriched = rawUsers.map((u) => {
    const matchedRole = roles.find(
      (r) => String(r.roleId ?? r.id) === String(u.roleId)
    );
    return normalizeUser({
      ...u,
      roleName: matchedRole?.roleName ?? matchedRole?.name ?? u.roleName ?? '',
    });
  }).filter(Boolean);

  let filtered = enriched;

  if (params.search?.trim()) {
    const q = params.search.trim().toLowerCase();
    filtered = filtered.filter((u) =>
      [
        u.employeeCode,
        u.fullName,
        u.email,
        u.phoneNumber,
        u.department,
        u.plant,
        u.roleName,
      ]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q))
    );
  }

  if (params.role && params.role !== 'All Roles') {
    const targetRole = String(params.role).toLowerCase();
    filtered = filtered.filter(
      (u) => String(u.roleName || '').toLowerCase() === targetRole
    );
  }

  if (params.roleId) {
    filtered = filtered.filter(
      (u) => String(u.roleId) === String(params.roleId)
    );
  }

  if (params.status && params.status !== 'All Status') {
    filtered = filtered.filter(
      (u) => String(u.status).toLowerCase() === String(params.status).toLowerCase()
    );
  }

  if (params.page && params.limit) {
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.max(1, Number(params.limit) || 20);
    const start = (page - 1) * limit;
    filtered = filtered.slice(start, start + limit);
  }

  return filtered;
};

// Fetch single employee by userId
export const getUserById = async (id) => {
  const users = await getUsers();
  const matched = users.find((u) => String(u.userId) === String(id));
  if (!matched) {
    throw createLocalError(`User with ID ${id} not found.`, 404);
  }
  return matched;
};

// Fetch available roles
export const getUserRoles = async () => {
  const rawRoles = readLocalCollection(ROLES_STORAGE_KEY, DEFAULT_ROLES);
  return rawRoles.map(normalizeUserRole).filter(Boolean);
};

// Create a new employee
export const createUser = async (data = {}) => {
  const employeeCode = String(data.employeeCode || '').trim();
  const fullName = String(data.fullName || '').trim();

  if (!employeeCode || !fullName) {
    throw createLocalError('Employee code and full name are required.', 400);
  }

  const rawUsers = readLocalCollection(USERS_STORAGE_KEY, usersSeed);
  const duplicateCode = rawUsers.find(
    (u) => String(u.employeeCode || '').trim().toLowerCase() === employeeCode.toLowerCase()
  );
  if (duplicateCode) {
    throw createLocalError(`Employee code "${employeeCode}" already exists.`, 409);
  }

  const nextId =
    rawUsers.reduce((max, u) => Math.max(max, Number(u.userId ?? u.id) || 0), 0) + 1;
  const parsedRoleId = Number(data.roleId) || data.roleId || 3;
  const roleName = resolveRoleName(parsedRoleId, data.roleName || '');

  const newUser = {
    userId: nextId,
    employeeCode,
    fullName,
    email: String(data.email || '').trim(),
    phoneNumber: String(data.phoneNumber || '').trim(),
    department: String(data.department || '').trim(),
    plant: String(data.plant || '').trim(),
    roleId: parsedRoleId,
    roleName,
    status: data.status || 'Active',
    password: data.password || 'password123',
    createdAt: new Date().toISOString(),
  };

  writeLocalCollection(USERS_STORAGE_KEY, [...rawUsers, newUser]);

  return {
    success: true,
    message: `User "${fullName}" created successfully.`,
    user: normalizeUser(newUser),
  };
};

// Update employee profile, role, status, and optional password
export const updateUser = async (id, data = {}) => {
  const rawUsers = readLocalCollection(USERS_STORAGE_KEY, usersSeed);
  const idx = rawUsers.findIndex(
    (u) => String(u.userId ?? u.id) === String(id)
  );

  if (idx === -1) {
    throw createLocalError(`User with ID ${id} not found.`, 404);
  }

  const existing = rawUsers[idx];
  const nextRoleId =
    data.roleId !== undefined ? Number(data.roleId) || data.roleId : existing.roleId;
  const nextRoleName = resolveRoleName(nextRoleId, existing.roleName);

  const updatedUser = {
    ...existing,
    ...data,
    userId: existing.userId ?? existing.id,
    roleId: nextRoleId,
    roleName: nextRoleName,
    password: data.password ? data.password : existing.password,
  };

  const nextUsers = rawUsers.map((u, i) => (i === idx ? updatedUser : u));
  writeLocalCollection(USERS_STORAGE_KEY, nextUsers);

  return {
    success: true,
    message: 'User updated successfully.',
    user: normalizeUser(updatedUser),
  };
};

// Delete an employee
export const deleteUser = async (id) => {
  const rawUsers = readLocalCollection(USERS_STORAGE_KEY, usersSeed);
  const exists = rawUsers.some(
    (u) => String(u.userId ?? u.id) === String(id)
  );

  if (!exists) {
    throw createLocalError(`User with ID ${id} not found.`, 404);
  }

  const nextUsers = rawUsers.filter(
    (u) => String(u.userId ?? u.id) !== String(id)
  );
  writeLocalCollection(USERS_STORAGE_KEY, nextUsers);

  return {
    success: true,
    message: 'User deleted successfully.',
  };
};

// Activate or deactivate employee account
export const updateUserStatus = async (id, status) => {
  const rawUsers = readLocalCollection(USERS_STORAGE_KEY, usersSeed);
  const idx = rawUsers.findIndex(
    (u) => String(u.userId ?? u.id) === String(id)
  );

  if (idx === -1) {
    throw createLocalError(`User with ID ${id} not found.`, 404);
  }

  const updatedUser = {
    ...rawUsers[idx],
    status,
  };

  const nextUsers = rawUsers.map((u, i) => (i === idx ? updatedUser : u));
  writeLocalCollection(USERS_STORAGE_KEY, nextUsers);

  return {
    success: true,
    message: `User status updated to ${status}.`,
    user: normalizeUser(updatedUser),
  };
};

export const userService = {
  getUsers,
  getUserById,
  getUserRoles,
  createUser,
  updateUser,
  deleteUser,
  updateUserStatus,
};

export default userService;
