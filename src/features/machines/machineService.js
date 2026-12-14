import * as XLSX from 'xlsx';
import machinesSeed from '../../data/machines.json';
import {
  MACHINES_STORAGE_KEY,
  createLocalError,
  readLocalCollection,
  writeLocalCollection,
} from '../../utils/localDb';

export { MACHINES_STORAGE_KEY };

export const EQUIPMENT_TYPES = [
  'Injection Moulding Machine',
  'Twin Loader',
  'Hot Air Dryer',
  'Mold Temperature Controller',
  'Robot',
  'Grinder',
  'Utilities',
  'Assembly',
];
export const MACHINE_STATUSES = ['Running', 'Under Breakdown', 'Under Scheduled PM', 'Idle'];

// ---------------------------------------------------------------------------
// Master register column definitions (API-ready).
// Different equipment sections of the client workbook have different columns,
// so each category declares which register fields apply to it. To support a new
// category later, add its name to EQUIPMENT_TYPES and an entry to CATEGORY_FIELDS.
// ---------------------------------------------------------------------------
export const REGISTER_COLUMNS = [
  { key: 'name', label: 'Machine Name' },
  { key: 'category', label: 'Category' },
  { key: 'model', label: 'Model' },
  { key: 'make', label: 'Make' },
  { key: 'type', label: 'Type' },
  { key: 'serialNo', label: 'Serial No' },
  { key: 'yearOfManufacture', label: 'Year of Manufacture' },
  { key: 'installationDate', label: 'Installation Date' },
  { key: 'maxLoad', label: 'Max Connected Load' },
];

const ALL_REGISTER_KEYS = REGISTER_COLUMNS.map((c) => c.key);
const WITHOUT_CATEGORY = ALL_REGISTER_KEYS.filter((k) => k !== 'category');

export const CATEGORY_FIELDS = {
  'Injection Moulding Machine': ALL_REGISTER_KEYS,
  'Twin Loader': WITHOUT_CATEGORY,
  'Hot Air Dryer': WITHOUT_CATEGORY,
  'Mold Temperature Controller': WITHOUT_CATEGORY,
  Robot: WITHOUT_CATEGORY,
  Grinder: WITHOUT_CATEGORY,
  Utilities: WITHOUT_CATEGORY,
  Assembly: WITHOUT_CATEGORY,
};

// Register columns to show for a category tab ('All' = every column; N/A cells show a dash)
export const getRegisterColumns = (equipmentType = 'All') => {
  const keys = CATEGORY_FIELDS[equipmentType];
  return keys ? REGISTER_COLUMNS.filter((c) => keys.includes(c.key)) : REGISTER_COLUMNS;
};

// ---------------------------------------------------------------------------
// MOCK DATA ONLY. These are fictional placeholder values, not client records.
// Master register fields are kept separate from operational fields
// (status, load, uptime, runningHours, lastMaintenance, lastUpdated).
// IMM-01..IMM-12 keep their IDs/names because other modules reference them.
// ---------------------------------------------------------------------------
export const initialMachines = machinesSeed;

export const normalizeMachine = (m) => {
  if (!m || typeof m !== 'object') return null;

  const id = m.MachineId ?? m.id ?? m.machineId ?? m.machine_id ?? m._id ?? '';
  return {
    ...m,
    id: String(id),
    sno: m.Sno ?? m.sno ?? null,
    name: m.MachineName ?? m.name ?? m.machineName ?? m.machine_name ?? '',
    equipmentType:
      m.MainMachine ??
      m.equipmentType ??
      m.equipment_type ??
      m.mainMachine ??
      m.main_machine ??
      m.mainMachineName ??
      m.main_machine_name ??
      '',
    category: m.Category ?? m.category ?? '',
    machineSrNo:
      m.MachineSrNo ??
      m.machineSrNo ??
      m.machine_sr_no ??
      m.srNo ??
      m.sr_no ??
      '',
    model: m.Model ?? m.model ?? '',
    make: m.Make ?? m.make ?? '',
    type: m.Type ?? m.type ?? '',
    serialNo: m.SerialNo ?? m.serialNo ?? m.serial_no ?? '',
    yearOfManufacture: String(
      m.YearOfManu ??
        m.yearOfManufacture ??
        m.year_of_manufacture ??
        m.year_of_manu ??
        m.yearOfManu ??
        ''
    ),
    installationDate:
      m.InstalLDate ?? m.installationDate ?? m.installation_date ?? '',
    maxLoad:
      m.MaxConnect ??
      m.maxLoad ??
      m.max_load ??
      m.maxConnectedLoad ??
      m.max_connected_load ??
      m.max_connect ??
      '',
    approxCost: m.ApproxCostInr ?? m.approxCost ?? m.approx_cost ?? '',
    line: m.line ?? '',
    status: m.status ?? 'Running',
    remarks: m.remarks ?? '',
    runningHours: m.runningHours ?? m.running_hours ?? '0 hrs',
    lastMaintenance: m.lastMaintenance ?? m.last_maintenance ?? '—',
    lastUpdated:
      m.UpdatedAt ??
      m.lastUpdated ??
      m.last_updated ??
      m.updatedAt ??
      m.updated_at ??
      '',
  };
};

