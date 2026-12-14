import rolesSeed from '../../data/roles.json';
import usersSeed from '../../data/users.json';
import {
  PERMISSION_CATALOG_STORAGE_KEY,
  ROLES_STORAGE_KEY,
  USERS_STORAGE_KEY,
  createLocalError,
  readLocalCollection,
  writeLocalCollection,
} from '../../utils/localDb';

const DEFAULT_ROLES = Array.isArray(rolesSeed?.roles) ? rolesSeed.roles : [];
const DEFAULT_CATALOG = rolesSeed?.permissionCatalog || {
  totalPermissions: 0,
  modules: [],
};

// Normalize role payload while providing convenient display aliases
const normalizeRole = (role) => {
  if (!role || typeof role !== 'object') return null;

  const roleId = role.roleId ?? role.id ?? role._id ?? null;
  const roleName = role.roleName ?? role.name ?? '';

  return {
    ...role,
    roleId,
    id: roleId,
    roleName,
    name: roleName,
    description: role.description ?? '',
    isDefault: Boolean(role.isDefault),
    isProtected: Boolean(role.isProtected),
    userCount: Number.isFinite(Number(role.userCount)) ? Number(role.userCount) : 0,
    permissions: Array.isArray(role.permissions) ? role.permissions : [],
  };
};

// Normalize grouped permission catalog
const normalizePermissionModules = (modules) => {
  if (!Array.isArray(modules)) return [];

  return modules.map((mod) => ({
    id: mod.id ?? mod._id ?? mod.moduleId ?? mod.name,
    name: mod.name ?? mod.moduleName ?? '',
    permissions: Array.isArray(mod.permissions)
      ? mod.permissions.map((perm) => ({
          key: perm.key ?? perm.permissionKey ?? perm.id ?? '',
          label: perm.label ?? perm.name ?? perm.key ?? '',
          displayOrder: perm.displayOrder ?? 0,
        }))
      : [],
  }));
};

const attachUserCounts = (roles) => {
  const users = readLocalCollection(USERS_STORAGE_KEY, usersSeed);
  return roles.map((role) => {
    const roleIdStr = String(role.roleId ?? role.id);
    const userCount = users.filter(
      (u) => String(u.roleId ?? u.role?.roleId ?? u.role?.id) === roleIdStr
    ).length;
    return normalizeRole({ ...role, userCount });
  }).filter(Boolean);
};

// List all roles with permissions and assigned user counts
export const getRoles = async () => {
  const rawRoles = readLocalCollection(ROLES_STORAGE_KEY, DEFAULT_ROLES);
  return attachUserCounts(rawRoles);
};

// Fetch permission catalog
export const getPermissionCatalog = async () => {
  const payload = readLocalCollection(
    PERMISSION_CATALOG_STORAGE_KEY,
    DEFAULT_CATALOG
  );
  const rawModules = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.modules)
      ? payload.modules
      : Array.isArray(payload?.permissions)
        ? payload.permissions
        : [];

  const modules = normalizePermissionModules(rawModules);
  const totalPermissions = Number.isFinite(Number(payload?.totalPermissions))
    ? Number(payload.totalPermissions)
    : modules.reduce((sum, mod) => sum + mod.permissions.length, 0);

  return {
    totalPermissions,
    modules,
  };
};

// Fetch single role details with actual permissions
export const getRoleById = async (roleId) => {
  const roles = await getRoles();
  const matched = roles.find((r) => String(r.roleId) === String(roleId));
  if (!matched) {
    throw createLocalError(`Role with ID ${roleId} not found.`, 404);
  }
  return matched;
};

// Create a custom role
export const createRole = async ({ roleName, description, permissions }) => {
  const trimmedName = String(roleName || '').trim();
  if (!trimmedName) {
    throw createLocalError('Role name is required.', 400);
  }

  const rawRoles = readLocalCollection(ROLES_STORAGE_KEY, DEFAULT_ROLES);
  const duplicate = rawRoles.find(
    (r) => String(r.roleName ?? r.name ?? '').trim().toLowerCase() === trimmedName.toLowerCase()
  );
  if (duplicate) {
    throw createLocalError(`Role "${trimmedName}" already exists.`, 409);
  }

  const nextId =
    rawRoles.reduce((max, r) => Math.max(max, Number(r.roleId ?? r.id) || 0), 0) + 1;

  const newRole = {
    roleId: nextId,
    roleName: trimmedName,
    description: String(description || '').trim(),
    isDefault: false,
    isProtected: false,
    permissions: Array.isArray(permissions) ? [...new Set(permissions)] : [],
  };

  const nextRoles = [...rawRoles, newRole];
  writeLocalCollection(ROLES_STORAGE_KEY, nextRoles);

  return {
    success: true,
    message: `Role "${trimmedName}" created successfully.`,
    role: normalizeRole({ ...newRole, userCount: 0 }),
  };
};

