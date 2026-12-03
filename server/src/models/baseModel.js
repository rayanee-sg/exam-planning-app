import { databasePool } from "../config/database.js";

const IDENTIFIER_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/;

function quoteIdentifier(identifier) {
  if (!IDENTIFIER_PATTERN.test(identifier)) {
    throw new TypeError(`Invalid SQL identifier: ${identifier}`);
  }

  return `\`${identifier}\``;
}

function getEntries(value, label) {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    (Object.getPrototypeOf(value) !== Object.prototype &&
      Object.getPrototypeOf(value) !== null)
  ) {
    throw new TypeError(`${label} must be an object`);
  }

  return Object.entries(value);
}

function assertRecord(record, label) {
  const entries = getEntries(record, label);
  if (entries.length === 0) {
    throw new TypeError(`${label} must not be empty`);
  }

  if (entries.some(([, value]) => value === undefined)) {
    throw new TypeError(`${label} must not contain undefined values`);
  }

  return entries;
}

function buildWhere(where) {
  const entries = getEntries(where, "where");
  const values = [];
  const clauses = entries.map(([column, value]) => {
    const identifier = quoteIdentifier(column);
    if (value === undefined) {
      throw new TypeError("where must not contain undefined values");
    }

    if (value === null) {
      return `${identifier} IS NULL`;
    }

    values.push(value);
    return `${identifier} = ?`;
  });

  return {
    sql: clauses.length ? ` WHERE ${clauses.join(" AND ")}` : "",
    values,
  };
}

export function createModel(
  tableName,
  primaryKey,
  { pool = databasePool, generatedColumns = [] } = {},
) {
  const table = quoteIdentifier(tableName);
  if (!Array.isArray(primaryKey) || primaryKey.length === 0) {
    throw new TypeError("primaryKey must be a non-empty array");
  }
  primaryKey.forEach(quoteIdentifier);
  const generated = new Set(generatedColumns);
  generatedColumns.forEach(quoteIdentifier);

  function getPrimaryKeyWhere(key) {
    let where;
    if (primaryKey.length === 1 && (key === null || typeof key !== "object")) {
      where = { [primaryKey[0]]: key };
    } else {
      where = key;
    }

    const entries = assertRecord(where, "primary key");
    const expectedColumns = new Set(primaryKey);
    if (
      entries.length !== primaryKey.length ||
      entries.some(([column]) => !expectedColumns.has(column))
    ) {
      throw new TypeError(`primary key must contain only: ${primaryKey.join(", ")}`);
    }

    if (entries.some(([, value]) => value === null)) {
      throw new TypeError("primary key values must not be null");
    }

    return where;
  }

  function assertWritableColumns(entries) {
    const generatedColumn = entries.find(([column]) => generated.has(column));
    if (generatedColumn) {
      throw new TypeError(`Cannot write generated column: ${generatedColumn[0]}`);
    }

    entries.forEach(([column]) => quoteIdentifier(column));
  }

  return {
    tableName,
    primaryKey: [...primaryKey],

    async findAll({ where = {}, limit = 100, offset = 0 } = {}) {
      if (!Number.isSafeInteger(limit) || limit < 0) {
        throw new TypeError("limit must be a non-negative safe integer");
      }
      if (!Number.isSafeInteger(offset) || offset < 0) {
        throw new TypeError("offset must be a non-negative safe integer");
      }

      const filter = buildWhere(where);
      const [rows] = await pool.execute(
        `SELECT * FROM ${table}${filter.sql} LIMIT ? OFFSET ?`,
        [...filter.values, limit, offset],
      );
      return rows;
    },

    async findByPrimaryKey(key) {
      const filter = buildWhere(getPrimaryKeyWhere(key));
      const [rows] = await pool.execute(
        `SELECT * FROM ${table}${filter.sql} LIMIT 1`,
        filter.values,
      );
      return rows[0] ?? null;
    },

    async create(data) {
      const entries = assertRecord(data, "data");
      assertWritableColumns(entries);
      const columns = entries.map(([column]) => quoteIdentifier(column));
      const placeholders = entries.map(() => "?").join(", ");
      const [result] = await pool.execute(
        `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${placeholders})`,
        entries.map(([, value]) => value),
      );
      return { insertId: result.insertId, affectedRows: result.affectedRows };
    },

    async updateByPrimaryKey(key, data) {
      const entries = assertRecord(data, "data");
      assertWritableColumns(entries);
      const updatedPrimaryKey = entries.find(([column]) => primaryKey.includes(column));
      if (updatedPrimaryKey) {
        throw new TypeError(`Cannot update primary key column: ${updatedPrimaryKey[0]}`);
      }

      const filter = buildWhere(getPrimaryKeyWhere(key));
      const assignments = entries
        .map(([column]) => `${quoteIdentifier(column)} = ?`)
        .join(", ");
      const [result] = await pool.execute(
        `UPDATE ${table} SET ${assignments}${filter.sql}`,
        [...entries.map(([, value]) => value), ...filter.values],
      );
      return { affectedRows: result.affectedRows, changedRows: result.changedRows };
    },

    async deleteByPrimaryKey(key) {
      const filter = buildWhere(getPrimaryKeyWhere(key));
      const [result] = await pool.execute(
        `DELETE FROM ${table}${filter.sql}`,
        filter.values,
      );
      return { affectedRows: result.affectedRows };
    },
  };
}