export const machineProfiles = {
  'IMM-01': {
    id: 'IMM-01',
    name: 'Toshiba 180T Injection',
    line: 'Line A - Automotive',
    status: 'Running',
    runningHours: '1,420 hrs',
    cycleCounter: '148,920 shots',
    clampingForce: '180 Ton',
    screwDiameter: '45 mm',
    maxShotWeight: '310 g',
    motorRating: '37 kW Servo',
    cycleTime: '28.4 sec',
    oilTemp: '42.5 °C',
    availability: '96.4%',
    oee: '91.2%',
  },
  'IMM-02': {
    id: 'IMM-02',
    name: 'Sumitomo 220T High-Speed',
    line: 'Line A - Automotive',
    status: 'Under Scheduled PM',
    runningHours: '1,185 hrs',
    cycleCounter: '124,600 shots',
    clampingForce: '220 Ton',
    screwDiameter: '50 mm',
    maxShotWeight: '410 g',
    motorRating: '45 kW Electric',
    cycleTime: '24.0 sec',
    oilTemp: '38.0 °C',
    availability: '88.0%',
    oee: '85.5%',
  },
  'IMM-03': {
    id: 'IMM-03',
    name: 'Fanuc Roboshot 150T',
    line: 'Line A - Automotive',
    status: 'Running',
    runningHours: '1,640 hrs',
    cycleCounter: '192,400 shots',
    clampingForce: '150 Ton',
    screwDiameter: '40 mm',
    maxShotWeight: '240 g',
    motorRating: '30 kW All-Electric',
    cycleTime: '21.5 sec',
    oilTemp: '39.2 °C',
    availability: '97.8%',
    oee: '93.4%',
  },
  'IMM-04': {
    id: 'IMM-04',
    name: 'Toshiba 250T Servo',
    line: 'Line B - Interior Trim',
    status: 'Under Breakdown',
    runningHours: '980 hrs',
    cycleCounter: '94,110 shots',
    clampingForce: '250 Ton',
    screwDiameter: '55 mm',
    maxShotWeight: '540 g',
    motorRating: '48 kW Servo-Hydraulic',
    cycleTime: '32.0 sec',
    oilTemp: '46.8 °C',
    availability: '79.5%',
    oee: '76.8%',
  },
  'IMM-05': {
    id: 'IMM-05',
    name: 'Nissei 350T Precision',
    line: 'Line B - Interior Trim',
    status: 'Running',
    runningHours: '1,510 hrs',
    cycleCounter: '138,750 shots',
    clampingForce: '350 Ton',
    screwDiameter: '65 mm',
    maxShotWeight: '820 g',
    motorRating: '55 kW Hybrid',
    cycleTime: '35.2 sec',
    oilTemp: '41.0 °C',
    availability: '95.1%',
    oee: '90.0%',
  },
  'IMM-06': {
    id: 'IMM-06',
    name: 'JSW 450T Heavy Mold',
    line: 'Line C - Bumper Line',
    status: 'Running',
    runningHours: '1,890 hrs',
    cycleCounter: '165,300 shots',
    clampingForce: '450 Ton',
    screwDiameter: '75 mm',
    maxShotWeight: '1,250 g',
    motorRating: '75 kW Servo',
    cycleTime: '44.0 sec',
    oilTemp: '43.1 °C',
    availability: '94.8%',
    oee: '89.7%',
  },
  'IMM-07': {
    id: 'IMM-07',
    name: 'Engel 300T Duo',
    line: 'Line C - Bumper Line',
    status: 'Idle',
    runningHours: '760 hrs',
    cycleCounter: '72,400 shots',
    clampingForce: '300 Ton',
    screwDiameter: '60 mm',
    maxShotWeight: '700 g',
    motorRating: '52 kW Servo',
    cycleTime: '36.0 sec',
    oilTemp: '35.0 °C',
    availability: '84.2%',
    oee: '82.0%',
  },
  'IMM-08': {
    id: 'IMM-08',
    name: 'Sumitomo 180T Electric',
    line: 'Line D - Precision Gear',
    status: 'Under Breakdown',
    runningHours: '1,120 hrs',
    cycleCounter: '115,800 shots',
    clampingForce: '180 Ton',
    screwDiameter: '45 mm',
    maxShotWeight: '300 g',
    motorRating: '37 kW Electric',
    cycleTime: '23.0 sec',
    oilTemp: '44.0 °C',
    availability: '81.0%',
    oee: '78.4%',
  },
  'IMM-09': {
    id: 'IMM-09',
    cycleCounter: '98,300 shots',
    clampingForce: '100 Ton',
    screwDiameter: '32 mm',
    maxShotWeight: '150 g',
    motorRating: '22 kW All-Electric',
    cycleTime: '18.5 sec',
    oilTemp: '37.5 °C',
    availability: '90.3%',
    oee: '86.1%',
  },
  'IMM-10': {
    id: 'IMM-10',
    cycleCounter: '176,900 shots',
    clampingForce: '350 Ton',
    screwDiameter: '65 mm',
    maxShotWeight: '800 g',
    motorRating: '55 kW Hydraulic',
    cycleTime: '38.0 sec',
    oilTemp: '45.2 °C',
    availability: '93.6%',
    oee: '88.3%',
  },
  'IMM-11': {
    id: 'IMM-11',
    cycleCounter: '121,500 shots',
    clampingForce: '280 Ton',
    screwDiameter: '58 mm',
    maxShotWeight: '620 g',
    motorRating: '50 kW Hybrid',
    cycleTime: '31.0 sec',
    oilTemp: '40.4 °C',
    availability: '92.7%',
    oee: '88.0%',
  },
  'IMM-12': {
    id: 'IMM-12',
    cycleCounter: '66,200 shots',
    clampingForce: '500 Ton',
    screwDiameter: '80 mm',
    maxShotWeight: '1,500 g',
    motorRating: '90 kW Servo',
    cycleTime: '48.0 sec',
    oilTemp: '34.8 °C',
    availability: '81.5%',
    oee: '79.0%',
  },
};

