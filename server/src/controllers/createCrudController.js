function createHttpError(status, message) {
  const error = new Error(message);
  error.status = status;
  error.expose = true;
  return error;
}

function parsePaginationValue(value, defaultValue, name) {
  if (value === undefined) {
    return defaultValue;
  }

  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    throw createHttpError(400, `${name} must be a non-negative integer`);
  }

  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed)) {
    throw createHttpError(400, `${name} must be a safe integer`);
  }

  return parsed;
}

function assertBody(body) {
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    Object.getPrototypeOf(body) !== Object.prototype
  ) {
    throw createHttpError(400, "Request body must be a JSON object");
  }
}

function readPrimaryKey(request, primaryKey) {
  const values = {};

  for (const column of primaryKey) {
    const value =
      primaryKey.length === 1
        ? request.params[column] ?? request.params.id
        : request.params[column];

    if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
      throw createHttpError(400, `A valid ${column} is required`);
    }

    values[column] = value;
  }

  return primaryKey.length === 1 ? values[primaryKey[0]] : values;
}

function asyncHandler(handler) {
  return async (request, response, next) => {
    try {
      await handler(request, response);
    } catch (error) {
      if (error instanceof TypeError && !error.status) {
        error.status = 400;
        error.expose = true;
      }
      next(error);
    }
  };
}

export function createCrudController(service, { serialize = (record) => record } = {}) {
  const primaryKey = service.primaryKey;

  return {
    getAll: asyncHandler(async (request, response) => {
      const limit = parsePaginationValue(request.query.limit, 100, "limit");
      const offset = parsePaginationValue(request.query.offset, 0, "offset");
      if (limit > 100) {
        throw createHttpError(400, "limit must not exceed 100");
      }

      const records = await service.list({ limit, offset });
      response.json(records.map(serialize));
    }),

    getById: asyncHandler(async (request, response) => {
      const key = readPrimaryKey(request, primaryKey);
      const record = await service.getById(key);
      if (!record) {
        throw createHttpError(404, "Record not found");
      }

      response.json(serialize(record));
    }),

    create: asyncHandler(async (request, response) => {
      assertBody(request.body);
      const result = await service.create(request.body);
      const responseBody = { message: "Record created" };

      if (result.insertId !== undefined && result.insertId !== 0) {
        responseBody.id = result.insertId;
      }

      response.status(201).json(responseBody);
    }),

    update: asyncHandler(async (request, response) => {
      const key = readPrimaryKey(request, primaryKey);
      assertBody(request.body);
      await service.update(key, request.body);

      const record = await service.getById(key);
      if (!record) {
        throw createHttpError(404, "Record not found");
      }

      response.json(serialize(record));
    }),

    remove: asyncHandler(async (request, response) => {
      const key = readPrimaryKey(request, primaryKey);
      const result = await service.remove(key);
      if (result.affectedRows === 0) {
        throw createHttpError(404, "Record not found");
      }

      response.status(204).end();
    }),
  };
}
