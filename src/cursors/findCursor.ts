import { DocumentWithId, Filter, SortCriteria, Projection, SQLiteRow } from '../types.js';
import type { IDatabaseAdapter } from '../db.js';
import { applyProjectionToDocument } from '../utils/projection.js';

/**
 * Matches compiled clauses that invoke SQLite's json1 functions, which are the
 * ones that throw on malformed JSON. See `buildGuardedWhereClause`.
 */
const JSON1_FUNCTION_PATTERN = /\bjson_(?:extract|each)\s*\(/i;

/**
 * Safely parses JSON data with fallback mechanisms for malformed JSON.
 * @param jsonString The JSON string to parse
 * @param context Optional context for error messages and recovery
 * @returns The parsed object or a fallback object
 */
function safeJsonParse(jsonString: string, context?: string): unknown {
  if (!jsonString || typeof jsonString !== 'string') {
    console.warn(`Invalid JSON string${context ? ` in ${context}` : ''}: not a string or empty`);
    return {};
  }

  try {
    return JSON.parse(jsonString);
  } catch (error) {
    // Log the error for debugging
    console.error(
      `JSON parse error${context ? ` in ${context}` : ''}: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
    console.error(
      `Malformed JSON string: ${jsonString.substring(0, 500)}${jsonString.length > 500 ? '...' : ''}`
    );

    // Attempt to recover from common JSON corruption issues
    try {
      // Try to fix common escaping issues
      let fixedJson = jsonString;

      // Fix double-escaped quotes
      fixedJson = fixedJson.replace(/\\"/g, '"');

      // Fix improperly escaped backslashes
      fixedJson = fixedJson.replace(/\\\\/g, '\\');

      // Try parsing the fixed JSON
      const recovered = JSON.parse(fixedJson);
      console.warn(`Successfully recovered malformed JSON${context ? ` in ${context}` : ''}`);
      return recovered;
    } catch (recoveryError) {
      console.error(
        `JSON recovery failed${context ? ` in ${context}` : ''}: ${recoveryError instanceof Error ? recoveryError.message : 'Unknown error'}`
      );

      // Last resort: return an empty object with a special marker
      return {
        __mongoLiteCorrupted: true,
        __originalData: jsonString,
        __error: error instanceof Error ? error.message : 'Unknown JSON parse error',
      };
    }
  }
}

/**
 * Helper function to convert JavaScript values to SQLite-compatible values.
 * This ensures that boolean values are converted to 0/1 integers that SQLite can handle.
 * Date objects are converted to ISO strings for SQLite storage and comparison.
 * @param value The value to convert
 * @returns A SQLite-compatible value
 */
function toSQLiteValue(value: unknown): unknown {
  if (typeof value === 'boolean') {
    return value ? 1 : 0;
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  return value;
}

/**
 * Returns true for values that json_extract() returns as a nested JSON structure
 * (plain objects/arrays) rather than as an unwrapped scalar. Date instances are
 * scalars from SQLite's point of view (stored as ISO strings), not nested objects.
 */
function isPlainObjectOrArray(value: unknown): boolean {
  return typeof value === 'object' && value !== null && !(value instanceof Date);
}

/**
 * Builds a comparable value for a `json_extract(...) = ?` condition against an
 * array element. json_extract() unwraps scalar leaf values (strings, numbers,
 * booleans, ISO date strings) but returns nested objects/arrays as JSON text, so
 * only those need to be JSON-stringified for comparison.
 */
function toJsonExtractComparableValue(value: unknown): unknown {
  if (isPlainObjectOrArray(value)) {
    return JSON.stringify(value);
  }
  return toSQLiteValue(value);
}

/**
 * Helper function to recursively restore Date objects from JSON-parsed data.
 * Converts ISO date strings back to Date objects.
 * @param obj The object to process
 * @returns The object with Date strings converted back to Date objects
 */
function restoreDates(obj: unknown): unknown {
  if (obj === null || obj === undefined) {
    return obj;
  }

  if (typeof obj === 'string') {
    // Check if string is an ISO date string
    const isoDateRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/;
    if (isoDateRegex.test(obj)) {
      const date = new Date(obj);
      // Verify it's a valid date and the string represents the same date
      if (!isNaN(date.getTime()) && date.toISOString() === obj) {
        return date;
      }
    }
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => restoreDates(item));
  }

  if (typeof obj === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj)) {
      result[key] = restoreDates(value);
    }
    return result;
  }

  return obj;
}

/**
 * Represents a cursor for find operations, allowing chaining of limit, skip, and sort.
 */
export class FindCursor<T extends DocumentWithId> {
  private queryParts: {
    sql: string;
    params: unknown[];
  };
  private limitCount: number | null = null;
  private skipCount: number | null = null;
  private sortCriteria: SortCriteria<T> | null = null;
  private projectionFields: Projection<T> | null = null;
  private buffer: T[] | null = null;
  private bufferIndex = 0;

  constructor(
    private db: IDatabaseAdapter,
    private collectionName: string,
    private readonly filter: Filter<T>,
    private readonly options: { verbose?: boolean } = {}
  ) {
    this.queryParts = this.buildSelectQuery(filter);
  }

  private parseJsonPath(path: string): string {
    return `'$.${path.replace(/\./g, '.')}'`;
  }

  /**
   * Helper method to build $in and $nin conditions for both array and non-array fields
   */
  private buildArrayComparisonCondition(
    field: string,
    value: unknown[],
    operator: '$in' | '$nin',
    params: unknown[],
    elementPrefix: string = 'data'
  ): string {
    const jsonPath =
      elementPrefix === 'data'
        ? `json_extract(${elementPrefix}, ${this.parseJsonPath(field)})`
        : `json_extract(${elementPrefix}.value, '$.${field}')`;

    // For Date values, use simple comparison without json_each to avoid JSON serialization issues
    const hasDate = value.some((v) => v instanceof Date);
    if (hasDate) {
      const operator_symbol = operator === '$in' ? '=' : '!=';
      const joiner = operator === '$in' ? ' OR ' : ' AND ';
      const conditions = value.map(() => `${jsonPath} ${operator_symbol} ?`).join(joiner);
      params.push(...value.map((v) => toSQLiteValue(v)));

      if (operator === '$in') {
        return `(${conditions})`;
      } else {
        // For $nin with non-array fields, also include NULL
        return `(${jsonPath} IS NULL OR ${conditions})`;
      }
    }

    // For non-Date values, handle both array and non-array fields
    const arrayPath = this.parseJsonPath(field);
    const isArrayCheck = this.buildIsArrayCheck(elementPrefix, arrayPath);
    const eachArg = this.buildJsonEachArg(elementPrefix, arrayPath);
    const placeholders = value.map(() => '?').join(',');

    let arrayCondition: string;
    let nonArrayCondition: string;

    if (operator === '$in') {
      arrayCondition = `EXISTS (SELECT 1 FROM json_each(${eachArg}) WHERE json_each.value IN (${placeholders}))`;
      nonArrayCondition = `(${jsonPath} IN (${placeholders}))`;
    } else {
      // $nin
      arrayCondition = `NOT EXISTS (SELECT 1 FROM json_each(${eachArg}) WHERE json_each.value IN (${placeholders}))`;
      nonArrayCondition = `(${jsonPath} NOT IN (${placeholders}) OR ${jsonPath} IS NULL)`;
    }

    // Push parameters for both array and non-array conditions
    params.push(...value.map((v) => toSQLiteValue(v))); // for array condition
    params.push(...value.map((v) => toSQLiteValue(v))); // for non-array condition

    return `(
      (${isArrayCheck} AND ${arrayCondition}) OR
      (${this.buildIsNotArrayCheck(elementPrefix, arrayPath)} AND ${nonArrayCondition})
    )`;
  }

  /**
   * SQL testing whether the value at `arrayPath` is a JSON array.
   *
   * Uses `json_type`'s two-argument form. The one-argument form —
   * `json_type(json_extract(root, path))` — re-parses the *extracted value* as
   * JSON, which raises `malformed JSON` for any plain string field: for
   * `{"role":"admin"}` `json_extract` yields the bare text `admin`, and
   * `json_type('admin')` is not valid JSON. That made `$in`/`$nin`/`$all`/
   * `$elemMatch` throw on every non-array field, on healthy data.
   *
   * The two-argument form also classifies correctly where the one-argument form
   * lied: a string field holding `"[1,2]"` reported as `array` rather than `text`.
   */
  private buildIsArrayCheck(root: string, arrayPath: string): string {
    return `(json_valid(${root}) AND json_type(${root}, ${arrayPath}) = 'array')`;
  }

  /**
   * Negation of {@link buildIsArrayCheck} — but not just `!=`. When `arrayPath` doesn't exist
   * in the document, `json_type` returns SQL NULL, and `NULL != 'array'` is itself NULL (falsy),
   * not TRUE. That silently dropped missing-field documents from the "not array" branch of
   * $in/$nin/$all, even though they're exactly the case `IS NULL` handling downstream expects to
   * see. `IS NOT` treats NULL as distinct from 'array', so missing fields correctly count as
   * "not an array" here.
   */
  private buildIsNotArrayCheck(root: string, arrayPath: string): string {
    return `(json_valid(${root}) AND json_type(${root}, ${arrayPath}) IS NOT 'array')`;
  }

  /**
   * Builds a safe argument for `json_each(...)`.
   *
   * SQLite evaluates a table-valued function inside a correlated subquery even
   * when a preceding `AND` term (such as the is-array check) is false, so
   * guarding *outside* the call isn't enough — `json_each('admin')` still runs
   * and throws. The guard therefore has to live inside the argument: anything
   * that isn't a valid JSON array becomes an empty array, which yields no rows.
   */
  private buildJsonEachArg(root: string, arrayPath: string): string {
    return `CASE WHEN json_valid(${root}) AND json_type(${root}, ${arrayPath}) = 'array' THEN json_extract(${root}, ${arrayPath}) ELSE '[]' END`;
  }

  /**
   * Helper method to generate a comparison condition
   */
  private buildComparisonCondition(
    field: string,
    operator: string,
    value: unknown,
    params: unknown[],
    elementPrefix: string = 'data'
  ): string {
    // Handle _id specially as it's a column, not in the JSON
    if (field === '_id' && elementPrefix === 'data') {
      switch (operator) {
        case '$eq':
          params.push(toSQLiteValue(value));
          return '_id = ?';
        case '$ne':
          params.push(toSQLiteValue(value));
          return '_id <> ?';
        case '$in':
          if (Array.isArray(value) && value.length > 0) {
            // Convert each value to SQLite-compatible type
            params.push(...value.map((v) => toSQLiteValue(v)));
            return `_id IN (${value.map(() => '?').join(',')})`;
          }
          return '1=0'; // Empty array, nothing matches
        case '$nin':
          if (Array.isArray(value) && value.length > 0) {
            // Convert each value to SQLite-compatible type
            params.push(...value.map((v) => toSQLiteValue(v)));
            return `_id NOT IN (${value.map(() => '?').join(',')})`;
          }
          return '1=1'; // Empty array, everything matches
        default:
          // Handle other operators that might be applied to _id
          return '1=0'; // Unsupported operator for _id
      }
    }

    // For JSON fields
    const jsonPath =
      elementPrefix === 'data'
        ? `json_extract(${elementPrefix}, ${this.parseJsonPath(field)})`
        : `json_extract(${elementPrefix}.value, '$.${field}')`;

    switch (operator) {
      case '$eq':
        if (value === null) {
          return `${jsonPath} IS NULL`;
        }

        // Handle Date objects with exact equality
        if (value instanceof Date) {
          params.push(toSQLiteValue(value));
          return `${jsonPath} = ?`;
        }

        // Handle string matching for equality and array matching as par mongodb client
        params.push(toSQLiteValue(value));
        params.push(toSQLiteValue(value));
        return `(${jsonPath} = ? OR ${jsonPath} LIKE '%' || ? || '%')`; // For string matching
      case '$ne':
        if (value === null) {
          return `${jsonPath} IS NOT NULL`;
        }
        params.push(toSQLiteValue(value));
        // In MongoDB, $ne matches documents where the field doesn't exist OR has a different value
        // SQLite's NULL != ? returns NULL (falsy), so we need to explicitly include NULL
        return `(${jsonPath} IS NULL OR ${jsonPath} != ?)`;
      case '$gt':
        params.push(toSQLiteValue(value));
        return `${jsonPath} > ?`;
      case '$gte':
        params.push(toSQLiteValue(value));
        return `${jsonPath} >= ?`;
      case '$lt':
        params.push(toSQLiteValue(value));
        return `${jsonPath} < ?`;
      case '$lte':
        params.push(toSQLiteValue(value));
        return `${jsonPath} <= ?`;
      case '$exists':
        return value ? `${jsonPath} IS NOT NULL` : `${jsonPath} IS NULL`;
      case '$in':
        if (Array.isArray(value) && value.length > 0) {
          return this.buildArrayComparisonCondition(field, value, '$in', params, elementPrefix);
        }
        return '1=0'; // Empty array, nothing matches
      case '$nin':
        if (Array.isArray(value) && value.length > 0) {
          return this.buildArrayComparisonCondition(field, value, '$nin', params, elementPrefix);
        }
        return '1=1'; // Empty array, everything matches
      case '$options':
        // Consumed by $regex handling in buildWhereClause; treat standalone $options as unsupported
        return '1=0';
      case '$regex': {
        // When called from buildComparisonCondition directly (no $options context),
        // extract flags from a RegExp value if provided
        let src: string;
        let flags = '';
        if (value instanceof RegExp) {
          src = value.source;
          flags = value.flags;
        } else if (typeof value === 'string') {
          src = value;
        } else {
          return '1=0';
        }
        const textExpr = `CAST(${jsonPath} AS TEXT)`;
        if (flags) {
          params.push(src, flags);
          return `regexp_flags(?, ?, ${textExpr}) = 1`;
        } else {
          params.push(src);
          return `regexp(?, ${textExpr}) = 1`;
        }
      }
      case '$size':
        // Matches arrays with exactly N elements
        params.push(value);
        return `json_array_length(${jsonPath}) = ?`;
      case '$type': {
        // Map BSON type numbers/names to SQLite json_type() values
        const mapBsonType = (bsonType: unknown): string[] => {
          const typeMap: Record<string | number, string[]> = {
            1: ['real', 'integer'],
            2: ['text'],
            3: ['object'],
            4: ['array'],
            8: ['true', 'false'],
            9: ['text'],
            10: ['null'],
            16: ['integer'],
            18: ['integer'],
            double: ['real', 'integer'],
            string: ['text'],
            object: ['object'],
            array: ['array'],
            bool: ['true', 'false'],
            boolean: ['true', 'false'],
            date: ['text'],
            null: ['null'],
            int: ['integer'],
            long: ['integer'],
            number: ['real', 'integer'],
          };
          return typeMap[bsonType as string | number] ?? [];
        };
        const typeArgs = Array.isArray(value) ? value : [value];
        const allSqlTypes = typeArgs.flatMap((t) => mapBsonType(t));
        const uniqueTypes = [...new Set(allSqlTypes)];
        if (uniqueTypes.length === 0) return '1=0';
        // Use json_type(json, path) form which correctly identifies type of JSON values
        const typePath =
          elementPrefix === 'data'
            ? `json_type(${elementPrefix}, '$.${field}')`
            : `json_type(${elementPrefix}.value, '$.${field}')`;
        const typeConds = uniqueTypes.map(() => `${typePath} = ?`).join(' OR ');
        params.push(...uniqueTypes);
        return uniqueTypes.length === 1 ? `${typePath} = ?` : `(${typeConds})`;
      }
      case '$mod': {
        // Matches where field % divisor === remainder
        if (Array.isArray(value) && value.length === 2) {
          params.push(value[0], value[1]);
          return `(CAST(${jsonPath} AS INTEGER) % ? = ?)`;
        }
        return '1=0';
      }
      default:
        return '1=0'; // Unsupported operator
    }
  }

  /**
   * Builds a regex condition with optional flags from $options.
   */
  private buildRegexCondition(
    field: string,
    value: unknown,
    options: unknown,
    params: unknown[],
    elementPrefix: string = 'data'
  ): string {
    let src: string;
    let flags = typeof options === 'string' ? options : '';

    if (value instanceof RegExp) {
      src = value.source;
      flags = value.flags || flags;
    } else if (typeof value === 'string') {
      src = value;
    } else {
      return '1=0';
    }

    const jsonPath =
      elementPrefix === 'data'
        ? `json_extract(${elementPrefix}, ${this.parseJsonPath(field)})`
        : `json_extract(${elementPrefix}.value, '$.${field}')`;
    const textExpr = `CAST(${jsonPath} AS TEXT)`;

    if (flags) {
      params.push(src, flags);
      return `regexp_flags(?, ?, ${textExpr}) = 1`;
    } else {
      params.push(src);
      return `regexp(?, ${textExpr}) = 1`;
    }
  }

  /**
   * Builds a subquery for array operations like $all and $elemMatch
   */
  private buildArraySubquery(
    field: string,
    operator: string,
    value: unknown,
    params: unknown[]
  ): string {
    const arrayPath = this.parseJsonPath(field);
    const arrayTypeCheck = this.buildIsArrayCheck('data', arrayPath);
    const eachArg = this.buildJsonEachArg('data', arrayPath);

    if (operator === '$all') {
      if (Array.isArray(value) && value.length > 0) {
        const allConditions = value
          .map((item) => {
            if (
              typeof item === 'object' &&
              item !== null &&
              !Array.isArray(item) &&
              !(item instanceof Date)
            ) {
              // For object elements, we need to check if any array element matches all properties
              const objectConditions: string[] = [];
              for (const [key, val] of Object.entries(item)) {
                // For nested objects in arrays, we need to match the full object
                params.push(toJsonExtractComparableValue(val));
                objectConditions.push(`json_extract(json_each.value, '$.${key}') = ?`);
              }
              const condition = objectConditions.join(' AND ');
              return `EXISTS (SELECT 1 FROM json_each(${eachArg}) WHERE ${condition})`;
            } else {
              // For simple values, use direct comparison
              params.push(toSQLiteValue(item));
              return `EXISTS (SELECT 1 FROM json_each(${eachArg}) WHERE json_each.value = ?)`;
            }
          })
          .join(' AND ');
        return `(${arrayTypeCheck} AND ${allConditions})`;
      }
      return '1=0'; // Empty $all array, nothing matches
    } else if (operator === '$in') {
      // Handle $in with array values that may contain objects or scalars
      if (Array.isArray(value) && value.length > 0) {
        const hasObjects = value.some(
          (v) => typeof v === 'object' && v !== null && !Array.isArray(v) && !(v instanceof Date)
        );

        if (hasObjects) {
          // When $in has objects, match if any array element matches any of the objects
          const orConditions = value
            .map((item) => {
              if (
                typeof item === 'object' &&
                item !== null &&
                !Array.isArray(item) &&
                !(item instanceof Date)
              ) {
                // For object elements in $in, check if array element matches all properties
                const objectConditions: string[] = [];
                for (const [key, val] of Object.entries(item)) {
                  params.push(toJsonExtractComparableValue(val));
                  objectConditions.push(`json_extract(json_each.value, '$.${key}') = ?`);
                }
                const condition = objectConditions.join(' AND ');
                return `EXISTS (SELECT 1 FROM json_each(${eachArg}) WHERE ${condition})`;
              } else {
                // For scalar values
                params.push(toSQLiteValue(item));
                return `EXISTS (SELECT 1 FROM json_each(${eachArg}) WHERE json_each.value = ?)`;
              }
            })
            .join(' OR ');
          return `(${arrayTypeCheck} AND (${orConditions}))`;
        } else {
          // All scalar values - use the existing logic for scalar comparison
          return this.buildArrayComparisonCondition(field, value, '$in', params);
        }
      }
      return '1=0'; // Empty $in array, nothing matches
    } else if (operator === '$elemMatch') {
      let elemMatchSubquery = `EXISTS (
        SELECT 1 
        FROM json_each(${eachArg}) as array_elements 
        WHERE `;

      const valueKeys =
        typeof value === 'object' && value !== null && !Array.isArray(value)
          ? Object.keys(value)
          : [];
      if (valueKeys.length > 0 && valueKeys.every((k) => k.startsWith('$') && k !== '$and')) {
        // Scalar-element form: { $elemMatch: { $gt: 5, $lt: 10 } } / { $eq: 'x' }
        elemMatchSubquery += this.buildScalarElemMatchConditions(
          value as Record<string, unknown>,
          params
        );
      } else if (typeof value === 'object' && value !== null) {
        const conditions = this.buildObjectConditions(value, params, 'array_elements');
        elemMatchSubquery += conditions;
      } else {
        // Simple equality check for the entire element
        params.push(toSQLiteValue(value));
        elemMatchSubquery += `array_elements.value = ?`;
      }

      elemMatchSubquery += ')';
      return `${arrayTypeCheck} AND ${elemMatchSubquery}`;
    }

    return '1=0'; // Unsupported array operator
  }

  /**
   * Builds conditions for $elemMatch applied to arrays of scalars, where each operator
   * applies to the array element itself (`array_elements.value`).
   */
  private buildScalarElemMatchConditions(ops: Record<string, unknown>, params: unknown[]): string {
    const col = 'array_elements.value';
    const parts: string[] = [];
    for (const [op, v] of Object.entries(ops)) {
      switch (op) {
        case '$eq':
          params.push(toSQLiteValue(v));
          parts.push(`${col} = ?`);
          break;
        case '$ne':
          params.push(toSQLiteValue(v));
          parts.push(`${col} <> ?`);
          break;
        case '$gt':
        case '$gte':
        case '$lt':
        case '$lte': {
          const sqlOp = { $gt: '>', $gte: '>=', $lt: '<', $lte: '<=' }[op];
          params.push(toSQLiteValue(v));
          parts.push(`${col} ${sqlOp} ?`);
          break;
        }
        case '$in':
        case '$nin': {
          const list = Array.isArray(v) ? v : [];
          if (list.length === 0) {
            parts.push(op === '$in' ? '1=0' : '1=1');
          } else {
            params.push(...list.map((x) => toSQLiteValue(x)));
            parts.push(
              `${col} ${op === '$in' ? 'IN' : 'NOT IN'} (${list.map(() => '?').join(',')})`
            );
          }
          break;
        }
        default:
          throw new Error(`Unsupported operator ${op} inside $elemMatch on scalar array elements`);
      }
    }
    return parts.join(' AND ');
  }

  /**
   * Builds conditions for an object with potentially nested operators
   */
  private buildObjectConditions(
    obj: object,
    params: unknown[],
    elementPrefix: string = 'data'
  ): string {
    const conditions: string[] = [];

    for (const [key, value] of Object.entries(obj)) {
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        // Check if this is an operator object
        const operatorKeys = Object.keys(value);
        const isOperatorObject = operatorKeys.every((k) => k.startsWith('$'));

        if (isOperatorObject) {
          // This is an object with operators like { age: { $gt: 30 } }
          const opConditions = operatorKeys.map((op) =>
            this.buildComparisonCondition(key, op, value[op], params, elementPrefix)
          );
          conditions.push(`(${opConditions.join(' AND ')})`);
        } else {
          // This is a nested object, handle recursively
          // In this implementation, we'd need to handle dot notation
          // which might require more complex logic
          conditions.push('1=0'); // Placeholder for nested object handling
        }
      } else {
        // Simple equality
        conditions.push(this.buildComparisonCondition(key, '$eq', value, params, elementPrefix));
      }
    }

    return conditions.length > 0 ? conditions.join(' AND ') : '1=1';
  }

  /**
   * Builds the SQL condition(s) for a set of operators applied to one field, e.g.
   * `{ age: { $gt: 30, $lt: 50 } }`. Recurses for `$not`, so a negated operator set on the same
   * field (`{ age: { $not: { $gt: 30 } } }`) gets wrapped in `NOT (...)` rather than falling
   * through to buildComparisonCondition's unsupported-operator default.
   */
  private buildFieldOperatorConditions(
    field: string,
    ops: Record<string, unknown>,
    params: unknown[]
  ): string {
    const regexOptions = ops['$options'];
    return Object.entries(ops)
      .filter(([op]) => op !== '$options') // $options is consumed alongside $regex
      .map(([op, opValue]) => {
        if (op === '$not') {
          return `NOT (${this.buildFieldOperatorConditions(field, opValue as Record<string, unknown>, params)})`;
        }
        if (op === '$elemMatch' || op === '$all' || op === '$in') {
          // Check if $in has objects that need array subquery handling
          if (
            op === '$in' &&
            Array.isArray(opValue) &&
            opValue.some(
              (v) =>
                typeof v === 'object' && v !== null && !Array.isArray(v) && !(v instanceof Date)
            )
          ) {
            return this.buildArraySubquery(field, op, opValue, params);
          }
          if (op === '$elemMatch' || op === '$all') {
            return this.buildArraySubquery(field, op, opValue, params);
          }
        }
        if (op === '$regex') {
          return this.buildRegexCondition(field, opValue, regexOptions, params);
        }
        return this.buildComparisonCondition(field, op, opValue, params);
      })
      .join(' AND ');
  }

  private buildWhereClause(filter: Filter<T>, params: unknown[]): string {
    const conditions: string[] = [];

    for (const key of Object.keys(filter)) {
      const value = filter[key as keyof Filter<T>];

      // Fail loudly instead of ignoring the clause: dropping it would turn the
      // filter into "match everything", which `deleteMany` would then act on.
      if (key === '$where') {
        throw new Error('$where is not supported by MongoLite');
      }

      // Handle logical operators
      if (key === '$and' && filter.$and) {
        const andConditions = filter.$and
          .map((subFilter) => `(${this.buildWhereClause(subFilter, params)})`)
          .join(' AND ');
        conditions.push(`(${andConditions})`);
      } else if (key === '$or' && filter.$or) {
        const orConditions = filter.$or
          .map((subFilter) => `(${this.buildWhereClause(subFilter, params)})`)
          .join(' OR ');
        conditions.push(`(${orConditions})`);
      } else if (key === '$nor' && filter.$nor) {
        const norConditions = filter.$nor
          .map((subFilter) => `(${this.buildWhereClause(subFilter, params)})`)
          .join(' OR ');
        conditions.push(`NOT (${norConditions})`);
      } else if (key === '$not' && filter.$not) {
        // Create a nested filter with the $not contents
        const nestedFilter = {
          [Object.keys(filter.$not)[0]]: filter.$not[Object.keys(filter.$not)[0]],
        } as Filter<T>;
        const notClause = this.buildWhereClause(nestedFilter, params);
        conditions.push(`NOT (${notClause})`);
      }
      // Handle text search
      else if (key === '$text' && filter.$text) {
        const textSearch = filter.$text as import('../types.js').TextSearchOperator;
        const search = textSearch.$search;
        if (typeof search === 'string' && search.trim() !== '') {
          conditions.push(`data LIKE ?`);
          params.push(`%${search}%`); // Simple LIKE search
        } else {
          conditions.push('1=0'); // No valid search term, nothing matches
        }
      }
      // Handle field existence checks
      else if (key === '$exists' && filter.$exists) {
        const existsConditions = Object.entries(filter.$exists)
          .map(([field, exists]) => this.buildComparisonCondition(field, '$exists', exists, params))
          .join(' AND ');
        conditions.push(`(${existsConditions})`);
      }
      // Handle array operations
      else if ((key === '$all' || key === '$elemMatch') && filter[key]) {
        const arrayConditions = Object.entries(filter[key])
          .map(([field, value]) => this.buildArraySubquery(field, key, value, params))
          .join(' AND ');
        conditions.push(`(${arrayConditions})`);
      }
      // Handle regular field conditions
      else if (!key.startsWith('$')) {
        // It's a field path
        if (key === '_id') {
          if (typeof value === 'string') {
            conditions.push(this.buildComparisonCondition('_id', '$eq', value, params));
          } else if (typeof value === 'object' && value !== null) {
            // Handle operators on _id
            const opConditions = Object.entries(value)
              .map(([op, opValue]) => this.buildComparisonCondition('_id', op, opValue, params))
              .join(' AND ');
            conditions.push(`(${opConditions})`);
          }
        } else {
          // Regular field with JSON path
          if (value instanceof Date) {
            // Handle Date objects for simple equality
            const jsonPath = this.parseJsonPath(key);
            conditions.push(`json_extract(data, ${jsonPath}) = ?`);
            params.push(toSQLiteValue(value));
          } else if (value instanceof RegExp) {
            // Support bare RegExp values: { field: /pattern/i }
            conditions.push(this.buildRegexCondition(key, value, value.flags, params));
          } else if (typeof value === 'object' && value !== null) {
            // Check if any key is an operator
            const hasOperators = Object.keys(value).some((k) => k.startsWith('$'));

            if (hasOperators) {
              conditions.push(
                `(${this.buildFieldOperatorConditions(key, value as Record<string, unknown>, params)})`
              );
            } else {
              // This is an object equality check (exact match)
              const jsonPath = this.parseJsonPath(key);
              conditions.push(`json_extract(data, ${jsonPath}) = ?`);
              params.push(JSON.stringify(value));
            }
          } else {
            // Simple equality check
            conditions.push(this.buildComparisonCondition(key, '$eq', value, params));
          }
        }
      }
    }

    return conditions.length > 0 ? conditions.join(' AND ') : '1=1';
  }

  /**
   * Wraps a compiled WHERE clause so that a single corrupted row can't take out
   * every filtered query on the collection.
   *
   * SQLite's json1 functions (`json_extract`, `json_each`) raise
   * `SqliteError: malformed JSON` as soon as they evaluate a row whose `data`
   * column isn't valid JSON — including rows that would never have matched the
   * filter anyway. One bad document therefore fails *all* filtered reads against
   * that collection, not just the ones that would have returned it.
   *
   * Prefixing with `json_valid(data)` lets SQLite short-circuit those rows before
   * any json1 function touches them, so corruption degrades to "this document is
   * missing from results" rather than "this collection is unqueryable". Use
   * {@link MongoLiteCollection.findInvalidJson} to find and repair the offenders.
   *
   * Applied only at the top level, and only when json1 functions are genuinely
   * present, both deliberately:
   * - `$not`/`$nor` compile their sub-clauses into `NOT (...)`. A guard nested
   *   inside one would invert to `NOT (0 AND …)` — making corrupt rows *match* a
   *   negated filter.
   * - An empty filter compiles to `1=1`, touches no json1 function, and so can't
   *   throw. Leaving it unguarded keeps `deleteMany({})` able to purge corrupt
   *   rows, which is the escape hatch for cleaning them up.
   */
  private buildGuardedWhereClause(filter: Filter<T>, params: unknown[]): string {
    const whereClause = this.buildWhereClause(filter, params);

    if (!JSON1_FUNCTION_PATTERN.test(whereClause)) {
      return whereClause;
    }

    return `json_valid(data) AND (${whereClause})`;
  }

  private buildSelectQuery(filter: Filter<T>): { sql: string; params: unknown[] } {
    const params: unknown[] = [];
    const whereClause = this.buildGuardedWhereClause(filter, params);
    const sql = `SELECT _id, data FROM "${this.collectionName}" WHERE ${whereClause}`;

    if (this.options.verbose) {
      console.log(`Building SQL query for collection "${this.collectionName}"`);
      console.log(`Filter: ${JSON.stringify(filter)}`);
      console.log(`Where Clause: ${whereClause}`);
      console.log(`SQL Query: ${sql}`);
      console.log(`Parameters: ${JSON.stringify(params)}`);
    }
    return { sql, params };
  }

  /**
   * Specifies the maximum number of documents the cursor will return.
   * @param count The number of documents to limit to.
   * @returns The `FindCursor` instance for chaining.
   */
  public limit(count: number): this {
    if (count < 0) throw new Error('Limit must be a non-negative number.');
    this.limitCount = count;
    return this;
  }

  /**
   * Specifies the number of documents to skip.
   * @param count The number of documents to skip.
   * @returns The `FindCursor` instance for chaining.
   */
  public skip(count: number): this {
    if (count < 0) throw new Error('Skip must be a non-negative number.');
    this.skipCount = count;
    return this;
  }

  /**
   * Specifies the sorting order for the documents.
   * @param sortCriteria An object defining sort order (e.g., `{ age: -1, name: 1 }`).
   * @returns The `FindCursor` instance for chaining.
   */
  public sort(sortCriteria: SortCriteria<T>): this {
    this.sortCriteria = sortCriteria;
    return this;
  }

  /**
   * Specifies the fields to return (projection).
   * @param projection An object where keys are field names and values are 1 (include) or 0 (exclude).
   * `_id` is included by default unless explicitly excluded.
   * @returns The `FindCursor` instance for chaining.
   * @remarks When using projections, the returned documents may have undefined fields at runtime,
   * though the TypeScript type will still be `T`. Consumers should be aware that projected-out
   * fields will be undefined.
   */
  public project(projection: Projection<T>): this {
    this.projectionFields = projection;
    return this;
  }

  /**
   * Applies projection to a document, returning only the specified fields.
   * @param doc The full document to apply projection to
   * @returns The projected document. When a projection is applied, some fields may be undefined
   * at runtime despite the return type being `T`. This trade-off provides better developer
   * experience for the common case (no projection) while maintaining type compatibility.
   * @private
   */
  private applyProjection(doc: T): T {
    return applyProjectionToDocument(doc, this.projectionFields);
  }

  /**
   * Executes the query and returns all matching documents as an array.
   * @returns A promise that resolves to an array of documents.
   */
  public async toArray(): Promise<T[]> {
    const { sql: finalSql, params: finalParams } = this.toSQL();

    // Handle malformed json in the database
    const rows = await this.db.all<SQLiteRow>(finalSql, finalParams);
    return rows.map((row) => {
      const parsedData = safeJsonParse(row.data, `findCursor toArray for document ${row._id}`);
      const restoredData = restoreDates(parsedData) as Record<string, unknown>;
      const doc = { _id: row._id, ...restoredData } as T;
      return this.applyProjection(doc);
    });
  }

  /**
   * Loads the result set the first time iteration starts. Later calls to
   * `limit`, `skip`, `sort` or `project` do not affect a cursor that has
   * begun iterating.
   */
  private async ensureBuffer(): Promise<T[]> {
    if (this.buffer === null) {
      this.buffer = await this.toArray();
    }
    return this.buffer;
  }

  /**
   * Returns the next document, or `null` when the cursor is exhausted
   * (matching the MongoDB driver). The result set is read on the first call.
   */
  public async next(): Promise<T | null> {
    const buffer = await this.ensureBuffer();
    if (this.bufferIndex >= buffer.length) {
      return null;
    }
    return buffer[this.bufferIndex++];
  }

  /**
   * Resolves to `true` when `next()` would return a document.
   */
  public async hasNext(): Promise<boolean> {
    const buffer = await this.ensureBuffer();
    return this.bufferIndex < buffer.length;
  }

  /**
   * Supports `for await (const doc of cursor)`. Continues from the cursor's
   * current position, so documents already taken with `next()` are skipped.
   */
  public async *[Symbol.asyncIterator](): AsyncGenerator<T, void, undefined> {
    let doc = await this.next();
    while (doc !== null) {
      yield doc;
      doc = await this.next();
    }
  }

  /**
   * Returns the SQL this cursor will execute, along with its bound parameters.
   *
   * Useful for debugging and for tools that want to show how a MongoDB-style
   * filter was translated. Reflects any `sort`, `limit` and `skip` applied so
   * far; `project` is applied in JavaScript after the rows come back and so
   * does not appear here.
   */
  public toSQL(): { sql: string; params: unknown[] } {
    let finalSql = this.queryParts.sql;
    const finalParams = [...this.queryParts.params];

    if (this.sortCriteria) {
      const sortClauses = Object.entries(this.sortCriteria).map(([field, order]) => {
        if (field === '_id') {
          return `_id ${order === 1 ? 'ASC' : 'DESC'}`;
        }
        return `json_extract(data, ${this.parseJsonPath(field)}) ${order === 1 ? 'ASC' : 'DESC'}`;
      });
      if (sortClauses.length > 0) {
        finalSql += ` ORDER BY ${sortClauses.join(', ')}`;
      }
    }

    if (this.limitCount !== null) {
      finalSql += ` LIMIT ?`;
      finalParams.push(this.limitCount);
    }

    if (this.skipCount !== null) {
      if (this.limitCount === null) {
        // SQLite requires a LIMIT if OFFSET is used.
        // Use a very large number if no limit is specified.
        finalSql += ` LIMIT -1`; // Or a large number like 999999999
      }
      finalSql += ` OFFSET ?`;
      finalParams.push(this.skipCount);
    }

    return { sql: finalSql, params: finalParams };
  }

  /**
   *  Executes the query and returns the first matching document.
   *  @returns A promise that resolves to the first matching document or null if no matches are found.
   *  @throws Error if the query fails.
   */
  public async first(): Promise<T | null> {
    const results = await this.limit(1).toArray();
    return results.length > 0 ? results[0] : null;
  }

  /**
   * Executes the query and returns a count of matching documents.
   * @returns A promise that resolves to the count of matching documents.
   */
  public async count(): Promise<number> {
    const params: unknown[] = [];
    const whereClause = this.buildGuardedWhereClause(this.filter, params);
    const countSql = `SELECT COUNT(*) as count FROM "${this.collectionName}" WHERE ${whereClause}`;
    const result = await this.db.get<{ count: number }>(countSql, params);
    return result?.count ?? 0; // Return 0 if result is undefined
  }
}