// Type-specific specification fields shown on Machine Details for non-injection equipment
export const auxiliarySpecs = {
  'Twin Loader': [
    ['Loader Type', 'Twin hopper vacuum loader'],
    ['Conveying Capacity', '350 kg/hr'],
    ['Motor Rating', 'Vacuum blower motor'],
    ['Hopper Capacity', '7 L x 2'],
    ['Control', 'Microprocessor timer'],
  ],
  'Hot Air Dryer': [
    ['Dryer Type', 'Hopper hot air dryer'],
    ['Hopper Capacity', '50 – 600 kg'],
    ['Drying Temp Range', '60 – 180 °C'],
    ['Heater / Blower', 'Electric heater + centrifugal blower'],
    ['Control', 'PID temperature controller'],
  ],
};

export const machineMaintenanceHistory = [
  {
    id: 'MH-101',
    date: '12 Nov 2026',
    type: 'Monthly PM',
    description: 'Replaced hydraulic return line filter element & calibrated clamping pressure.',
    technician: 'Karan Mehta',
    status: 'Completed',
  },
  {
    id: 'MH-102',
    date: '04 Nov 2026',
    type: 'Weekly PM',
    description: 'Inspected toggle pins, automatic grease lubrication check & safety door interlocks.',
    technician: 'Deepak Patel',
    status: 'Completed',
  },
  {
    id: 'MH-103',
    date: '25 Oct 2026',
    type: 'Cycle-based PM',
    description: 'Completed 100,000-shot barrel heater band resistance & thermocouple verification.',
    technician: 'Rohan Sharma',
    status: 'Completed',
  },
  {
    id: 'MH-104',
    date: '14 Oct 2026',
    type: 'Corrective Repair',
    description: 'Replaced worn nozzle heater band and cleaned mold platen cooling channels.',
    technician: 'Suresh Nair',
    status: 'Completed',
  },
];

