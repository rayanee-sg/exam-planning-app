-- Run after installing schema.sql.
USE examination_planning;

SELECT
    'base_tables' AS check_name,
    COUNT(*) AS actual_count,
    43 AS expected_count,
    IF(COUNT(*) = 43, 'OK', 'MISMATCH') AS result
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_TYPE = 'BASE TABLE'
UNION ALL
SELECT
    'triggers',
    COUNT(*),
    63,
    IF(COUNT(*) = 63, 'OK', 'MISMATCH')
FROM information_schema.TRIGGERS
WHERE TRIGGER_SCHEMA = DATABASE()
UNION ALL
SELECT
    'foreign_key_constraints',
    COUNT(*),
    64,
    IF(COUNT(*) = 64, 'OK', 'MISMATCH')
FROM information_schema.REFERENTIAL_CONSTRAINTS
WHERE CONSTRAINT_SCHEMA = DATABASE()
UNION ALL
SELECT
    'check_constraints',
    COUNT(*),
    27,
    IF(COUNT(*) = 27, 'OK', 'MISMATCH')
FROM information_schema.CHECK_CONSTRAINTS
WHERE CONSTRAINT_SCHEMA = DATABASE();

-- Show the actual trigger inventory.
SELECT
    EVENT_OBJECT_TABLE AS table_name,
    EVENT_MANIPULATION AS event_name,
    ACTION_TIMING AS timing,
    TRIGGER_NAME AS trigger_name
FROM information_schema.TRIGGERS
WHERE TRIGGER_SCHEMA = DATABASE()
ORDER BY EVENT_OBJECT_TABLE, EVENT_MANIPULATION, ACTION_TIMING, TRIGGER_NAME;

-- Show all foreign-key relationships, including their referenced tables.
SELECT
    TABLE_NAME,
    CONSTRAINT_NAME,
    REFERENCED_TABLE_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = DATABASE()
  AND REFERENCED_TABLE_NAME IS NOT NULL
ORDER BY TABLE_NAME, CONSTRAINT_NAME, ORDINAL_POSITION;
