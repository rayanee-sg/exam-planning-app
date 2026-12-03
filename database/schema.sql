-- ============================================================================
-- Examination Planning Platform
-- MySQL 8.0.16+ / InnoDB / utf8mb4
--
-- This file creates the logical schema described in DATABASE.md.
-- Intended for a clean database or re-execution of this exact schema revision.
-- CREATE TABLE IF NOT EXISTS does not migrate older table definitions.
-- created_at/updated_at timestamps are UTC. Examination DATE/TIME and
-- *_datetime_local availability values use the exam session's timezone_name
-- (university-local wall-clock time; default Africa/Algiers).
--
-- Important: structural integrity and planning-version lifecycle are guarded
-- by constraints/triggers. The backend must still run transactional conflict
-- checks and scheduling optimization; do not rely on triggers as a replacement
-- for the scheduling service.
-- ============================================================================

SET NAMES utf8mb4;
SET time_zone = '+00:00';

CREATE DATABASE IF NOT EXISTS examination_planning
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE examination_planning;

-- ============================================================================
-- 1. AUTHENTICATION AND AUTHORIZATION
-- ============================================================================

CREATE TABLE IF NOT EXISTS departments (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    name VARCHAR(150) NOT NULL,
    code VARCHAR(30) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_departments_code (code)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS users (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    email_verified_at DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_users_email (email),
    KEY idx_users_active (is_active)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS roles (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    name VARCHAR(80) NOT NULL,
    description VARCHAR(255) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_roles_name (name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS permissions (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    description VARCHAR(255) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_permissions_name (name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS programs (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    department_id BIGINT UNSIGNED NOT NULL,
    name VARCHAR(150) NOT NULL,
    code VARCHAR(30) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_programs_department_code (department_id, code),
    UNIQUE KEY uq_programs_id_department (id, department_id),
    CONSTRAINT fk_programs_department
      FOREIGN KEY (department_id) REFERENCES departments (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_roles (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id BIGINT UNSIGNED NOT NULL,
    role_id BIGINT UNSIGNED NOT NULL,
    department_id BIGINT UNSIGNED NULL,
    -- Department ID 0 is reserved to represent a global role assignment.
    scope_department_id BIGINT UNSIGNED
      GENERATED ALWAYS AS (IFNULL(department_id, 0)) STORED,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_user_roles_scope (user_id, role_id, scope_department_id),
    KEY idx_user_roles_role (role_id),
    KEY idx_user_roles_department (department_id),
    CONSTRAINT fk_user_roles_user
      FOREIGN KEY (user_id) REFERENCES users (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_user_roles_role
      FOREIGN KEY (role_id) REFERENCES roles (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_user_roles_department
      FOREIGN KEY (department_id) REFERENCES departments (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT chk_user_roles_reserved_scope
      CHECK (department_id IS NULL OR department_id <> 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS role_permissions (
    role_id BIGINT UNSIGNED NOT NULL,
    permission_id BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (role_id, permission_id),
    KEY idx_role_permissions_permission (permission_id),
    CONSTRAINT fk_role_permissions_role
      FOREIGN KEY (role_id) REFERENCES roles (id)
      ON UPDATE RESTRICT ON DELETE CASCADE,
    CONSTRAINT fk_role_permissions_permission
      FOREIGN KEY (permission_id) REFERENCES permissions (id)
      ON UPDATE RESTRICT ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================================
-- 2. ACADEMIC STRUCTURE
-- ============================================================================

CREATE TABLE IF NOT EXISTS academic_years (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    label VARCHAR(20) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_academic_years_label (label),
    CONSTRAINT chk_academic_years_dates CHECK (start_date < end_date)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `groups` (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    program_id BIGINT UNSIGNED NOT NULL,
    academic_year_id BIGINT UNSIGNED NOT NULL,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(30) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_groups_year_program_code (academic_year_id, program_id, code),
    UNIQUE KEY uq_groups_id_year (id, academic_year_id),
    UNIQUE KEY uq_groups_id_program_year (id, program_id, academic_year_id),
    KEY idx_groups_program (program_id),
    CONSTRAINT fk_groups_program
      FOREIGN KEY (program_id) REFERENCES programs (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_groups_academic_year
      FOREIGN KEY (academic_year_id) REFERENCES academic_years (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS students (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id BIGINT UNSIGNED NOT NULL,
    student_number VARCHAR(50) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_students_user (user_id),
    UNIQUE KEY uq_students_number (student_number),
    CONSTRAINT fk_students_user
      FOREIGN KEY (user_id) REFERENCES users (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS teachers (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id BIGINT UNSIGNED NOT NULL,
    employee_number VARCHAR(50) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_teachers_user (user_id),
    UNIQUE KEY uq_teachers_employee_number (employee_number),
    CONSTRAINT fk_teachers_user
      FOREIGN KEY (user_id) REFERENCES users (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS modules (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    program_id BIGINT UNSIGNED NOT NULL,
    code VARCHAR(30) NOT NULL,
    name VARCHAR(150) NOT NULL,
    semester VARCHAR(20) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_modules_program_code (program_id, code),
    UNIQUE KEY uq_modules_id_program (id, program_id),
    CONSTRAINT fk_modules_program
      FOREIGN KEY (program_id) REFERENCES programs (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS group_students (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    student_id BIGINT UNSIGNED NOT NULL,
    group_id BIGINT UNSIGNED NOT NULL,
    academic_year_id BIGINT UNSIGNED NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    -- One group per student per academic year.
    UNIQUE KEY uq_group_students_student_year (student_id, academic_year_id),
    UNIQUE KEY uq_group_students_membership (student_id, group_id, academic_year_id),
    KEY idx_group_students_group_year (group_id, academic_year_id),
    CONSTRAINT fk_group_students_student
      FOREIGN KEY (student_id) REFERENCES students (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_group_students_group_year
      FOREIGN KEY (group_id, academic_year_id)
      REFERENCES `groups` (id, academic_year_id)
      ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ============================================================================
-- 3. EXAMINATION SESSIONS, CALENDAR AND RULES
-- ============================================================================

CREATE TABLE IF NOT EXISTS exam_sessions (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    academic_year_id BIGINT UNSIGNED NOT NULL,
    name VARCHAR(150) NOT NULL,
    session_type ENUM('S1', 'S2', 'RESIT', 'OTHER') NOT NULL,
    timezone_name VARCHAR(64) NOT NULL DEFAULT 'Africa/Algiers',
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status ENUM('DRAFT', 'CONFIGURED', 'IN_PROGRESS', 'CLOSED') NOT NULL DEFAULT 'DRAFT',
    published_version_id BIGINT UNSIGNED NULL,
    created_by BIGINT UNSIGNED NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_exam_sessions_id_year (id, academic_year_id),
    KEY idx_exam_sessions_year_status (academic_year_id, status),
    CONSTRAINT fk_exam_sessions_academic_year
      FOREIGN KEY (academic_year_id) REFERENCES academic_years (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_exam_sessions_created_by
      FOREIGN KEY (created_by) REFERENCES users (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT chk_exam_sessions_dates CHECK (start_date <= end_date)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS session_working_days (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    exam_session_id BIGINT UNSIGNED NOT NULL,
    day_of_week TINYINT UNSIGNED NOT NULL COMMENT 'ISO weekday: Monday=1, Sunday=7',
    PRIMARY KEY (id),
    UNIQUE KEY uq_session_working_days (exam_session_id, day_of_week),
    CONSTRAINT fk_session_working_days_session
      FOREIGN KEY (exam_session_id) REFERENCES exam_sessions (id)
      ON UPDATE RESTRICT ON DELETE CASCADE,
    CONSTRAINT chk_session_working_days_day CHECK (day_of_week BETWEEN 1 AND 7)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS session_calendar_dates (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    exam_session_id BIGINT UNSIGNED NOT NULL,
    calendar_date DATE NOT NULL,
    is_exam_day BOOLEAN NOT NULL,
    reason VARCHAR(255) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_session_calendar_date (exam_session_id, calendar_date),
    CONSTRAINT fk_session_calendar_dates_session
      FOREIGN KEY (exam_session_id) REFERENCES exam_sessions (id)
      ON UPDATE RESTRICT ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS session_time_windows (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    exam_session_id BIGINT UNSIGNED NOT NULL,
    name VARCHAR(80) NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    PRIMARY KEY (id),
    KEY idx_session_time_windows_session (exam_session_id),
    CONSTRAINT fk_session_time_windows_session
      FOREIGN KEY (exam_session_id) REFERENCES exam_sessions (id)
      ON UPDATE RESTRICT ON DELETE CASCADE,
    CONSTRAINT chk_session_time_windows_times CHECK (start_time < end_time)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS session_rules (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    exam_session_id BIGINT UNSIGNED NOT NULL,
    rule_code VARCHAR(80) NOT NULL,
    value_type ENUM('INTEGER', 'BOOLEAN', 'TEXT') NOT NULL,
    integer_value BIGINT NULL,
    boolean_value BOOLEAN NULL,
    text_value VARCHAR(255) NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_session_rules_code (exam_session_id, rule_code),
    CONSTRAINT fk_session_rules_session
      FOREIGN KEY (exam_session_id) REFERENCES exam_sessions (id)
      ON UPDATE RESTRICT ON DELETE CASCADE,
    CONSTRAINT chk_session_rules_integer_nonnegative CHECK (integer_value IS NULL OR integer_value >= 0),
    CONSTRAINT chk_session_rules_typed_value CHECK (
      (value_type = 'INTEGER' AND integer_value IS NOT NULL AND boolean_value IS NULL AND text_value IS NULL)
      OR
      (value_type = 'BOOLEAN' AND integer_value IS NULL AND boolean_value IS NOT NULL AND text_value IS NULL)
      OR
      (value_type = 'TEXT' AND integer_value IS NULL AND boolean_value IS NULL AND text_value IS NOT NULL)
    )
) ENGINE=InnoDB;

-- ============================================================================
-- 4. ROOMS AND AVAILABILITY
-- ============================================================================

CREATE TABLE IF NOT EXISTS rooms (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    building VARCHAR(100) NOT NULL DEFAULT 'Unspecified',
    capacity INT UNSIGNED NOT NULL,
    room_type VARCHAR(50) NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_rooms_building_name (building, name),
    CONSTRAINT chk_rooms_capacity CHECK (capacity > 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS room_unavailabilities (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    room_id BIGINT UNSIGNED NOT NULL,
    start_datetime_local DATETIME NOT NULL COMMENT 'University local wall-clock time',
    end_datetime_local DATETIME NOT NULL COMMENT 'University local wall-clock time',
    reason VARCHAR(255) NULL,
    PRIMARY KEY (id),
    KEY idx_room_unavailability_period (room_id, start_datetime_local, end_datetime_local),
    CONSTRAINT fk_room_unavailabilities_room
      FOREIGN KEY (room_id) REFERENCES rooms (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT chk_room_unavailabilities_period CHECK (start_datetime_local < end_datetime_local)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS teacher_unavailabilities (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    teacher_id BIGINT UNSIGNED NOT NULL,
    start_datetime_local DATETIME NOT NULL COMMENT 'University local wall-clock time',
    end_datetime_local DATETIME NOT NULL COMMENT 'University local wall-clock time',
    reason VARCHAR(255) NULL,
    status ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_teacher_unavailability_period (teacher_id, start_datetime_local, end_datetime_local, status),
    CONSTRAINT fk_teacher_unavailabilities_teacher
      FOREIGN KEY (teacher_id) REFERENCES teachers (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT chk_teacher_unavailabilities_period CHECK (start_datetime_local < end_datetime_local)
) ENGINE=InnoDB;

-- ============================================================================
-- 5. EXAMS AND PARTICIPATING GROUPS
-- ============================================================================

-- This logical model associates each module/exam with one academic program.
-- If the university has cross-program shared modules, introduce a module_programs
-- bridge table and adapt the exam_groups composite relationships.
CREATE TABLE IF NOT EXISTS exams (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    exam_session_id BIGINT UNSIGNED NOT NULL,
    academic_year_id BIGINT UNSIGNED NOT NULL,
    program_id BIGINT UNSIGNED NOT NULL,
    module_id BIGINT UNSIGNED NOT NULL,
    duration_minutes SMALLINT UNSIGNED NOT NULL,
    exam_type VARCHAR(50) NULL,
    notes TEXT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_exams_id_year (id, academic_year_id),
    UNIQUE KEY uq_exams_id_program_year (id, program_id, academic_year_id),
    UNIQUE KEY uq_exams_id_session_year (id, exam_session_id, academic_year_id),
    UNIQUE KEY uq_exams_id_session_program_year (id, exam_session_id, program_id, academic_year_id),
    KEY idx_exams_session_module (exam_session_id, module_id),
    CONSTRAINT fk_exams_session_year
      FOREIGN KEY (exam_session_id, academic_year_id)
      REFERENCES exam_sessions (id, academic_year_id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_exams_module_program
      FOREIGN KEY (module_id, program_id)
      REFERENCES modules (id, program_id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT chk_exams_duration CHECK (duration_minutes > 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS exam_groups (
    exam_id BIGINT UNSIGNED NOT NULL,
    group_id BIGINT UNSIGNED NOT NULL,
    program_id BIGINT UNSIGNED NOT NULL,
    academic_year_id BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (exam_id, group_id),
    UNIQUE KEY uq_exam_groups_exam_year_group (exam_id, academic_year_id, group_id),
    UNIQUE KEY uq_exam_groups_exam_program_year_group (exam_id, program_id, academic_year_id, group_id),
    KEY idx_exam_groups_group_exam (group_id, exam_id),
    CONSTRAINT fk_exam_groups_exam_program_year
      FOREIGN KEY (exam_id, program_id, academic_year_id)
      REFERENCES exams (id, program_id, academic_year_id)
      ON UPDATE RESTRICT ON DELETE CASCADE,
    CONSTRAINT fk_exam_groups_group_program_year
      FOREIGN KEY (group_id, program_id, academic_year_id)
      REFERENCES `groups` (id, program_id, academic_year_id)
      ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ============================================================================
-- 6. PLANNING VERSIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS planning_versions (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    exam_session_id BIGINT UNSIGNED NOT NULL,
    version_number INT UNSIGNED NOT NULL,
    status ENUM('DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'DRAFT',
    published_session_id BIGINT UNSIGNED GENERATED ALWAYS AS (CASE WHEN status = 'PUBLISHED' THEN exam_session_id ELSE NULL END) STORED,
    created_by BIGINT UNSIGNED NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    submitted_at DATETIME NULL,
    published_at DATETIME NULL,
    notes TEXT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_planning_versions_session_number (exam_session_id, version_number),
    UNIQUE KEY uq_planning_versions_id_session (id, exam_session_id),
    UNIQUE KEY uq_planning_versions_one_published (published_session_id),
    KEY idx_planning_versions_status (exam_session_id, status),
    CONSTRAINT fk_planning_versions_session
      FOREIGN KEY (exam_session_id) REFERENCES exam_sessions (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_planning_versions_created_by
      FOREIGN KEY (created_by) REFERENCES users (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT chk_planning_versions_number CHECK (version_number > 0)
) ENGINE=InnoDB;

-- Add the circular reference only after planning_versions exists.
-- Conditional installation makes re-running this exact schema revision safe.
DROP PROCEDURE IF EXISTS add_published_version_fk_if_missing;
DELIMITER $$
CREATE PROCEDURE add_published_version_fk_if_missing()
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.REFERENTIAL_CONSTRAINTS
        WHERE CONSTRAINT_SCHEMA = DATABASE()
          AND TABLE_NAME = 'exam_sessions'
          AND CONSTRAINT_NAME = 'fk_exam_sessions_published_version'
    ) THEN
        ALTER TABLE exam_sessions
          ADD CONSTRAINT fk_exam_sessions_published_version
          FOREIGN KEY (published_version_id, id)
          REFERENCES planning_versions (id, exam_session_id)
          ON UPDATE RESTRICT ON DELETE RESTRICT;
    END IF;
END$$
DELIMITER ;
CALL add_published_version_fk_if_missing();
DROP PROCEDURE add_published_version_fk_if_missing;

CREATE TABLE IF NOT EXISTS planning_version_departments (
    planning_version_id BIGINT UNSIGNED NOT NULL,
    department_id BIGINT UNSIGNED NOT NULL,
    department_name_snapshot VARCHAR(150) NOT NULL,
    PRIMARY KEY (planning_version_id, department_id),
    CONSTRAINT fk_version_departments_version
      FOREIGN KEY (planning_version_id) REFERENCES planning_versions (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_version_departments_department
      FOREIGN KEY (department_id) REFERENCES departments (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS planning_version_rules (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    planning_version_id BIGINT UNSIGNED NOT NULL,
    rule_code VARCHAR(80) NOT NULL,
    value_type ENUM('INTEGER', 'BOOLEAN', 'TEXT') NOT NULL,
    integer_value BIGINT NULL,
    boolean_value BOOLEAN NULL,
    text_value VARCHAR(255) NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (id),
    UNIQUE KEY uq_planning_version_rules_code (planning_version_id, rule_code),
    CONSTRAINT fk_planning_version_rules_version
      FOREIGN KEY (planning_version_id) REFERENCES planning_versions (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT chk_planning_version_rules_nonnegative CHECK (integer_value IS NULL OR integer_value >= 0),
    CONSTRAINT chk_planning_version_rules_typed_value CHECK (
      (value_type = 'INTEGER' AND integer_value IS NOT NULL AND boolean_value IS NULL AND text_value IS NULL)
      OR
      (value_type = 'BOOLEAN' AND integer_value IS NULL AND boolean_value IS NOT NULL AND text_value IS NULL)
      OR
      (value_type = 'TEXT' AND integer_value IS NULL AND boolean_value IS NULL AND text_value IS NOT NULL)
    )
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS planning_version_invigilator_rules (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    planning_version_id BIGINT UNSIGNED NOT NULL,
    min_students INT UNSIGNED NOT NULL,
    max_students INT UNSIGNED NULL,
    required_invigilators SMALLINT UNSIGNED NOT NULL,
    PRIMARY KEY (id),
    KEY idx_version_invigilator_rules_range (planning_version_id, min_students, max_students),
    CONSTRAINT fk_version_invigilator_rules_version
      FOREIGN KEY (planning_version_id) REFERENCES planning_versions (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT chk_version_invigilator_rules_min CHECK (min_students > 0),
    CONSTRAINT chk_version_invigilator_rules_range CHECK (max_students IS NULL OR max_students >= min_students),
    CONSTRAINT chk_version_invigilator_rules_required CHECK (required_invigilators > 0)
) ENGINE=InnoDB;

-- ============================================================================
-- 7. EXAM SITTINGS AND SNAPSHOT PARTICIPANTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS exam_sittings (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    planning_version_id BIGINT UNSIGNED NOT NULL,
    exam_session_id BIGINT UNSIGNED NOT NULL,
    exam_id BIGINT UNSIGNED NOT NULL,
    program_id BIGINT UNSIGNED NOT NULL,
    academic_year_id BIGINT UNSIGNED NOT NULL,
    exam_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    module_code_snapshot VARCHAR(30) NOT NULL,
    module_name_snapshot VARCHAR(150) NOT NULL,
    duration_minutes_snapshot SMALLINT UNSIGNED NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_exam_sittings_version_exam (planning_version_id, exam_id),
    UNIQUE KEY uq_exam_sittings_id_exam_year (id, exam_id, academic_year_id),
    UNIQUE KEY uq_exam_sittings_id_exam_program_year (id, exam_id, program_id, academic_year_id),
    UNIQUE KEY uq_exam_sittings_id_version (id, planning_version_id),
    UNIQUE KEY uq_exam_sittings_id_year (id, academic_year_id),
    KEY idx_exam_sittings_version_date (planning_version_id, exam_date),
    CONSTRAINT fk_exam_sittings_version_session
      FOREIGN KEY (planning_version_id, exam_session_id)
      REFERENCES planning_versions (id, exam_session_id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_exam_sittings_exam_session_program_year
      FOREIGN KEY (exam_id, exam_session_id, program_id, academic_year_id)
      REFERENCES exams (id, exam_session_id, program_id, academic_year_id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT chk_exam_sittings_times CHECK (start_time < end_time),
    CONSTRAINT chk_exam_sittings_duration CHECK (duration_minutes_snapshot > 0),
    CONSTRAINT chk_exam_sittings_duration_matches_time CHECK (TIME_TO_SEC(TIMEDIFF(end_time, start_time)) = duration_minutes_snapshot * 60)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS exam_sitting_groups (
    exam_sitting_id BIGINT UNSIGNED NOT NULL,
    exam_id BIGINT UNSIGNED NOT NULL,
    program_id BIGINT UNSIGNED NOT NULL,
    academic_year_id BIGINT UNSIGNED NOT NULL,
    group_id BIGINT UNSIGNED NOT NULL,
    group_name_snapshot VARCHAR(100) NOT NULL,
    group_code_snapshot VARCHAR(30) NOT NULL,
    PRIMARY KEY (exam_sitting_id, group_id),
    UNIQUE KEY uq_exam_sitting_groups_version_scope (exam_sitting_id, academic_year_id, group_id),
    KEY idx_exam_sitting_groups_exam_group (exam_id, group_id),
    CONSTRAINT fk_exam_sitting_groups_sitting_exam_year
      FOREIGN KEY (exam_sitting_id, exam_id, program_id, academic_year_id)
      REFERENCES exam_sittings (id, exam_id, program_id, academic_year_id)
      ON UPDATE RESTRICT ON DELETE CASCADE,
    CONSTRAINT fk_exam_sitting_groups_exam_group
      FOREIGN KEY (exam_id, program_id, academic_year_id, group_id)
      REFERENCES exam_groups (exam_id, program_id, academic_year_id, group_id)
      ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS exam_sitting_students (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    exam_sitting_id BIGINT UNSIGNED NOT NULL,
    planning_version_id BIGINT UNSIGNED NOT NULL,
    academic_year_id BIGINT UNSIGNED NOT NULL,
    group_id BIGINT UNSIGNED NOT NULL,
    student_id BIGINT UNSIGNED NOT NULL,
    student_number_snapshot VARCHAR(50) NOT NULL,
    full_name_snapshot VARCHAR(200) NOT NULL,
    group_name_snapshot VARCHAR(100) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_exam_sitting_students_once (exam_sitting_id, student_id),
    UNIQUE KEY uq_exam_sitting_students_id_sitting (id, exam_sitting_id),
    UNIQUE KEY uq_exam_sitting_students_id_version (id, planning_version_id),
    KEY idx_exam_sitting_students_group (exam_sitting_id, group_id),
    CONSTRAINT fk_exam_sitting_students_sitting_version
      FOREIGN KEY (exam_sitting_id, planning_version_id)
      REFERENCES exam_sittings (id, planning_version_id)
      ON UPDATE RESTRICT ON DELETE CASCADE,
    CONSTRAINT fk_exam_sitting_students_sitting_group
      FOREIGN KEY (exam_sitting_id, academic_year_id, group_id)
      REFERENCES exam_sitting_groups (exam_sitting_id, academic_year_id, group_id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_exam_sitting_students_membership
      FOREIGN KEY (student_id, group_id, academic_year_id)
      REFERENCES group_students (student_id, group_id, academic_year_id)
      ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ============================================================================
-- 8. ROOM AND STUDENT ALLOCATION
-- ============================================================================

CREATE TABLE IF NOT EXISTS sitting_rooms (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    exam_sitting_id BIGINT UNSIGNED NOT NULL,
    planning_version_id BIGINT UNSIGNED NOT NULL,
    room_id BIGINT UNSIGNED NOT NULL,
    room_name_snapshot VARCHAR(100) NOT NULL,
    room_capacity_snapshot INT UNSIGNED NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_sitting_rooms_sitting_room (exam_sitting_id, room_id),
    UNIQUE KEY uq_sitting_rooms_id_sitting (id, exam_sitting_id),
    UNIQUE KEY uq_sitting_rooms_id_version (id, planning_version_id),
    UNIQUE KEY uq_sitting_rooms_id_sitting_version (id, exam_sitting_id, planning_version_id),
    KEY idx_sitting_rooms_room (room_id),
    CONSTRAINT fk_sitting_rooms_sitting_version
      FOREIGN KEY (exam_sitting_id, planning_version_id)
      REFERENCES exam_sittings (id, planning_version_id)
      ON UPDATE RESTRICT ON DELETE CASCADE,
    CONSTRAINT fk_sitting_rooms_room
      FOREIGN KEY (room_id) REFERENCES rooms (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT chk_sitting_rooms_capacity CHECK (room_capacity_snapshot > 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS student_room_assignments (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    exam_sitting_id BIGINT UNSIGNED NOT NULL,
    exam_sitting_student_id BIGINT UNSIGNED NOT NULL,
    sitting_room_id BIGINT UNSIGNED NOT NULL,
    seat_number VARCHAR(30) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_student_room_assignment_student (exam_sitting_student_id),
    UNIQUE KEY uq_student_room_assignment_seat (sitting_room_id, seat_number),
    KEY idx_student_room_assignments_room (sitting_room_id),
    CONSTRAINT fk_student_room_assignments_student_sitting
      FOREIGN KEY (exam_sitting_student_id, exam_sitting_id)
      REFERENCES exam_sitting_students (id, exam_sitting_id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_student_room_assignments_room_sitting
      FOREIGN KEY (sitting_room_id, exam_sitting_id)
      REFERENCES sitting_rooms (id, exam_sitting_id)
      ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ============================================================================
-- 9. INVIGILATOR REQUIREMENTS AND ASSIGNMENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS invigilator_requirement_rules (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    exam_session_id BIGINT UNSIGNED NOT NULL,
    min_students INT UNSIGNED NOT NULL,
    max_students INT UNSIGNED NULL,
    required_invigilators SMALLINT UNSIGNED NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_invigilator_rules_session_range (exam_session_id, min_students, max_students),
    CONSTRAINT fk_invigilator_rules_session
      FOREIGN KEY (exam_session_id) REFERENCES exam_sessions (id)
      ON UPDATE RESTRICT ON DELETE CASCADE,
    CONSTRAINT chk_invigilator_rules_min CHECK (min_students > 0),
    CONSTRAINT chk_invigilator_rules_range
      CHECK (max_students IS NULL OR max_students >= min_students),
    CONSTRAINT chk_invigilator_rules_required
      CHECK (required_invigilators > 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS invigilator_assignments (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    exam_sitting_id BIGINT UNSIGNED NOT NULL,
    planning_version_id BIGINT UNSIGNED NOT NULL,
    sitting_room_id BIGINT UNSIGNED NOT NULL,
    teacher_id BIGINT UNSIGNED NOT NULL,
    teacher_name_snapshot VARCHAR(200) NOT NULL,
    employee_number_snapshot VARCHAR(50) NULL,
    assignment_role VARCHAR(50) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_invigilator_assignments_sitting_teacher (exam_sitting_id, teacher_id),
    UNIQUE KEY uq_invigilator_assignments_id_version (id, planning_version_id),
    KEY idx_invigilator_assignments_teacher (teacher_id, exam_sitting_id),
    KEY idx_invigilator_assignments_room (sitting_room_id),
    CONSTRAINT fk_invigilator_assignments_sitting_version
      FOREIGN KEY (exam_sitting_id, planning_version_id)
      REFERENCES exam_sittings (id, planning_version_id)
      ON UPDATE RESTRICT ON DELETE CASCADE,
    CONSTRAINT fk_invigilator_assignments_room_sitting_version
      FOREIGN KEY (sitting_room_id, exam_sitting_id, planning_version_id)
      REFERENCES sitting_rooms (id, exam_sitting_id, planning_version_id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_invigilator_assignments_teacher
      FOREIGN KEY (teacher_id) REFERENCES teachers (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ============================================================================
-- 10. DEPARTMENT APPROVALS
-- ============================================================================

CREATE TABLE IF NOT EXISTS planning_approvals (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    planning_version_id BIGINT UNSIGNED NOT NULL,
    department_id BIGINT UNSIGNED NOT NULL,
    reviewed_by BIGINT UNSIGNED NULL,
    status ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    comment TEXT NULL,
    reviewed_at DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_planning_approvals_version_department (planning_version_id, department_id),
    CONSTRAINT fk_planning_approvals_required_department
      FOREIGN KEY (planning_version_id, department_id)
      REFERENCES planning_version_departments (planning_version_id, department_id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_planning_approvals_reviewer
      FOREIGN KEY (reviewed_by) REFERENCES users (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT chk_planning_approvals_rejection_comment
      CHECK (status <> 'REJECTED' OR (comment IS NOT NULL AND CHAR_LENGTH(TRIM(comment)) > 0)),
    CONSTRAINT chk_planning_approvals_review_metadata CHECK (
      (status = 'PENDING' AND reviewed_by IS NULL AND reviewed_at IS NULL)
      OR
      (status IN ('APPROVED', 'REJECTED') AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)
    )
) ENGINE=InnoDB;

-- ============================================================================
-- 11. GENERATED DOCUMENTS AND CONVOCATIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS generated_documents (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    planning_version_id BIGINT UNSIGNED NOT NULL,
    document_type VARCHAR(60) NOT NULL,
    format ENUM('PDF', 'XLSX') NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    storage_path VARCHAR(500) NOT NULL,
    checksum VARCHAR(128) NULL,
    mime_type VARCHAR(100) NOT NULL,
    status ENUM('PENDING', 'GENERATED', 'FAILED') NOT NULL DEFAULT 'PENDING',
    generated_by BIGINT UNSIGNED NOT NULL,
    generated_at DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_generated_documents_id_version (id, planning_version_id),
    KEY idx_generated_documents_version_type (planning_version_id, document_type),
    CONSTRAINT fk_generated_documents_version
      FOREIGN KEY (planning_version_id) REFERENCES planning_versions (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_generated_documents_generator
      FOREIGN KEY (generated_by) REFERENCES users (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS generated_document_rooms (
    generated_document_id BIGINT UNSIGNED NOT NULL,
    sitting_room_id BIGINT UNSIGNED NOT NULL,
    planning_version_id BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (generated_document_id, sitting_room_id),
    KEY idx_generated_document_rooms_room_version (sitting_room_id, planning_version_id),
    CONSTRAINT fk_generated_document_rooms_document_version
      FOREIGN KEY (generated_document_id, planning_version_id)
      REFERENCES generated_documents (id, planning_version_id)
      ON UPDATE RESTRICT ON DELETE CASCADE,
    CONSTRAINT fk_generated_document_rooms_room_version
      FOREIGN KEY (sitting_room_id, planning_version_id)
      REFERENCES sitting_rooms (id, planning_version_id)
      ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS convocations (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    exam_sitting_student_id BIGINT UNSIGNED NOT NULL,
    planning_version_id BIGINT UNSIGNED NOT NULL,
    generated_document_id BIGINT UNSIGNED NULL,
    status ENUM('GENERATED', 'SENT', 'CANCELLED') NOT NULL DEFAULT 'GENERATED',
    generated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    sent_at DATETIME NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_convocations_participant (exam_sitting_student_id),
    KEY idx_convocations_version (planning_version_id),
    CONSTRAINT fk_convocations_participant_version
      FOREIGN KEY (exam_sitting_student_id, planning_version_id)
      REFERENCES exam_sitting_students (id, planning_version_id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_convocations_document_version
      FOREIGN KEY (generated_document_id, planning_version_id)
      REFERENCES generated_documents (id, planning_version_id)
      ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS invigilator_convocations (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    invigilator_assignment_id BIGINT UNSIGNED NOT NULL,
    planning_version_id BIGINT UNSIGNED NOT NULL,
    generated_document_id BIGINT UNSIGNED NULL,
    status ENUM('GENERATED', 'SENT', 'CANCELLED') NOT NULL DEFAULT 'GENERATED',
    generated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    sent_at DATETIME NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_invigilator_convocations_assignment (invigilator_assignment_id),
    KEY idx_invigilator_convocations_version (planning_version_id),
    CONSTRAINT fk_invigilator_convocations_assignment_version
      FOREIGN KEY (invigilator_assignment_id, planning_version_id)
      REFERENCES invigilator_assignments (id, planning_version_id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_invigilator_convocations_document_version
      FOREIGN KEY (generated_document_id, planning_version_id)
      REFERENCES generated_documents (id, planning_version_id)
      ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ============================================================================
-- 12. ATTENDANCE
-- ============================================================================

CREATE TABLE IF NOT EXISTS attendance_records (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    exam_sitting_student_id BIGINT UNSIGNED NOT NULL,
    recorded_by BIGINT UNSIGNED NOT NULL,
    status ENUM('PRESENT', 'ABSENT', 'LATE') NOT NULL,
    recorded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    notes VARCHAR(255) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_attendance_participant (exam_sitting_student_id),
    CONSTRAINT fk_attendance_participant
      FOREIGN KEY (exam_sitting_student_id) REFERENCES exam_sitting_students (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_attendance_recorded_by
      FOREIGN KEY (recorded_by) REFERENCES users (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ============================================================================
-- 13. CONFLICTS, GENERATION RUNS AND AUDIT HISTORY
-- ============================================================================

CREATE TABLE IF NOT EXISTS planning_conflicts (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    planning_version_id BIGINT UNSIGNED NOT NULL,
    rule_code VARCHAR(100) NOT NULL,
    severity ENUM('ERROR', 'WARNING', 'INFO') NOT NULL,
    entity_type VARCHAR(60) NOT NULL,
    entity_id BIGINT UNSIGNED NULL,
    description TEXT NOT NULL,
    context_json JSON NULL,
    status ENUM('OPEN', 'RESOLVED', 'IGNORED') NOT NULL DEFAULT 'OPEN',
    detected_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolved_at DATETIME NULL,
    PRIMARY KEY (id),
    KEY idx_planning_conflicts_version_status_severity (planning_version_id, status, severity),
    CONSTRAINT fk_planning_conflicts_version
      FOREIGN KEY (planning_version_id) REFERENCES planning_versions (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS planning_generation_runs (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    planning_version_id BIGINT UNSIGNED NOT NULL,
    started_by BIGINT UNSIGNED NOT NULL,
    status ENUM('RUNNING', 'SUCCESS', 'FAILED') NOT NULL DEFAULT 'RUNNING',
    started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    finished_at DATETIME NULL,
    duration_ms BIGINT UNSIGNED NULL,
    exams_scheduled INT UNSIGNED NOT NULL DEFAULT 0,
    conflicts_count INT UNSIGNED NOT NULL DEFAULT 0,
    algorithm_name VARCHAR(100) NULL,
    algorithm_version VARCHAR(50) NULL,
    dataset_key VARCHAR(100) NULL,
    git_commit_sha VARCHAR(40) NULL,
    parameters_json JSON NULL,
    error_message TEXT NULL,
    PRIMARY KEY (id),
    KEY idx_generation_runs_version_started (planning_version_id, started_at),
    CONSTRAINT fk_generation_runs_version
      FOREIGN KEY (planning_version_id) REFERENCES planning_versions (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_generation_runs_user
      FOREIGN KEY (started_by) REFERENCES users (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT chk_generation_runs_dates
      CHECK (finished_at IS NULL OR finished_at >= started_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS planning_change_logs (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    planning_version_id BIGINT UNSIGNED NOT NULL,
    user_id BIGINT UNSIGNED NOT NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(60) NOT NULL,
    entity_id BIGINT UNSIGNED NULL,
    old_values JSON NULL,
    new_values JSON NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_planning_change_logs_version_created (planning_version_id, created_at),
    KEY idx_planning_change_logs_user_created (user_id, created_at),
    CONSTRAINT fk_planning_change_logs_version
      FOREIGN KEY (planning_version_id) REFERENCES planning_versions (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_planning_change_logs_user
      FOREIGN KEY (user_id) REFERENCES users (id)
      ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ============================================================================
-- 14. DATABASE-LEVEL LIFECYCLE AND VALIDATION GUARDS
-- ============================================================================

-- The planning service must create planning_version_departments and one
-- PENDING planning_approvals row for each concerned department before
-- submitting a version.

DELIMITER $$

DROP TRIGGER IF EXISTS trg_exam_sessions_validate_insert$$
DROP TRIGGER IF EXISTS trg_exam_sessions_validate_update$$
DROP TRIGGER IF EXISTS trg_session_rules_validate_insert$$
DROP TRIGGER IF EXISTS trg_session_rules_validate_update$$
DROP TRIGGER IF EXISTS trg_session_working_days_lock_insert$$
DROP TRIGGER IF EXISTS trg_session_working_days_lock_update$$
DROP TRIGGER IF EXISTS trg_session_working_days_lock_delete$$
DROP TRIGGER IF EXISTS trg_session_calendar_dates_lock_insert$$
DROP TRIGGER IF EXISTS trg_session_calendar_dates_lock_update$$
DROP TRIGGER IF EXISTS trg_session_calendar_dates_lock_delete$$
DROP TRIGGER IF EXISTS trg_session_time_windows_lock_insert$$
DROP TRIGGER IF EXISTS trg_session_time_windows_lock_update$$
DROP TRIGGER IF EXISTS trg_session_time_windows_lock_delete$$
DROP TRIGGER IF EXISTS trg_invigilator_rules_lock_insert$$
DROP TRIGGER IF EXISTS trg_invigilator_rules_lock_update$$
DROP TRIGGER IF EXISTS trg_invigilator_rules_lock_delete$$
DROP TRIGGER IF EXISTS trg_exam_sittings_validate_insert$$
DROP TRIGGER IF EXISTS trg_exam_sittings_validate_update$$
DROP TRIGGER IF EXISTS trg_planning_versions_before_insert$$
DROP TRIGGER IF EXISTS trg_planning_versions_before_update$$
DROP TRIGGER IF EXISTS trg_planning_versions_before_delete$$
DROP TRIGGER IF EXISTS trg_exam_sessions_published_version_insert$$
DROP TRIGGER IF EXISTS trg_exam_sessions_published_version_update$$
DROP TRIGGER IF EXISTS trg_planning_approvals_before_insert$$
DROP TRIGGER IF EXISTS trg_planning_approvals_before_update$$
DROP TRIGGER IF EXISTS trg_planning_approvals_before_delete$$
DROP TRIGGER IF EXISTS trg_exam_sittings_before_delete$$
DROP TRIGGER IF EXISTS trg_exam_sitting_groups_before_insert$$
DROP TRIGGER IF EXISTS trg_exam_sitting_groups_before_update$$
DROP TRIGGER IF EXISTS trg_exam_sitting_groups_before_delete$$
DROP TRIGGER IF EXISTS trg_exam_sitting_students_before_update$$
DROP TRIGGER IF EXISTS trg_exam_sitting_students_before_delete$$
DROP TRIGGER IF EXISTS trg_sitting_rooms_before_delete$$
DROP TRIGGER IF EXISTS trg_student_room_assignments_before_insert$$
DROP TRIGGER IF EXISTS trg_student_room_assignments_before_update$$
DROP TRIGGER IF EXISTS trg_student_room_assignments_before_delete$$
DROP TRIGGER IF EXISTS trg_invigilator_assignments_before_delete$$
DROP TRIGGER IF EXISTS trg_sitting_rooms_validate_snapshot_insert$$
DROP TRIGGER IF EXISTS trg_sitting_rooms_validate_snapshot_update$$
DROP TRIGGER IF EXISTS trg_exam_sittings_before_insert_guard$$
DROP TRIGGER IF EXISTS trg_exam_sittings_before_update_guard$$
DROP TRIGGER IF EXISTS trg_exam_sitting_students_before_insert_guard$$
DROP TRIGGER IF EXISTS trg_sitting_rooms_before_insert_guard$$
DROP TRIGGER IF EXISTS trg_sitting_rooms_before_update_guard$$
DROP TRIGGER IF EXISTS trg_invigilator_assignments_before_insert_guard$$
DROP TRIGGER IF EXISTS trg_invigilator_assignments_before_update_guard$$
DROP TRIGGER IF EXISTS trg_version_rules_before_insert$$
DROP TRIGGER IF EXISTS trg_version_rules_before_update$$
DROP TRIGGER IF EXISTS trg_version_rules_before_delete$$
DROP TRIGGER IF EXISTS trg_version_invigilator_rules_before_insert$$
DROP TRIGGER IF EXISTS trg_version_invigilator_rules_before_update$$
DROP TRIGGER IF EXISTS trg_version_invigilator_rules_before_delete$$
DROP TRIGGER IF EXISTS trg_version_departments_before_insert$$
DROP TRIGGER IF EXISTS trg_version_departments_before_update$$
DROP TRIGGER IF EXISTS trg_version_departments_before_delete$$
DROP TRIGGER IF EXISTS trg_planning_conflicts_before_insert$$
DROP TRIGGER IF EXISTS trg_planning_conflicts_before_update$$
DROP TRIGGER IF EXISTS trg_planning_conflicts_before_delete$$
DROP TRIGGER IF EXISTS trg_generation_runs_before_insert$$
DROP TRIGGER IF EXISTS trg_generation_runs_before_update$$
DROP TRIGGER IF EXISTS trg_generation_runs_before_delete$$
DROP TRIGGER IF EXISTS trg_planning_change_logs_no_update$$
DROP TRIGGER IF EXISTS trg_planning_change_logs_no_delete$$

CREATE TRIGGER trg_exam_sessions_validate_insert
BEFORE INSERT ON exam_sessions FOR EACH ROW
BEGIN
    DECLARE v_year_start DATE;
    DECLARE v_year_end DATE;
    SELECT start_date, end_date INTO v_year_start, v_year_end
    FROM academic_years WHERE id = NEW.academic_year_id;
    IF NEW.start_date < v_year_start OR NEW.end_date > v_year_end THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Examination session dates must fall within the academic year.';
    END IF;
END$$
CREATE TRIGGER trg_exam_sessions_validate_update
BEFORE UPDATE ON exam_sessions FOR EACH ROW
BEGIN
    DECLARE v_year_start DATE;
    DECLARE v_year_end DATE;
    DECLARE v_locked_count BIGINT DEFAULT 0;
    SELECT start_date, end_date INTO v_year_start, v_year_end
    FROM academic_years WHERE id = NEW.academic_year_id;
    IF NEW.start_date < v_year_start OR NEW.end_date > v_year_end THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Examination session dates must fall within the academic year.';
    END IF;

    IF NOT (NEW.academic_year_id <=> OLD.academic_year_id)
       OR NOT (NEW.timezone_name <=> OLD.timezone_name)
       OR NOT (NEW.start_date <=> OLD.start_date)
       OR NOT (NEW.end_date <=> OLD.end_date) THEN
        SELECT COUNT(*) INTO v_locked_count
        FROM planning_versions
        WHERE exam_session_id = OLD.id AND status <> 'DRAFT';
        IF v_locked_count > 0 THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Session year, timezone and date range are immutable after a planning version has been submitted.';
        END IF;
    END IF;
END$$

CREATE TRIGGER trg_session_rules_validate_insert
BEFORE INSERT ON session_rules FOR EACH ROW
BEGIN
    IF NEW.rule_code = 'MAX_EXAMS_PER_GROUP_PER_DAY'
       AND (NEW.value_type <> 'INTEGER' OR NEW.integer_value IS NULL OR NEW.integer_value < 1) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'MAX_EXAMS_PER_GROUP_PER_DAY must be an INTEGER greater than zero.';
    END IF;
    IF NEW.rule_code = 'MIN_INTERVAL_MINUTES'
       AND (NEW.value_type <> 'INTEGER' OR NEW.integer_value IS NULL OR NEW.integer_value < 0) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'MIN_INTERVAL_MINUTES must be a non-negative INTEGER.';
    END IF;
    IF NEW.rule_code = 'ALLOW_WEEKEND_EXAMS' AND NEW.value_type <> 'BOOLEAN' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'ALLOW_WEEKEND_EXAMS must be BOOLEAN.';
    END IF;
END$$
CREATE TRIGGER trg_session_rules_validate_update
BEFORE UPDATE ON session_rules FOR EACH ROW
BEGIN
    IF NEW.rule_code = 'MAX_EXAMS_PER_GROUP_PER_DAY'
       AND (NEW.value_type <> 'INTEGER' OR NEW.integer_value IS NULL OR NEW.integer_value < 1) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'MAX_EXAMS_PER_GROUP_PER_DAY must be an INTEGER greater than zero.';
    END IF;
    IF NEW.rule_code = 'MIN_INTERVAL_MINUTES'
       AND (NEW.value_type <> 'INTEGER' OR NEW.integer_value IS NULL OR NEW.integer_value < 0) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'MIN_INTERVAL_MINUTES must be a non-negative INTEGER.';
    END IF;
    IF NEW.rule_code = 'ALLOW_WEEKEND_EXAMS' AND NEW.value_type <> 'BOOLEAN' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'ALLOW_WEEKEND_EXAMS must be BOOLEAN.';
    END IF;
END$$

-- Session calendar and invigilator staffing configuration is frozen once a version leaves DRAFT.
-- This preserves the exact calendar context used by submitted and published plans.
CREATE TRIGGER trg_session_working_days_lock_insert
BEFORE INSERT ON session_working_days FOR EACH ROW
BEGIN
    DECLARE v_locked_count BIGINT DEFAULT 0;
    SELECT COUNT(*) INTO v_locked_count
    FROM planning_versions
    WHERE exam_session_id = NEW.exam_session_id AND status <> 'DRAFT';
    IF v_locked_count > 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Session calendar and invigilator requirements are locked after a planning version has been submitted.';
    END IF;
END$$

CREATE TRIGGER trg_session_working_days_lock_update
BEFORE UPDATE ON session_working_days FOR EACH ROW
BEGIN
    DECLARE v_locked_count BIGINT DEFAULT 0;
    SELECT COUNT(*) INTO v_locked_count
    FROM planning_versions
    WHERE exam_session_id IN (OLD.exam_session_id, NEW.exam_session_id)
      AND status <> 'DRAFT';
    IF v_locked_count > 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Session calendar and invigilator requirements are locked after a planning version has been submitted.';
    END IF;
END$$

CREATE TRIGGER trg_session_working_days_lock_delete
BEFORE DELETE ON session_working_days FOR EACH ROW
BEGIN
    DECLARE v_locked_count BIGINT DEFAULT 0;
    SELECT COUNT(*) INTO v_locked_count
    FROM planning_versions
    WHERE exam_session_id = OLD.exam_session_id AND status <> 'DRAFT';
    IF v_locked_count > 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Session calendar and invigilator requirements are locked after a planning version has been submitted.';
    END IF;
END$$

CREATE TRIGGER trg_session_calendar_dates_lock_insert
BEFORE INSERT ON session_calendar_dates FOR EACH ROW
BEGIN
    DECLARE v_locked_count BIGINT DEFAULT 0;
    SELECT COUNT(*) INTO v_locked_count
    FROM planning_versions
    WHERE exam_session_id = NEW.exam_session_id AND status <> 'DRAFT';
    IF v_locked_count > 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Session calendar and invigilator requirements are locked after a planning version has been submitted.';
    END IF;
END$$

CREATE TRIGGER trg_session_calendar_dates_lock_update
BEFORE UPDATE ON session_calendar_dates FOR EACH ROW
BEGIN
    DECLARE v_locked_count BIGINT DEFAULT 0;
    SELECT COUNT(*) INTO v_locked_count
    FROM planning_versions
    WHERE exam_session_id IN (OLD.exam_session_id, NEW.exam_session_id)
      AND status <> 'DRAFT';
    IF v_locked_count > 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Session calendar and invigilator requirements are locked after a planning version has been submitted.';
    END IF;
END$$

CREATE TRIGGER trg_session_calendar_dates_lock_delete
BEFORE DELETE ON session_calendar_dates FOR EACH ROW
BEGIN
    DECLARE v_locked_count BIGINT DEFAULT 0;
    SELECT COUNT(*) INTO v_locked_count
    FROM planning_versions
    WHERE exam_session_id = OLD.exam_session_id AND status <> 'DRAFT';
    IF v_locked_count > 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Session calendar and invigilator requirements are locked after a planning version has been submitted.';
    END IF;
END$$

CREATE TRIGGER trg_session_time_windows_lock_insert
BEFORE INSERT ON session_time_windows FOR EACH ROW
BEGIN
    DECLARE v_locked_count BIGINT DEFAULT 0;
    SELECT COUNT(*) INTO v_locked_count
    FROM planning_versions
    WHERE exam_session_id = NEW.exam_session_id AND status <> 'DRAFT';
    IF v_locked_count > 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Session calendar and invigilator requirements are locked after a planning version has been submitted.';
    END IF;
END$$

CREATE TRIGGER trg_session_time_windows_lock_update
BEFORE UPDATE ON session_time_windows FOR EACH ROW
BEGIN
    DECLARE v_locked_count BIGINT DEFAULT 0;
    SELECT COUNT(*) INTO v_locked_count
    FROM planning_versions
    WHERE exam_session_id IN (OLD.exam_session_id, NEW.exam_session_id)
      AND status <> 'DRAFT';
    IF v_locked_count > 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Session calendar and invigilator requirements are locked after a planning version has been submitted.';
    END IF;
END$$

CREATE TRIGGER trg_session_time_windows_lock_delete
BEFORE DELETE ON session_time_windows FOR EACH ROW
BEGIN
    DECLARE v_locked_count BIGINT DEFAULT 0;
    SELECT COUNT(*) INTO v_locked_count
    FROM planning_versions
    WHERE exam_session_id = OLD.exam_session_id AND status <> 'DRAFT';
    IF v_locked_count > 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Session calendar and invigilator requirements are locked after a planning version has been submitted.';
    END IF;
END$$

CREATE TRIGGER trg_invigilator_rules_lock_insert
BEFORE INSERT ON invigilator_requirement_rules FOR EACH ROW
BEGIN
    DECLARE v_locked_count BIGINT DEFAULT 0;
    SELECT COUNT(*) INTO v_locked_count
    FROM planning_versions
    WHERE exam_session_id = NEW.exam_session_id AND status <> 'DRAFT';
    IF v_locked_count > 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Session calendar and invigilator requirements are locked after a planning version has been submitted.';
    END IF;
END$$

CREATE TRIGGER trg_invigilator_rules_lock_update
BEFORE UPDATE ON invigilator_requirement_rules FOR EACH ROW
BEGIN
    DECLARE v_locked_count BIGINT DEFAULT 0;
    SELECT COUNT(*) INTO v_locked_count
    FROM planning_versions
    WHERE exam_session_id IN (OLD.exam_session_id, NEW.exam_session_id)
      AND status <> 'DRAFT';
    IF v_locked_count > 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Session calendar and invigilator requirements are locked after a planning version has been submitted.';
    END IF;
END$$

CREATE TRIGGER trg_invigilator_rules_lock_delete
BEFORE DELETE ON invigilator_requirement_rules FOR EACH ROW
BEGIN
    DECLARE v_locked_count BIGINT DEFAULT 0;
    SELECT COUNT(*) INTO v_locked_count
    FROM planning_versions
    WHERE exam_session_id = OLD.exam_session_id AND status <> 'DRAFT';
    IF v_locked_count > 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Session calendar and invigilator requirements are locked after a planning version has been submitted.';
    END IF;
END$$

CREATE TRIGGER trg_exam_sittings_validate_insert
BEFORE INSERT ON exam_sittings
FOR EACH ROW
BEGIN
    DECLARE v_session_start DATE;
    DECLARE v_session_end DATE;
    DECLARE v_is_exception INT DEFAULT 0;
    DECLARE v_exception_is_exam_day BOOLEAN DEFAULT FALSE;
    DECLARE v_working_day_count INT DEFAULT 0;
    DECLARE v_window_count INT DEFAULT 0;
    DECLARE v_exam_duration SMALLINT UNSIGNED;

    SELECT s.start_date, s.end_date
      INTO v_session_start, v_session_end
    FROM planning_versions pv
    JOIN exam_sessions s ON s.id = pv.exam_session_id
    WHERE pv.id = NEW.planning_version_id;

    IF NEW.exam_date < v_session_start OR NEW.exam_date > v_session_end THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Exam date is outside the examination session.';
    END IF;

    SELECT COUNT(*), COALESCE(MAX(is_exam_day), FALSE)
      INTO v_is_exception, v_exception_is_exam_day
    FROM session_calendar_dates
    WHERE exam_session_id = NEW.exam_session_id
      AND calendar_date = NEW.exam_date;

    IF v_is_exception > 0 THEN
        IF v_exception_is_exam_day = FALSE THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Exam date is marked as a non-examination day.';
        END IF;
    ELSE
        SELECT COUNT(*) INTO v_working_day_count
        FROM session_working_days
        WHERE exam_session_id = NEW.exam_session_id
          AND day_of_week = WEEKDAY(NEW.exam_date) + 1;
        IF v_working_day_count = 0 THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Exam date is not a configured working day.';
        END IF;
    END IF;

    SELECT COUNT(*) INTO v_window_count
    FROM session_time_windows
    WHERE exam_session_id = NEW.exam_session_id
      AND NEW.start_time >= start_time
      AND NEW.end_time <= end_time;
    IF v_window_count = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Exam time is outside all configured time windows.';
    END IF;

    SELECT duration_minutes INTO v_exam_duration
    FROM exams WHERE id = NEW.exam_id;
    IF NEW.duration_minutes_snapshot <> v_exam_duration THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Exam duration snapshot does not match the exam definition.';
    END IF;
END$$

CREATE TRIGGER trg_exam_sittings_validate_update
BEFORE UPDATE ON exam_sittings
FOR EACH ROW
BEGIN
    DECLARE v_session_start DATE;
    DECLARE v_session_end DATE;
    DECLARE v_is_exception INT DEFAULT 0;
    DECLARE v_exception_is_exam_day BOOLEAN DEFAULT FALSE;
    DECLARE v_working_day_count INT DEFAULT 0;
    DECLARE v_window_count INT DEFAULT 0;
    DECLARE v_exam_duration SMALLINT UNSIGNED;
    DECLARE v_version_status VARCHAR(20);

    SELECT status INTO v_version_status
    FROM planning_versions WHERE id = OLD.planning_version_id;
    IF v_version_status <> 'DRAFT' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only draft planning versions can be modified.';
    END IF;
    IF NEW.planning_version_id <> OLD.planning_version_id
       OR NEW.exam_session_id <> OLD.exam_session_id
       OR NEW.exam_id <> OLD.exam_id
       OR NEW.program_id <> OLD.program_id
       OR NEW.academic_year_id <> OLD.academic_year_id THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Sitting identity fields cannot be changed; delete and recreate the draft sitting.';
    END IF;

    SELECT s.start_date, s.end_date
      INTO v_session_start, v_session_end
    FROM planning_versions pv
    JOIN exam_sessions s ON s.id = pv.exam_session_id
    WHERE pv.id = NEW.planning_version_id;

    IF NEW.exam_date < v_session_start OR NEW.exam_date > v_session_end THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Exam date is outside the examination session.';
    END IF;

    SELECT COUNT(*), COALESCE(MAX(is_exam_day), FALSE)
      INTO v_is_exception, v_exception_is_exam_day
    FROM session_calendar_dates
    WHERE exam_session_id = NEW.exam_session_id
      AND calendar_date = NEW.exam_date;

    IF v_is_exception > 0 THEN
        IF v_exception_is_exam_day = FALSE THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Exam date is marked as a non-examination day.';
        END IF;
    ELSE
        SELECT COUNT(*) INTO v_working_day_count
        FROM session_working_days
        WHERE exam_session_id = NEW.exam_session_id
          AND day_of_week = WEEKDAY(NEW.exam_date) + 1;
        IF v_working_day_count = 0 THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Exam date is not a configured working day.';
        END IF;
    END IF;

    SELECT COUNT(*) INTO v_window_count
    FROM session_time_windows
    WHERE exam_session_id = NEW.exam_session_id
      AND NEW.start_time >= start_time
      AND NEW.end_time <= end_time;
    IF v_window_count = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Exam time is outside all configured time windows.';
    END IF;

    SELECT duration_minutes INTO v_exam_duration
    FROM exams WHERE id = NEW.exam_id;
    IF NEW.duration_minutes_snapshot <> v_exam_duration THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Exam duration snapshot does not match the exam definition.';
    END IF;
END$$

-- Enforce that a version follows the documented workflow and is not edited
-- after submission/publication. Publication is only possible after approvals.
CREATE TRIGGER trg_planning_versions_before_insert
BEFORE INSERT ON planning_versions FOR EACH ROW
BEGIN
    IF NEW.status <> 'DRAFT' OR NEW.submitted_at IS NOT NULL OR NEW.published_at IS NOT NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'New planning versions must start in DRAFT state.';
    END IF;
END$$

CREATE TRIGGER trg_planning_versions_before_update
BEFORE UPDATE ON planning_versions
FOR EACH ROW
BEGIN
    DECLARE v_count BIGINT DEFAULT 0;
    DECLARE v_max_group_exams_per_day BIGINT DEFAULT 1;
    DECLARE v_min_group_interval_minutes BIGINT DEFAULT 0;

    IF NEW.id <> OLD.id
       OR NEW.exam_session_id <> OLD.exam_session_id
       OR NEW.version_number <> OLD.version_number
       OR NEW.created_by <> OLD.created_by
       OR NEW.created_at <> OLD.created_at THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Planning version identity fields are immutable.';
    END IF;

    IF NEW.status = OLD.status THEN
        IF NOT (NEW.submitted_at <=> OLD.submitted_at) OR NOT (NEW.published_at <=> OLD.published_at) THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Planning lifecycle timestamps can only change during a status transition.';
        END IF;
        IF OLD.status NOT IN ('DRAFT', 'REJECTED') AND NOT (NEW.notes <=> OLD.notes) THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only draft or rejected versions can change notes.';
        END IF;
        IF OLD.status IN ('SUBMITTED', 'APPROVED', 'PUBLISHED', 'ARCHIVED') THEN
            IF NOT (NEW.notes <=> OLD.notes) THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Submitted or published version metadata is immutable.';
            END IF;
        END IF;
    ELSE
        IF OLD.status = 'DRAFT' AND NEW.status = 'SUBMITTED' THEN
            IF NEW.published_at IS NOT NULL THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'published_at must remain NULL until publication.';
            END IF;
            IF NEW.submitted_at IS NULL THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'submitted_at is required when submitting a planning version.';
            END IF;

            SELECT COUNT(*) INTO v_count
            FROM session_rules sr
            LEFT JOIN planning_version_rules pvr
              ON pvr.planning_version_id = OLD.id
             AND pvr.rule_code = sr.rule_code
            WHERE sr.exam_session_id = OLD.exam_session_id
              AND sr.is_active = TRUE
              AND pvr.id IS NULL;
            IF v_count > 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Active session rules must be snapshotted into the planning version before submission.';
            END IF;

            SELECT COUNT(*) INTO v_count
            FROM invigilator_requirement_rules irr
            WHERE irr.exam_session_id = OLD.exam_session_id
              AND NOT EXISTS (
                SELECT 1 FROM planning_version_invigilator_rules pvir
                WHERE pvir.planning_version_id = OLD.id
                  AND pvir.min_students = irr.min_students
                  AND pvir.max_students <=> irr.max_students
                  AND pvir.required_invigilators = irr.required_invigilators
              );
            IF v_count > 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Invigilator requirement rules must be snapshotted into the planning version before submission.';
            END IF;

            SELECT COUNT(*) INTO v_count
            FROM exams e
            WHERE e.exam_session_id = OLD.exam_session_id;
            IF v_count = 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'An empty planning version cannot be submitted.';
            END IF;

            SELECT COUNT(*) INTO v_count
            FROM exams e
            WHERE e.exam_session_id = OLD.exam_session_id
              AND NOT EXISTS (SELECT 1 FROM exam_groups eg WHERE eg.exam_id = e.id);
            IF v_count > 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Every exam must have at least one participating group.';
            END IF;

            SELECT COUNT(*) INTO v_count
            FROM exams e
            LEFT JOIN exam_sittings es
              ON es.exam_id = e.id AND es.planning_version_id = OLD.id
            WHERE e.exam_session_id = OLD.exam_session_id
              AND es.id IS NULL;
            IF v_count > 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Every exam in the session must have a sitting before submission.';
            END IF;

            SELECT COUNT(*) INTO v_count
            FROM exam_sittings es
            JOIN exams e ON e.id = es.exam_id
            WHERE es.planning_version_id = OLD.id
              AND es.duration_minutes_snapshot <> e.duration_minutes;
            IF v_count > 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'An exam duration changed after its sitting was created; refresh the sitting snapshot.';
            END IF;

            SELECT COUNT(*) INTO v_count
            FROM exam_sittings es
            JOIN exam_sessions sess ON sess.id = es.exam_session_id
            WHERE es.planning_version_id = OLD.id
              AND (
                es.exam_date < sess.start_date OR es.exam_date > sess.end_date
                OR NOT EXISTS (
                    SELECT 1 FROM session_calendar_dates scd
                    WHERE scd.exam_session_id = es.exam_session_id
                      AND scd.calendar_date = es.exam_date
                ) AND NOT EXISTS (
                    SELECT 1 FROM session_working_days swd
                    WHERE swd.exam_session_id = es.exam_session_id
                      AND swd.day_of_week = WEEKDAY(es.exam_date) + 1
                )
                OR EXISTS (
                    SELECT 1 FROM session_calendar_dates scd
                    WHERE scd.exam_session_id = es.exam_session_id
                      AND scd.calendar_date = es.exam_date
                      AND scd.is_exam_day = FALSE
                )
                OR NOT EXISTS (
                    SELECT 1 FROM session_time_windows stw
                    WHERE stw.exam_session_id = es.exam_session_id
                      AND es.start_time >= stw.start_time
                      AND es.end_time <= stw.end_time
                )
              );
            IF v_count > 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A sitting no longer matches the session calendar or time windows.';
            END IF;

            SELECT COUNT(*) INTO v_count
            FROM exam_sittings es
            JOIN exam_groups eg ON eg.exam_id = es.exam_id
            LEFT JOIN exam_sitting_groups esg
              ON esg.exam_sitting_id = es.id AND esg.group_id = eg.group_id
            WHERE es.planning_version_id = OLD.id
              AND esg.group_id IS NULL;
            IF v_count > 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A sitting is missing one or more groups associated with its exam.';
            END IF;

            SELECT COUNT(*) INTO v_count
            FROM exam_sitting_groups esg
            JOIN exam_sittings es ON es.id = esg.exam_sitting_id
            JOIN group_students gs
              ON gs.group_id = esg.group_id AND gs.academic_year_id = es.academic_year_id
            LEFT JOIN exam_sitting_students ess
              ON ess.exam_sitting_id = esg.exam_sitting_id AND ess.student_id = gs.student_id
            WHERE es.planning_version_id = OLD.id
              AND ess.id IS NULL;
            IF v_count > 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A sitting is missing expected students from a participating group.';
            END IF;

            SELECT COUNT(*) INTO v_count
            FROM exam_sitting_students ess
            JOIN exam_sittings es ON es.id = ess.exam_sitting_id
            LEFT JOIN student_room_assignments sra
              ON sra.exam_sitting_student_id = ess.id
            WHERE es.planning_version_id = OLD.id
              AND sra.id IS NULL;
            IF v_count > 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Every expected student must be assigned to a room before submission.';
            END IF;

            SELECT COUNT(*) INTO v_count
            FROM exam_sittings es
            LEFT JOIN sitting_rooms sr ON sr.exam_sitting_id = es.id
            WHERE es.planning_version_id = OLD.id
              AND sr.id IS NULL;
            IF v_count > 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Every sitting must have at least one room.';
            END IF;

            SELECT COUNT(*) INTO v_count
            FROM (
                SELECT sr.id
                FROM sitting_rooms sr
                JOIN exam_sittings es ON es.id = sr.exam_sitting_id
                LEFT JOIN student_room_assignments sra ON sra.sitting_room_id = sr.id
                WHERE es.planning_version_id = OLD.id
                GROUP BY sr.id, sr.room_capacity_snapshot
                HAVING COUNT(sra.id) = 0 OR COUNT(sra.id) > sr.room_capacity_snapshot
            ) invalid_room_loads;
            IF v_count > 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A room is empty or its assigned student count exceeds capacity.';
            END IF;

            SELECT COUNT(*) INTO v_count
            FROM exam_sitting_students a
            JOIN exam_sittings sa ON sa.id = a.exam_sitting_id
            JOIN exam_sitting_students b ON b.student_id = a.student_id AND b.exam_sitting_id > a.exam_sitting_id
            JOIN exam_sittings sb ON sb.id = b.exam_sitting_id
            WHERE sa.planning_version_id = OLD.id
              AND sb.planning_version_id = OLD.id
              AND sa.exam_date = sb.exam_date
              AND sa.start_time < sb.end_time
              AND sb.start_time < sa.end_time;
            IF v_count > 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Student examination time conflicts exist in this planning version.';
            END IF;

            SELECT COUNT(*) INTO v_count
            FROM sitting_rooms sr
            JOIN exam_sittings es ON es.id = sr.exam_sitting_id
            JOIN rooms r ON r.id = sr.room_id
            WHERE es.planning_version_id = OLD.id
              AND (r.is_active = FALSE OR sr.room_capacity_snapshot <> r.capacity);
            IF v_count > 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A sitting uses an inactive room or an outdated room capacity snapshot.';
            END IF;

            SELECT COUNT(*) INTO v_count
            FROM invigilator_assignments ia
            JOIN teachers t ON t.id = ia.teacher_id
            JOIN users u ON u.id = t.user_id
            JOIN exam_sittings es ON es.id = ia.exam_sitting_id
            WHERE es.planning_version_id = OLD.id
              AND u.is_active = FALSE;
            IF v_count > 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'An inactive user is assigned as an invigilator.';
            END IF;

            SELECT COUNT(*) INTO v_count
            FROM sitting_rooms sr
            JOIN exam_sittings es ON es.id = sr.exam_sitting_id
            JOIN room_unavailabilities ru ON ru.room_id = sr.room_id
            WHERE es.planning_version_id = OLD.id
              AND TIMESTAMP(es.exam_date, es.start_time) < ru.end_datetime_local
              AND TIMESTAMP(es.exam_date, es.end_time) > ru.start_datetime_local;
            IF v_count > 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A room is assigned during an unavailability period.';
            END IF;

            SELECT COUNT(*) INTO v_count
            FROM (
                SELECT sr.id
                FROM sitting_rooms sr
                JOIN exam_sittings es ON es.id = sr.exam_sitting_id
                LEFT JOIN planning_version_invigilator_rules r
                  ON r.planning_version_id = OLD.id
                 AND (SELECT COUNT(*) FROM student_room_assignments x WHERE x.sitting_room_id = sr.id) >= r.min_students
                 AND (r.max_students IS NULL OR (SELECT COUNT(*) FROM student_room_assignments x WHERE x.sitting_room_id = sr.id) <= r.max_students)
                WHERE es.planning_version_id = OLD.id
                GROUP BY sr.id
                HAVING COUNT(DISTINCT r.id) <> 1
                   OR (SELECT COUNT(*) FROM invigilator_assignments ia WHERE ia.sitting_room_id = sr.id)
                      < COALESCE(MAX(r.required_invigilators), 65535)
            ) invalid_invigilator_loads;
            IF v_count > 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A room has no matching invigilator rule or insufficient invigilators.';
            END IF;

            SELECT COUNT(*) INTO v_count
            FROM invigilator_assignments ia
            JOIN exam_sittings es ON es.id = ia.exam_sitting_id
            JOIN teacher_unavailabilities tu ON tu.teacher_id = ia.teacher_id AND tu.status = 'APPROVED'
            WHERE es.planning_version_id = OLD.id
              AND TIMESTAMP(es.exam_date, es.start_time) < tu.end_datetime_local
              AND TIMESTAMP(es.exam_date, es.end_time) > tu.start_datetime_local;
            IF v_count > 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'An invigilator is assigned during an approved unavailability period.';
            END IF;

            SELECT COUNT(*) INTO v_count
            FROM invigilator_assignments a
            JOIN exam_sittings sa ON sa.id = a.exam_sitting_id
            JOIN invigilator_assignments b ON b.teacher_id = a.teacher_id AND b.exam_sitting_id > a.exam_sitting_id
            JOIN exam_sittings sb ON sb.id = b.exam_sitting_id
            WHERE sa.planning_version_id = OLD.id
              AND sb.planning_version_id = OLD.id
              AND sa.exam_date = sb.exam_date
              AND sa.start_time < sb.end_time
              AND sb.start_time < sa.end_time;
            IF v_count > 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Invigilator time conflicts exist in this planning version.';
            END IF;

            SELECT COUNT(*) INTO v_count
            FROM sitting_rooms a
            JOIN exam_sittings sa ON sa.id = a.exam_sitting_id
            JOIN sitting_rooms b ON b.room_id = a.room_id AND b.exam_sitting_id > a.exam_sitting_id
            JOIN exam_sittings sb ON sb.id = b.exam_sitting_id
            WHERE sa.planning_version_id = OLD.id
              AND sb.planning_version_id = OLD.id
              AND sa.exam_date = sb.exam_date
              AND sa.start_time < sb.end_time
              AND sb.start_time < sa.end_time;
            IF v_count > 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Room time conflicts exist in this planning version.';
            END IF;

            SELECT COUNT(*) INTO v_count
            FROM exam_sitting_groups ga
            JOIN exam_sittings a ON a.id = ga.exam_sitting_id
            JOIN exam_sitting_groups gb ON gb.group_id = ga.group_id AND gb.exam_sitting_id > ga.exam_sitting_id
            JOIN exam_sittings b ON b.id = gb.exam_sitting_id
            WHERE a.planning_version_id = OLD.id
              AND b.planning_version_id = OLD.id
              AND TIMESTAMP(a.exam_date, a.start_time) < TIMESTAMP(b.exam_date, b.end_time)
              AND TIMESTAMP(b.exam_date, b.start_time) < TIMESTAMP(a.exam_date, a.end_time);
            IF v_count > 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A group has overlapping examination sittings.';
            END IF;

            -- Group daily maximum defaults to one exam per day; minimum interval defaults to zero.
            SELECT COALESCE(MAX(integer_value), 1) INTO v_max_group_exams_per_day
            FROM planning_version_rules
            WHERE planning_version_id = OLD.id
              AND rule_code = 'MAX_EXAMS_PER_GROUP_PER_DAY'
              AND value_type = 'INTEGER' AND is_active = TRUE;
            SELECT COALESCE(MAX(integer_value), 0) INTO v_min_group_interval_minutes
            FROM planning_version_rules
            WHERE planning_version_id = OLD.id
              AND rule_code = 'MIN_INTERVAL_MINUTES'
              AND value_type = 'INTEGER' AND is_active = TRUE;

            SELECT COUNT(*) INTO v_count FROM (
                SELECT esg.group_id, es.exam_date
                FROM exam_sitting_groups esg
                JOIN exam_sittings es ON es.id = esg.exam_sitting_id
                WHERE es.planning_version_id = OLD.id
                GROUP BY esg.group_id, es.exam_date
                HAVING COUNT(DISTINCT es.id) > v_max_group_exams_per_day
            ) daily_group_conflicts;
            IF v_count > 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A group exceeds its configured maximum examinations per day.';
            END IF;

            IF v_min_group_interval_minutes > 0 THEN
                SELECT COUNT(*) INTO v_count
                FROM exam_sitting_groups ga
                JOIN exam_sittings a ON a.id = ga.exam_sitting_id
                JOIN exam_sitting_groups gb ON gb.group_id = ga.group_id AND gb.exam_sitting_id > ga.exam_sitting_id
                JOIN exam_sittings b ON b.id = gb.exam_sitting_id
                WHERE a.planning_version_id = OLD.id
                  AND b.planning_version_id = OLD.id
                  AND (
                    (TIMESTAMP(a.exam_date, a.start_time) < TIMESTAMP(b.exam_date, b.start_time)
                     AND TIMESTAMPDIFF(MINUTE, TIMESTAMP(a.exam_date, a.end_time), TIMESTAMP(b.exam_date, b.start_time)) < v_min_group_interval_minutes)
                    OR
                    (TIMESTAMP(b.exam_date, b.start_time) < TIMESTAMP(a.exam_date, a.start_time)
                     AND TIMESTAMPDIFF(MINUTE, TIMESTAMP(b.exam_date, b.end_time), TIMESTAMP(a.exam_date, a.start_time)) < v_min_group_interval_minutes)
                    OR
                    (TIMESTAMP(a.exam_date, a.start_time) = TIMESTAMP(b.exam_date, b.start_time))
                  );
                IF v_count > 0 THEN
                    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A group violates the configured minimum interval between examinations.';
                END IF;
            END IF;

            SELECT COUNT(*) INTO v_count
            FROM planning_version_departments pvd
            WHERE pvd.planning_version_id = OLD.id
              AND NOT EXISTS (
                SELECT 1
                FROM exam_sittings es
                JOIN exam_sitting_groups esg ON esg.exam_sitting_id = es.id
                JOIN `groups` g ON g.id = esg.group_id
                JOIN programs p ON p.id = g.program_id
                WHERE es.planning_version_id = OLD.id
                  AND p.department_id = pvd.department_id
              );
            IF v_count > 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Planning version contains a department that is not concerned by its examinations.';
            END IF;

            SELECT COUNT(*) INTO v_count
            FROM (
                SELECT DISTINCT p.department_id
                FROM exam_sittings es
                JOIN exam_sitting_groups esg ON esg.exam_sitting_id = es.id
                JOIN `groups` g ON g.id = esg.group_id
                JOIN programs p ON p.id = g.program_id
                WHERE es.planning_version_id = OLD.id
            ) required_departments
            LEFT JOIN planning_version_departments pvd
              ON pvd.planning_version_id = OLD.id
             AND pvd.department_id = required_departments.department_id
            WHERE pvd.department_id IS NULL;
            IF v_count > 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Every concerned department must be added to the planning version.';
            END IF;

            SELECT COUNT(*) INTO v_count
            FROM planning_version_departments pvd
            LEFT JOIN planning_approvals pa
              ON pa.planning_version_id = pvd.planning_version_id
             AND pa.department_id = pvd.department_id
            WHERE pvd.planning_version_id = OLD.id
              AND pa.id IS NULL;
            IF v_count > 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Every concerned department must have an approval record before submission.';
            END IF;

            SELECT COUNT(*) INTO v_count
            FROM planning_conflicts
            WHERE planning_version_id = OLD.id
              AND severity = 'ERROR'
              AND status = 'OPEN';
            IF v_count > 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Unresolved hard conflicts prevent submission.';
            END IF;

        ELSEIF OLD.status = 'SUBMITTED' AND NEW.status = 'APPROVED' THEN
            IF NOT (NEW.submitted_at <=> OLD.submitted_at) OR NEW.published_at IS NOT NULL THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Submission timestamp cannot change during approval.';
            END IF;
            SELECT COUNT(*) INTO v_count
            FROM planning_version_departments pvd
            LEFT JOIN planning_approvals pa
              ON pa.planning_version_id = pvd.planning_version_id
             AND pa.department_id = pvd.department_id
            WHERE pvd.planning_version_id = OLD.id
              AND (pa.id IS NULL OR pa.status <> 'APPROVED');
            IF v_count > 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'All concerned departments must approve the planning version.';
            END IF;

        ELSEIF OLD.status = 'SUBMITTED' AND NEW.status = 'REJECTED' THEN
            IF NOT (NEW.submitted_at <=> OLD.submitted_at) OR NEW.published_at IS NOT NULL THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Submission timestamp cannot change during rejection.';
            END IF;
            SELECT COUNT(*) INTO v_count
            FROM planning_approvals
            WHERE planning_version_id = OLD.id AND status = 'REJECTED';
            IF v_count = 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'At least one department must reject the planning version.';
            END IF;

        ELSEIF OLD.status = 'REJECTED' AND NEW.status = 'DRAFT' THEN
            SET NEW.submitted_at = NULL;
            SET NEW.published_at = NULL;

        ELSEIF OLD.status = 'APPROVED' AND NEW.status = 'PUBLISHED' THEN
            IF NOT (NEW.submitted_at <=> OLD.submitted_at) THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Submission timestamp is immutable.';
            END IF;
            -- uq_planning_versions_one_published prevents two PUBLISHED versions for one session.
            IF NEW.published_at IS NULL THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'published_at is required when publishing a planning version.';
            END IF;
            SELECT COUNT(*) INTO v_count
            FROM planning_version_departments pvd
            LEFT JOIN planning_approvals pa
              ON pa.planning_version_id = pvd.planning_version_id
             AND pa.department_id = pvd.department_id
            WHERE pvd.planning_version_id = OLD.id
              AND (pa.id IS NULL OR pa.status <> 'APPROVED');
            IF v_count > 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Publication requires approval from every concerned department.';
            END IF;
            SELECT COUNT(*) INTO v_count
            FROM planning_conflicts
            WHERE planning_version_id = OLD.id
              AND severity = 'ERROR' AND status = 'OPEN';
            IF v_count > 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Unresolved hard conflicts prevent publication.';
            END IF;

        ELSEIF OLD.status = 'PUBLISHED' AND NEW.status = 'ARCHIVED' THEN
            SELECT COUNT(*) INTO v_count
            FROM exam_sessions
            WHERE id = OLD.exam_session_id AND published_version_id = OLD.id;
            IF v_count > 0 THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Clear or replace the session published pointer before archiving its current version.';
            END IF;
            IF NOT (NEW.submitted_at <=> OLD.submitted_at) THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Submission timestamp is immutable.';
            END IF;
            -- The published schedule is retained as immutable history.
            SET NEW.published_at = OLD.published_at;

        ELSE
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Invalid planning version status transition.';
        END IF;
    END IF;
END$$

CREATE TRIGGER trg_planning_versions_before_delete
BEFORE DELETE ON planning_versions
FOR EACH ROW
BEGIN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Planning versions cannot be deleted; archive them instead.';
END$$

-- The published pointer must only reference a version that is already PUBLISHED.
CREATE TRIGGER trg_exam_sessions_published_version_insert
BEFORE INSERT ON exam_sessions
FOR EACH ROW
BEGIN
    IF NEW.published_version_id IS NOT NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A new examination session cannot reference a published version during creation.';
    END IF;
END$$

CREATE TRIGGER trg_exam_sessions_published_version_update
BEFORE UPDATE ON exam_sessions
FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    IF NEW.published_version_id IS NOT NULL THEN
        SELECT status INTO v_status
        FROM planning_versions
        WHERE id = NEW.published_version_id
          AND exam_session_id = NEW.id;
        IF v_status IS NULL OR v_status <> 'PUBLISHED' THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'The session published_version_id must reference a PUBLISHED version of the same session.';
        END IF;
    END IF;
END$$

-- Department approval rows may be prepared while the version is DRAFT and
-- reviewed only while it is SUBMITTED.
CREATE TRIGGER trg_planning_approvals_before_insert
BEFORE INSERT ON planning_approvals
FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT status INTO v_status FROM planning_versions WHERE id = NEW.planning_version_id;
    IF v_status NOT IN ('DRAFT', 'SUBMITTED') THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Approvals can only be prepared in DRAFT or reviewed in SUBMITTED state.';
    END IF;
    IF NEW.status <> 'PENDING' OR NEW.reviewed_by IS NOT NULL OR NEW.reviewed_at IS NOT NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A new department approval must start as PENDING.';
    END IF;
END$$

CREATE TRIGGER trg_planning_approvals_before_update
BEFORE UPDATE ON planning_approvals
FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    DECLARE v_is_department_head INT DEFAULT 0;
    SELECT status INTO v_status FROM planning_versions WHERE id = OLD.planning_version_id;
    IF NEW.planning_version_id <> OLD.planning_version_id OR NEW.department_id <> OLD.department_id THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Approval identity fields are immutable.';
    END IF;

    IF v_status = 'DRAFT' AND OLD.status IN ('APPROVED', 'REJECTED') AND NEW.status = 'PENDING' THEN
        IF NEW.reviewed_by IS NOT NULL OR NEW.reviewed_at IS NOT NULL OR NEW.comment IS NOT NULL THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Reset approvals must clear reviewer metadata and comments.';
        END IF;
    ELSE
        IF v_status <> 'SUBMITTED' THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Department approvals can only be reviewed while the version is SUBMITTED.';
        END IF;
        IF OLD.status <> 'PENDING' OR NEW.status NOT IN ('APPROVED', 'REJECTED') THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A pending approval can be reviewed only once.';
        END IF;
        IF NEW.reviewed_by IS NULL OR NEW.reviewed_at IS NULL THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'reviewed_by and reviewed_at are required.';
        END IF;
        SELECT COUNT(*) INTO v_is_department_head
        FROM user_roles ur
        JOIN roles r ON r.id = ur.role_id
        WHERE ur.user_id = NEW.reviewed_by
          AND ur.department_id = NEW.department_id
          AND r.name = 'DEPARTMENT_HEAD';
        IF v_is_department_head = 0 THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Reviewer must have the DEPARTMENT_HEAD role for this department.';
        END IF;
        IF NEW.status = 'REJECTED' AND (NEW.comment IS NULL OR CHAR_LENGTH(TRIM(NEW.comment)) = 0) THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A rejection requires a non-empty comment.';
        END IF;
    END IF;
END$$

CREATE TRIGGER trg_planning_approvals_before_delete
BEFORE DELETE ON planning_approvals
FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT status INTO v_status FROM planning_versions WHERE id = OLD.planning_version_id;
    IF v_status <> 'DRAFT' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Approval records cannot be deleted after submission.';
    END IF;
END$$

-- Prevent modification of the core schedule after submission. These guards
-- protect direct SQL access as well as ordinary application writes.
CREATE TRIGGER trg_exam_sittings_before_delete
BEFORE DELETE ON exam_sittings FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT status INTO v_status FROM planning_versions WHERE id = OLD.planning_version_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only draft sittings can be deleted.'; END IF;
END$$
CREATE TRIGGER trg_exam_sitting_groups_before_insert
BEFORE INSERT ON exam_sitting_groups FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT pv.status INTO v_status FROM exam_sittings es JOIN planning_versions pv ON pv.id=es.planning_version_id WHERE es.id=NEW.exam_sitting_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only draft sitting groups can be added.'; END IF;
END$$
CREATE TRIGGER trg_exam_sitting_groups_before_update
BEFORE UPDATE ON exam_sitting_groups FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT pv.status INTO v_status FROM exam_sittings es JOIN planning_versions pv ON pv.id=es.planning_version_id WHERE es.id=OLD.exam_sitting_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only draft sitting groups can be modified.'; END IF;
END$$
CREATE TRIGGER trg_exam_sitting_groups_before_delete
BEFORE DELETE ON exam_sitting_groups FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT pv.status INTO v_status FROM exam_sittings es JOIN planning_versions pv ON pv.id=es.planning_version_id WHERE es.id=OLD.exam_sitting_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only draft sitting groups can be deleted.'; END IF;
END$$
CREATE TRIGGER trg_exam_sitting_students_before_update
BEFORE UPDATE ON exam_sitting_students FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT status INTO v_status FROM planning_versions WHERE id=OLD.planning_version_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only draft participant snapshots can be modified.'; END IF;
END$$
CREATE TRIGGER trg_exam_sitting_students_before_delete
BEFORE DELETE ON exam_sitting_students FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT status INTO v_status FROM planning_versions WHERE id=OLD.planning_version_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only draft participant snapshots can be deleted.'; END IF;
END$$
CREATE TRIGGER trg_sitting_rooms_before_delete
BEFORE DELETE ON sitting_rooms FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT status INTO v_status FROM planning_versions WHERE id=OLD.planning_version_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only draft room allocations can be deleted.'; END IF;
END$$
CREATE TRIGGER trg_student_room_assignments_before_insert
BEFORE INSERT ON student_room_assignments FOR EACH ROW
BEGIN
    DECLARE v_capacity INT UNSIGNED;
    DECLARE v_existing INT UNSIGNED;
    DECLARE v_version_status VARCHAR(20);
    SELECT sr.room_capacity_snapshot, pv.status
      INTO v_capacity, v_version_status
    FROM sitting_rooms sr
    JOIN exam_sittings es ON es.id=sr.exam_sitting_id
    JOIN planning_versions pv ON pv.id=es.planning_version_id
    WHERE sr.id=NEW.sitting_room_id;
    IF v_version_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only draft room allocations can be modified.'; END IF;
    SELECT COUNT(*) INTO v_existing FROM student_room_assignments WHERE sitting_room_id=NEW.sitting_room_id;
    IF v_existing + 1 > v_capacity THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Room capacity would be exceeded.';
    END IF;
END$$
CREATE TRIGGER trg_student_room_assignments_before_update
BEFORE UPDATE ON student_room_assignments FOR EACH ROW
BEGIN
    DECLARE v_version_status VARCHAR(20);
    DECLARE v_capacity INT UNSIGNED;
    DECLARE v_existing INT UNSIGNED;
    SELECT sr.room_capacity_snapshot, pv.status
      INTO v_capacity, v_version_status
    FROM sitting_rooms sr
    JOIN exam_sittings es ON es.id=sr.exam_sitting_id
    JOIN planning_versions pv ON pv.id=es.planning_version_id
    WHERE sr.id=NEW.sitting_room_id;
    IF v_version_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only draft room allocations can be modified.'; END IF;
    SELECT COUNT(*) INTO v_existing FROM student_room_assignments WHERE sitting_room_id=NEW.sitting_room_id AND id<>OLD.id;
    IF v_existing + 1 > v_capacity THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Room capacity would be exceeded.';
    END IF;
END$$
CREATE TRIGGER trg_student_room_assignments_before_delete
BEFORE DELETE ON student_room_assignments FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT pv.status INTO v_status FROM exam_sittings es JOIN planning_versions pv ON pv.id=es.planning_version_id WHERE es.id=OLD.exam_sitting_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only draft student room assignments can be deleted.'; END IF;
END$$
CREATE TRIGGER trg_invigilator_assignments_before_delete
BEFORE DELETE ON invigilator_assignments FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT status INTO v_status FROM planning_versions WHERE id=OLD.planning_version_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only draft invigilator assignments can be deleted.'; END IF;
END$$

CREATE TRIGGER trg_sitting_rooms_validate_snapshot_insert
BEFORE INSERT ON sitting_rooms FOR EACH ROW
BEGIN
    DECLARE v_capacity INT UNSIGNED;
    SELECT capacity INTO v_capacity FROM rooms WHERE id=NEW.room_id;
    IF NEW.room_capacity_snapshot <> v_capacity THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Room capacity snapshot must match the current room capacity.';
    END IF;
END$$
CREATE TRIGGER trg_sitting_rooms_validate_snapshot_update
BEFORE UPDATE ON sitting_rooms FOR EACH ROW
BEGIN
    DECLARE v_capacity INT UNSIGNED;
    SELECT capacity INTO v_capacity FROM rooms WHERE id=NEW.room_id;
    IF NEW.room_capacity_snapshot <> v_capacity THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Room capacity snapshot must match the current room capacity.';
    END IF;
END$$

-- Additional guards for tables with direct planning_version_id references.
CREATE TRIGGER trg_exam_sittings_before_insert_guard
BEFORE INSERT ON exam_sittings FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT status INTO v_status FROM planning_versions WHERE id=NEW.planning_version_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Sittings can only be added to draft versions.'; END IF;
END$$
CREATE TRIGGER trg_exam_sittings_before_update_guard
BEFORE UPDATE ON exam_sittings FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT status INTO v_status FROM planning_versions WHERE id=OLD.planning_version_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only draft sittings can be modified.'; END IF;
END$$
CREATE TRIGGER trg_exam_sitting_students_before_insert_guard
BEFORE INSERT ON exam_sitting_students FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT status INTO v_status FROM planning_versions WHERE id=NEW.planning_version_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Participants can only be added to draft versions.'; END IF;
END$$
CREATE TRIGGER trg_sitting_rooms_before_insert_guard
BEFORE INSERT ON sitting_rooms FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT status INTO v_status FROM planning_versions WHERE id=NEW.planning_version_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Rooms can only be allocated in draft versions.'; END IF;
END$$
CREATE TRIGGER trg_sitting_rooms_before_update_guard
BEFORE UPDATE ON sitting_rooms FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT status INTO v_status FROM planning_versions WHERE id=OLD.planning_version_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only draft room allocations can be modified.'; END IF;
END$$
CREATE TRIGGER trg_invigilator_assignments_before_insert_guard
BEFORE INSERT ON invigilator_assignments FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT status INTO v_status FROM planning_versions WHERE id=NEW.planning_version_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Invigilators can only be assigned in draft versions.'; END IF;
END$$
CREATE TRIGGER trg_invigilator_assignments_before_update_guard
BEFORE UPDATE ON invigilator_assignments FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT status INTO v_status FROM planning_versions WHERE id=OLD.planning_version_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only draft invigilator assignments can be modified.'; END IF;
END$$

-- Version-to-department snapshots can only be prepared while the version is DRAFT.
CREATE TRIGGER trg_version_rules_before_insert
BEFORE INSERT ON planning_version_rules FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT status INTO v_status FROM planning_versions WHERE id=NEW.planning_version_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Rule snapshots can only be added to draft versions.'; END IF;
END$$
CREATE TRIGGER trg_version_rules_before_update
BEFORE UPDATE ON planning_version_rules FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT status INTO v_status FROM planning_versions WHERE id=OLD.planning_version_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Rule snapshots are immutable after submission.'; END IF;
END$$
CREATE TRIGGER trg_version_rules_before_delete
BEFORE DELETE ON planning_version_rules FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT status INTO v_status FROM planning_versions WHERE id=OLD.planning_version_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Rule snapshots cannot be deleted after submission.'; END IF;
END$$
CREATE TRIGGER trg_version_invigilator_rules_before_insert
BEFORE INSERT ON planning_version_invigilator_rules FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT status INTO v_status FROM planning_versions WHERE id=NEW.planning_version_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Invigilator rule snapshots can only be added to draft versions.'; END IF;
END$$
CREATE TRIGGER trg_version_invigilator_rules_before_update
BEFORE UPDATE ON planning_version_invigilator_rules FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT status INTO v_status FROM planning_versions WHERE id=OLD.planning_version_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Invigilator rule snapshots are immutable after submission.'; END IF;
END$$
CREATE TRIGGER trg_version_invigilator_rules_before_delete
BEFORE DELETE ON planning_version_invigilator_rules FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT status INTO v_status FROM planning_versions WHERE id=OLD.planning_version_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Invigilator rule snapshots cannot be deleted after submission.'; END IF;
END$$

CREATE TRIGGER trg_version_departments_before_insert
BEFORE INSERT ON planning_version_departments FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT status INTO v_status FROM planning_versions WHERE id=NEW.planning_version_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Concerned departments can only be set on a draft version.'; END IF;
END$$
CREATE TRIGGER trg_version_departments_before_update
BEFORE UPDATE ON planning_version_departments FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT status INTO v_status FROM planning_versions WHERE id=OLD.planning_version_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Concerned department snapshots are immutable after submission.'; END IF;
END$$
CREATE TRIGGER trg_version_departments_before_delete
BEFORE DELETE ON planning_version_departments FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT status INTO v_status FROM planning_versions WHERE id=OLD.planning_version_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Concerned department snapshots cannot be deleted after submission.'; END IF;
END$$

-- Audit history is append-only.
CREATE TRIGGER trg_planning_conflicts_before_insert
BEFORE INSERT ON planning_conflicts FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT status INTO v_status FROM planning_versions WHERE id=NEW.planning_version_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Conflicts can only be recorded while a version is in DRAFT.'; END IF;
END$$
CREATE TRIGGER trg_planning_conflicts_before_update
BEFORE UPDATE ON planning_conflicts FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT status INTO v_status FROM planning_versions WHERE id=OLD.planning_version_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Conflicts are immutable after submission.'; END IF;
END$$
CREATE TRIGGER trg_planning_conflicts_before_delete
BEFORE DELETE ON planning_conflicts FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT status INTO v_status FROM planning_versions WHERE id=OLD.planning_version_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Conflicts cannot be deleted after submission.'; END IF;
END$$
CREATE TRIGGER trg_generation_runs_before_insert
BEFORE INSERT ON planning_generation_runs FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT status INTO v_status FROM planning_versions WHERE id=NEW.planning_version_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Generation runs can only be started for a draft version.'; END IF;
END$$
CREATE TRIGGER trg_generation_runs_before_update
BEFORE UPDATE ON planning_generation_runs FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT status INTO v_status FROM planning_versions WHERE id=OLD.planning_version_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Generation runs are immutable after submission.'; END IF;
END$$
CREATE TRIGGER trg_generation_runs_before_delete
BEFORE DELETE ON planning_generation_runs FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    SELECT status INTO v_status FROM planning_versions WHERE id=OLD.planning_version_id;
    IF v_status <> 'DRAFT' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Generation runs cannot be deleted after submission.'; END IF;
END$$

CREATE TRIGGER trg_planning_change_logs_no_update
BEFORE UPDATE ON planning_change_logs FOR EACH ROW
BEGIN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Planning change logs are append-only.';
END$$
CREATE TRIGGER trg_planning_change_logs_no_delete
BEFORE DELETE ON planning_change_logs FOR EACH ROW
BEGIN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Planning change logs cannot be deleted.';
END$$

DELIMITER ;

-- ============================================================================
-- END OF SCHEMA
-- ============================================================================

-- Backend requirements that remain mandatory:
-- 1. Use transactions and SELECT ... FOR UPDATE on the affected planning
--    version, student, room and teacher before assigning resources. This
--    serializes concurrent allocation attempts.
-- 2. Validate conflicts against the version being edited and the currently
--    published versions of other sessions. The submission trigger validates
--    conflicts inside the candidate version; cross-session active-plan checks
--    must be done by the backend in the same publication transaction.
-- 3. The scheduling engine optimizes invigilator fairness; SQL does not choose
--    a fair assignment automatically.
-- 4. Session year/timezone/date range, working days, calendar exceptions, time
--    windows and invigilator requirement ranges are locked once a version leaves
--    DRAFT. Session scheduling rules and invigilator rules are also copied into
--    version snapshots. Populate snapshots, concerned departments and PENDING
--    approval rows before submit.
--    After a rejection, return the version to DRAFT and reset every approval
--    row to PENDING (clear reviewed_by, reviewed_at and comment) before resubmitting.
-- 5. Set submitted_at/published_at in the same transaction as each transition.
-- 6. To replace a published version, clear the session pointer, archive the old
--    version, publish the approved replacement, then point the session to it,
--    all inside one transaction. Set the pointer only to a PUBLISHED version.
-- 7. The CI datasets belong in the repository; planning_generation_runs stores
--    execution metadata and performance measurements, not the datasets.
-- 8. All examination DATE/TIME and *_datetime_local values use the session's
--    university-local timezone. created_at/updated_at values are UTC.