export const machineRecentBreakdowns = [
  {
    id: 'BD-2026-041',
    date: '20 Nov 2026, 10:15 AM',
    category: 'Hydraulic Pressure Drop',
    downtime: '2h 20m',
    technician: 'Suresh Nair',
    status: 'Under Repair',
  },
  {
    id: 'BD-2026-033',
    date: '08 Nov 2026, 02:15 PM',
    category: 'Heater Zone-2 Sensor Alarm',
    downtime: '1h 10m',
    technician: 'Vikram Singh',
    status: 'Resolved',
  },
  {
    id: 'BD-2026-024',
    date: '29 Oct 2026, 11:05 AM',
    category: 'Ejector Limit Switch Fault',
    downtime: '45m',
    technician: 'Amit Verma',
    status: 'Resolved',
  },
];

const toNullIfBlank = (val) => {
  if (val === undefined || val === null) return null;
  const trimmed = String(val).trim();
  return trimmed === '' ? null : trimmed;
};

const toIntOrNull = (val) => {
  const cleaned = toNullIfBlank(val);
  if (cleaned === null) return null;
  const num = Number(cleaned);
  return Number.isInteger(num) ? num : null;
};

const toFloatOrNull = (val) => {
  const cleaned = toNullIfBlank(val);
  if (cleaned === null) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
};

const buildMachinePayload = (payload = {}) => ({
  MainMachine: toNullIfBlank(payload.MainMachine ?? payload.equipmentType),
  Sno: toIntOrNull(payload.Sno ?? payload.sno),
  MachineName: toNullIfBlank(payload.MachineName ?? payload.name) || '',
  Category: toNullIfBlank(payload.Category ?? payload.category),
  MachineSrNo: toNullIfBlank(payload.MachineSrNo ?? payload.machineSrNo),
  Model: toNullIfBlank(payload.Model ?? payload.model),
  Make: toNullIfBlank(payload.Make ?? payload.make),
  Type: toNullIfBlank(payload.Type ?? payload.type),
  SerialNo: toNullIfBlank(payload.SerialNo ?? payload.serialNo),
  YearOfManu: toIntOrNull(payload.YearOfManu ?? payload.yearOfManufacture),
  InstalLDate: toNullIfBlank(payload.InstalLDate ?? payload.installationDate),
  MaxConnect: toNullIfBlank(payload.MaxConnect ?? payload.maxLoad),
  ApproxCostInr: toFloatOrNull(payload.ApproxCostInr ?? payload.approxCost),
});

const formatMachineTimestamp = () => {
  const now = new Date();
  return now.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

const getStoredMachines = () => {
  const raw = readLocalCollection(MACHINES_STORAGE_KEY, machinesSeed);
  return Array.isArray(raw) ? raw : [];
};

const saveStoredMachines = (machines) => {
  writeLocalCollection(MACHINES_STORAGE_KEY, machines);
};

const generateMachineId = (existingMachines, equipmentType = '') => {
  const prefixMap = {
    'Injection Moulding Machine': 'IMM',
    'Twin Loader': 'TL',
    'Hot Air Dryer': 'HAD',
    'Mold Temperature Controller': 'MTC',
    Robot: 'ROB',
    Grinder: 'GRD',
    Utilities: 'UTL',
    Assembly: 'ASM',
  };
  const prefix = prefixMap[equipmentType] || 'MCH';
  const existingIds = new Set(existingMachines.map((m) => String(m.id)));
  let counter = existingMachines.length + 1;
  while (existingIds.has(`${prefix}-${String(counter).padStart(2, '0')}`)) {
    counter += 1;
  }
  return `${prefix}-${String(counter).padStart(2, '0')}`;
};

const pickRowValue = (row, keys) => {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== null && String(row[key]).trim() !== '') {
      return String(row[key]).trim();
    }
  }
  const normalizedMap = Object.keys(row).reduce((acc, k) => {
    acc[k.trim().toLowerCase()] = row[k];
    return acc;
  }, {});
  for (const key of keys) {
    const found = normalizedMap[key.trim().toLowerCase()];
    if (found !== undefined && found !== null && String(found).trim() !== '') {
      return String(found).trim();
    }
  }
  return '';
};