// Update role description, permissions, and (for custom roles) name
export const updateRole = async (roleId, payload = {}) => {
  const rawRoles = readLocalCollection(ROLES_STORAGE_KEY, DEFAULT_ROLES);
  const idx = rawRoles.findIndex(
    (r) => String(r.roleId ?? r.id) === String(roleId)
  );

  if (idx === -1) {
    throw createLocalError(`Role with ID ${roleId} not found.`, 404);
  }

  const existing = rawRoles[idx];
  const nextName =
    payload.roleName !== undefined && !existing.isDefault && !existing.isProtected
      ? String(payload.roleName).trim()
      : existing.roleName ?? existing.name ?? '';

  if (!nextName) {
    throw createLocalError('Role name is required.', 400);
  }

  const duplicate = rawRoles.find(
    (r, i) =>
      i !== idx &&
      String(r.roleName ?? r.name ?? '').trim().toLowerCase() === nextName.toLowerCase()
  );
  if (duplicate) {
    throw createLocalError(`Role "${nextName}" already exists.`, 409);
  }

  const updatedRole = {
    ...existing,
    roleName: nextName,
    description:
      payload.description !== undefined
        ? String(payload.description).trim()
        : existing.description ?? '',
    permissions: Array.isArray(payload.permissions)
      ? [...new Set(payload.permissions)]
      : existing.permissions ?? [],
  };

  const nextRoles = rawRoles.map((r, i) => (i === idx ? updatedRole : r));
  writeLocalCollection(ROLES_STORAGE_KEY, nextRoles);

  // Keep user.roleName in sync if roleName changed
  if (nextName !== (existing.roleName ?? existing.name)) {
    const users = readLocalCollection(USERS_STORAGE_KEY, usersSeed);
    const updatedUsers = users.map((u) =>
      String(u.roleId) === String(roleId) ? { ...u, roleName: nextName } : u
    );
    writeLocalCollection(USERS_STORAGE_KEY, updatedUsers);
  }

  const users = readLocalCollection(USERS_STORAGE_KEY, usersSeed);
  const userCount = users.filter(
    (u) => String(u.roleId) === String(roleId)
  ).length;

  return {
    success: true,
    message: `Role "${nextName}" updated successfully.`,
    role: normalizeRole({ ...updatedRole, userCount }),
  };
};

// Delete an eligible custom role
export const deleteRole = async (roleId) => {
  const rawRoles = readLocalCollection(ROLES_STORAGE_KEY, DEFAULT_ROLES);
  const existing = rawRoles.find(
    (r) => String(r.roleId ?? r.id) === String(roleId)
  );

  if (!existing) {
    throw createLocalError(`Role with ID ${roleId} not found.`, 404);
  }

  if (existing.isProtected || existing.isDefault) {
    throw createLocalError('Default or protected system roles cannot be deleted.', 403);
  }

  const users = readLocalCollection(USERS_STORAGE_KEY, usersSeed);
  const assignedCount = users.filter(
    (u) => String(u.roleId) === String(roleId)
  ).length;

  if (assignedCount > 0) {
    throw createLocalError(
      `Cannot delete role "${existing.roleName}" because ${assignedCount} user(s) are assigned to it.`,
      400
    );
  }

  const nextRoles = rawRoles.filter(
    (r) => String(r.roleId ?? r.id) !== String(roleId)
  );
  writeLocalCollection(ROLES_STORAGE_KEY, nextRoles);

  return {
    success: true,
    message: `Role "${existing.roleName}" deleted successfully.`,
  };
};

export const roleService = {
  getRoles,
  getPermissionCatalog,
  getRoleById,
  createRole,
  updateRole,
  deleteRole,
};

export default roleService;