// LocalStorage-backed methods for Machine Master
export const machineService = {
  async fetchMachines(params = {}) {
    const rawList = getStoredMachines();
    const allNormalized = rawList.map(normalizeMachine).filter(Boolean);

    const uniqueSorted = (arr) =>
      Array.from(new Set(arr.map((v) => String(v || '').trim()).filter(Boolean))).sort();

    const filters = {
      main_machines: uniqueSorted(allNormalized.map((m) => m.equipmentType)),
      categories: uniqueSorted(allNormalized.map((m) => m.category)),
      makes: uniqueSorted(allNormalized.map((m) => m.make)),
    };

    let filtered = allNormalized;

    const search = String(params.search || '').trim().toLowerCase();
    if (search) {
      filtered = filtered.filter((m) =>
        [
          m.id,
          m.name,
          m.equipmentType,
          m.category,
          m.model,
          m.make,
          m.type,
          m.serialNo,
          m.line,
          m.status,
        ]
          .filter(Boolean)
          .some((val) => String(val).toLowerCase().includes(search))
      );
    }

    const eqType = params.main_machine ?? params.equipmentType;
    if (eqType && eqType !== 'All') {
      filtered = filtered.filter(
        (m) => String(m.equipmentType).toLowerCase() === String(eqType).toLowerCase()
      );
    }

    if (params.category && params.category !== 'All') {
      filtered = filtered.filter(
        (m) => String(m.category).toLowerCase() === String(params.category).toLowerCase()
      );
    }

    if (params.make && params.make !== 'All') {
      filtered = filtered.filter(
        (m) => String(m.make).toLowerCase() === String(params.make).toLowerCase()
      );
    }

    if (params.status && params.status !== 'All') {
      filtered = filtered.filter(
        (m) => String(m.status).toLowerCase() === String(params.status).toLowerCase()
      );
    }

    const page = Math.max(1, Number(params.page) || 1);
    const pageSize = Math.max(1, Number(params.page_size ?? params.limit) || 500);
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const start = (page - 1) * pageSize;
    const paged = filtered.slice(start, start + pageSize);

    return {
      machines: paged,
      pagination: {
        total,
        page,
        page_size: pageSize,
        total_pages: totalPages,
      },
      filters,
    };
  },

  async fetchMachineById(id) {
    const rawList = getStoredMachines();
    const matched = rawList.find((m) => String(m.id ?? m.MachineId) === String(id));
    if (!matched) {
      throw createLocalError(`Machine "${id}" not found.`, 404);
    }
    return normalizeMachine(matched);
  },

  async createMachine(payload = {}) {
    const rawList = getStoredMachines();
    const mapped = buildMachinePayload(payload);
    const equipmentType = mapped.MainMachine || payload.equipmentType || 'Injection Moulding Machine';
    const id = payload.id ? String(payload.id).trim() : generateMachineId(rawList, equipmentType);

    const newRecord = {
      id,
      name: mapped.MachineName,
      equipmentType,
      category: mapped.Category || '',
      machineSrNo: mapped.MachineSrNo || '',
      sno: mapped.Sno,
      model: mapped.Model || '',
      make: mapped.Make || '',
      type: mapped.Type || '',
      serialNo: mapped.SerialNo || '',
      yearOfManufacture: mapped.YearOfManu ? String(mapped.YearOfManu) : '',
      installationDate: mapped.InstalLDate || '',
      maxLoad: mapped.MaxConnect || '',
      approxCost: mapped.ApproxCostInr !== null ? String(mapped.ApproxCostInr) : '',
      line: payload.line || 'Line A - Automotive',
      status: payload.status || 'Running',
      load: payload.load || '0%',
      uptime: payload.uptime || '100%',
      runningHours: payload.runningHours || '0 hrs',
      lastMaintenance: payload.lastMaintenance || '—',
      remarks: payload.remarks || '',
      lastUpdated: formatMachineTimestamp(),
    };

    saveStoredMachines([newRecord, ...rawList]);
    return normalizeMachine(newRecord);
  },

  async updateMachine(id, payload = {}) {
    const rawList = getStoredMachines();
    const idx = rawList.findIndex((m) => String(m.id ?? m.MachineId) === String(id));
    if (idx === -1) {
      throw createLocalError(`Machine "${id}" not found.`, 404);
    }

    const existing = rawList[idx];
    const mapped = buildMachinePayload(payload);

    const updatedRecord = {
      ...existing,
      name: mapped.MachineName || existing.name,
      equipmentType: mapped.MainMachine ?? existing.equipmentType,
      category: mapped.Category ?? existing.category,
      machineSrNo: mapped.MachineSrNo ?? existing.machineSrNo,
      sno: mapped.Sno ?? existing.sno,
      model: mapped.Model ?? existing.model,
      make: mapped.Make ?? existing.make,
      type: mapped.Type ?? existing.type,
      serialNo: mapped.SerialNo ?? existing.serialNo,
      yearOfManufacture:
        mapped.YearOfManu !== null ? String(mapped.YearOfManu) : existing.yearOfManufacture,
      installationDate: mapped.InstalLDate ?? existing.installationDate,
      maxLoad: mapped.MaxConnect ?? existing.maxLoad,
      approxCost:
        mapped.ApproxCostInr !== null ? String(mapped.ApproxCostInr) : existing.approxCost,
      line: payload.line !== undefined ? payload.line : existing.line,
      status: payload.status !== undefined ? payload.status : existing.status,
      remarks: payload.remarks !== undefined ? payload.remarks : existing.remarks,
      lastUpdated: formatMachineTimestamp(),
    };

    const nextList = rawList.map((m, i) => (i === idx ? updatedRecord : m));
    saveStoredMachines(nextList);
    return normalizeMachine(updatedRecord);
  },

  async updateMachineStatus(id, status) {
    const rawList = getStoredMachines();
    const idx = rawList.findIndex((m) => String(m.id ?? m.MachineId) === String(id));
    if (idx === -1) {
      throw createLocalError(`Machine "${id}" not found.`, 404);
    }

    const updatedRecord = {
      ...rawList[idx],
      status,
      lastUpdated: formatMachineTimestamp(),
    };

    const nextList = rawList.map((m, i) => (i === idx ? updatedRecord : m));
    saveStoredMachines(nextList);
    return normalizeMachine(updatedRecord);
  },

  async deactivateMachine(id) {
    const rawList = getStoredMachines();
    const exists = rawList.some((m) => String(m.id ?? m.MachineId) === String(id));
    if (!exists) {
      throw createLocalError(`Machine "${id}" not found.`, 404);
    }

    const nextList = rawList.filter((m) => String(m.id ?? m.MachineId) !== String(id));
    saveStoredMachines(nextList);
    return { id };
  },

  async uploadMachinesExcel(file, { sheetName, duplicateMode = 'skip' } = {}) {
    if (!file) {
      throw createLocalError('Please select an Excel file to import.', 400);
    }

    const buffer = await file.arrayBuffer();
    const wb = XLSX.read(buffer, { type: 'array' });
    const targetSheet =
      sheetName && wb.SheetNames.includes(sheetName)
        ? sheetName
        : wb.SheetNames[0];

    if (!targetSheet) {
      throw createLocalError('No worksheet found in the uploaded Excel file.', 400);
    }

    const ws = wb.Sheets[targetSheet];
    const rows = XLSX.utils.sheet_to_json(ws, { defval: '' });

    const result = await this.importMachines({
      sheetName: targetSheet,
      rows,
      duplicateMode,
    });

    return {
      success: true,
      message: `Imported ${result.inserted_count} machine(s) from "${targetSheet}".`,
      sheet_name: targetSheet,
      total_rows_parsed: rows.length,
      inserted_count: result.inserted_count,
      skipped_count: result.skipped_count,
      detected_main_machines: result.detected_main_machines,
      warnings: [],
      errors: [],
    };
  },

  async bulkDeleteMachines(machineIds = []) {
    const idSet = new Set(machineIds.map(String));
    const rawList = getStoredMachines();
    const nextList = rawList.filter((m) => !idSet.has(String(m.id ?? m.MachineId)));
    const deletedCount = rawList.length - nextList.length;
    saveStoredMachines(nextList);

    return {
      success: true,
      deleted_count: deletedCount,
      message: `${deletedCount} machine(s) deleted.`,
    };
  },

  async importMachines({ sheetName, rows = [], duplicateMode = 'skip' } = {}) {
    const rawList = getStoredMachines();
    const nextList = [...rawList];
    const detectedTypes = new Set();
    let insertedCount = 0;
    let skippedCount = 0;

    rows.forEach((row) => {
      const name = pickRowValue(row, [
        'MACHINE NAME',
        'MACHINE NAME ',
        'MachineName',
        'name',
        'Machine Name',
      ]);
      if (!name) {
        skippedCount += 1;
        return;
      }

      const equipmentType =
        pickRowValue(row, ['MainMachine', 'equipmentType', '_section', 'Equipment Type']) ||
        'Injection Moulding Machine';
      detectedTypes.add(equipmentType);

      const serialNo = pickRowValue(row, ['Serial No', 'SerialNo', 'serialNo']);
      const existingIdx = nextList.findIndex(
        (m) =>
          (serialNo && String(m.serialNo || '').toLowerCase() === serialNo.toLowerCase()) ||
          String(m.name || '').toLowerCase() === name.toLowerCase()
      );

      if (existingIdx !== -1 && duplicateMode === 'skip') {
        skippedCount += 1;
        return;
      }

      const record = {
        id:
          existingIdx !== -1
            ? nextList[existingIdx].id
            : generateMachineId(nextList, equipmentType),
        name,
        equipmentType,
        category: pickRowValue(row, ['CATEGORY', 'Category', 'category']),
        machineSrNo: pickRowValue(row, ['MACHINE SR NO', 'MachineSrNo', 'machineSrNo']),
        model: pickRowValue(row, ['MODEL', 'Model', 'model']),
        make: pickRowValue(row, ['MAKE', 'MAKE ', 'Make', 'make']),
        type: pickRowValue(row, ['TYPE', 'Type', 'type']),
        serialNo,
        yearOfManufacture: pickRowValue(row, ['YEAR OF MANU', 'YearOfManu', 'yearOfManufacture']),
        installationDate: pickRowValue(row, ['INSTALLATION DATE', 'INSTALLATION DATE ', 'InstalLDate', 'installationDate']),
        maxLoad: pickRowValue(row, ['MAX CONNECTED LOAD', 'MAX CONNECTED LOAD ', 'MaxConnect', 'maxLoad']),
        approxCost: pickRowValue(row, ['Approx cost (INR In Cr)', 'ApproxCostInr', 'approxCost']),
        line: pickRowValue(row, ['line', 'Line']) || 'Line A - Automotive',
        status: pickRowValue(row, ['status', 'Status']) || 'Running',
        load: '0%',
        uptime: '100%',
        runningHours: '0 hrs',
        lastMaintenance: '—',
        lastUpdated: formatMachineTimestamp(),
      };

      if (existingIdx !== -1) {
        nextList[existingIdx] = { ...nextList[existingIdx], ...record };
      } else {
        nextList.unshift(record);
      }
      insertedCount += 1;
    });

    saveStoredMachines(nextList);

    return {
      success: true,
      sheet_name: sheetName || '',
      inserted_count: insertedCount,
      skipped_count: skippedCount,
      detected_main_machines: Array.from(detectedTypes),
    };
  },

  getAll() {
    return getStoredMachines().map(normalizeMachine).filter(Boolean);
  },

  saveAll(machines) {
    saveStoredMachines(Array.isArray(machines) ? machines : []);
  },

  getProfileById(id) {
    return machineProfiles[id] || machineProfiles['IMM-01'];
  },

  getAllProfiles() {
    return machineProfiles;
  },
};

