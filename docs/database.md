# DATABASE.md — Examination Planning Platform

## 1. Purpose

This document defines the target relational database architecture for the University Examination Planning Platform.

The database supports:

- Examination sessions (S1, S2, resit).
- Examination calendars and configurable scheduling rules.
- Academic modules and participating groups.
- Room allocation and student distribution.
- Invigilator allocation and workload management.
- Conflict detection.
- Department-level planning approval.
- Student and invigilator convocations.
- Seating plans and attendance sheets.
- PDF and Excel exports.
- Planning versioning and audit history.
- Scheduling generation performance monitoring.

The platform focuses exclusively on examination planning.

**Out of scope:**

- Examination subjects and question papers.
- Grading and marking.
- Student examination results.
- Correction workflows.

## 2. Database technology and conventions

| Property | Decision |
|---|---|
| DBMS | MySQL 8.0.16+ |
| Storage engine | InnoDB |
| Character set | utf8mb4 |
| Collation | utf8mb4_0900_ai_ci |
| Naming convention | snake_case |
| Primary keys | BIGINT UNSIGNED |
| Foreign keys | Required wherever applicable |
| Timestamps | UTC |
| Database migrations | Mandatory |

Use InnoDB for transaction and foreign-key support.

MySQL 8.0.16+ is required because this design relies on enforced `CHECK` constraints.

All date and time values must follow a consistent timezone policy. Store timestamps in UTC and use the university's configured local timezone when interpreting examination dates and time slots.

Use database migrations to manage schema changes. Never modify the production schema manually.

## 3. Confirmed business decisions

These decisions are mandatory and must be respected by the database, backend, scheduling engine and frontend.

### 3.1 One common sitting for all groups concerned by an exam

An exam can concern several academic groups.

**All groups associated with the same exam take it simultaneously.**

Example:

| Property | Value |
|---|---|
| Exam | Database Systems |
| Groups | L2 G1, L2 G2, L2 G3 |
| Date | 15 June |
| Start | 09:00 |
| End | 10:30 |
| Rooms | A101, A102, A103 |

The exam has one `exam_sitting` in a planning version.

The sitting can use multiple rooms, and students from all participating groups are distributed between those rooms.

Consequences:

- One exam has at most one sitting in a planning version.
- All associated groups share the same date and time.
- Multiple rooms can be allocated to the same sitting.
- Each student must be assigned to one room for that sitting.
- Student conflict detection must operate at individual student level.
- A group can be split across several rooms.

### 3.2 One group per student per academic year

A student belongs to exactly one academic group during a given academic year.

This is enforced by:

```sql
UNIQUE (student_id, academic_year_id)
```

The same student can belong to a different group in another academic year.

### 3.3 Planning versions

A planning version represents an independent state of an examination schedule.

A published version must remain historically stable even if the university modifies:

- Student names or registrations.
- Group names.
- Module information.
- Room names or capacities.
- Teacher information.

Every planning version must preserve the relevant snapshot data.

Published versions are immutable. Any modification to a published plan requires a new version.

## 4. Database domains

| Domain | Main tables |
|---|---|
| Authentication and authorization | users, roles, permissions, user_roles, role_permissions |
| Academic structure | departments, programs, academic_years, groups, students, group_students, teachers, modules |
| Examination configuration | exam_sessions, session_working_days, session_calendar_dates, session_time_windows, session_rules |
| Resource management | rooms, room_unavailabilities, teacher_unavailabilities |
| Examination definition | exams, exam_groups |
| Planning and versioning | planning_versions, exam_sittings, exam_sitting_groups, exam_sitting_students |
| Room and student allocation | sitting_rooms, student_room_assignments |
| Invigilator allocation | invigilator_requirement_rules, invigilator_assignments |
| Approval | planning_approvals |
| Documents | generated_documents, generated_document_rooms, convocations, invigilator_convocations |
| Attendance | attendance_records |
| Monitoring and history | planning_conflicts, planning_generation_runs, planning_change_logs |

---

# 5. Database schema

## 5.1 Authentication and authorization

### users

Stores all platform accounts.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| first_name | VARCHAR(100) | NOT NULL |
| last_name | VARCHAR(100) | NOT NULL |
| email | VARCHAR(255) | NOT NULL, UNIQUE |
| password_hash | VARCHAR(255) | NOT NULL |
| is_active | BOOLEAN | NOT NULL DEFAULT TRUE |
| email_verified_at | DATETIME | NULL |
| created_at | DATETIME | NOT NULL |
| updated_at | DATETIME | NOT NULL |

Passwords must be stored using secure password hashing. Plaintext passwords must never be stored.

### roles

Examples:

- SYSTEM_ADMIN
- EXAM_ADMIN
- DEPARTMENT_HEAD
- TEACHER
- STUDENT

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| name | VARCHAR(80) | NOT NULL, UNIQUE |
| description | VARCHAR(255) | NULL |

### permissions

Stores individual application permissions.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| name | VARCHAR(100) | NOT NULL, UNIQUE |
| description | VARCHAR(255) | NULL |

### user_roles

Associates users with roles, optionally scoped to a department.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| user_id | BIGINT UNSIGNED | FK → users |
| role_id | BIGINT UNSIGNED | FK → roles |
| department_id | BIGINT UNSIGNED | FK → departments, NULL |
| created_at | DATETIME | NOT NULL |

A user can have multiple roles.

A role can be global or department-scoped.

**MySQL uniqueness requirement:** because a normal unique index allows multiple NULL values, use a generated scope column such as:

```sql
scope_department_id BIGINT UNSIGNED
GENERATED ALWAYS AS (IFNULL(department_id, 0)) STORED
```

Then enforce:

```sql
UNIQUE (user_id, role_id, scope_department_id)
```

Reserve department ID `0` for the global scope.

### role_permissions

| Column | Type | Constraints |
|---|---|---|
| role_id | BIGINT UNSIGNED | PK, FK → roles |
| permission_id | BIGINT UNSIGNED | PK, FK → permissions |

## 5.2 Academic structure

### departments

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| name | VARCHAR(150) | NOT NULL |
| code | VARCHAR(30) | NOT NULL, UNIQUE |
| created_at | DATETIME | NOT NULL |

### programs

Represents academic programs or specialities.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| department_id | BIGINT UNSIGNED | FK → departments |
| name | VARCHAR(150) | NOT NULL |
| code | VARCHAR(30) | NOT NULL |
| created_at | DATETIME | NOT NULL |

Unique constraint: `(department_id, code)`.

### academic_years

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| label | VARCHAR(20) | NOT NULL, UNIQUE |
| start_date | DATE | NOT NULL |
| end_date | DATE | NOT NULL |

Example: `2026-2027`.

Constraint:

```sql
CHECK (start_date < end_date)
```

### groups

Represents academic groups such as L2 G1 or M1 GL G2.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| program_id | BIGINT UNSIGNED | FK → programs |
| academic_year_id | BIGINT UNSIGNED | FK → academic_years |
| name | VARCHAR(100) | NOT NULL |
| code | VARCHAR(30) | NOT NULL |
| created_at | DATETIME | NOT NULL |

Unique constraints:

```sql
UNIQUE (academic_year_id, program_id, code)
UNIQUE (id, academic_year_id)
```

The second unique key allows composite foreign-key references that guarantee academic-year consistency.

### students

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| user_id | BIGINT UNSIGNED | FK → users, UNIQUE |
| student_number | VARCHAR(50) | NOT NULL, UNIQUE |
| created_at | DATETIME | NOT NULL |

### group_students

Stores student membership in academic groups.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| student_id | BIGINT UNSIGNED | FK → students |
| group_id | BIGINT UNSIGNED | FK → groups |
| academic_year_id | BIGINT UNSIGNED | FK → academic_years |
| created_at | DATETIME | NOT NULL |

Mandatory constraints:

```sql
UNIQUE (student_id, academic_year_id)
UNIQUE (student_id, group_id, academic_year_id)
```

Composite foreign key:

```sql
FOREIGN KEY (group_id, academic_year_id)
REFERENCES groups (id, academic_year_id)
```

This guarantees that the membership's academic year is the same as the group's academic year.

The first unique constraint guarantees that a student cannot belong to two groups during the same academic year.

### teachers

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| user_id | BIGINT UNSIGNED | FK → users, UNIQUE |
| employee_number | VARCHAR(50) | NULL, UNIQUE |
| created_at | DATETIME | NOT NULL |

### modules

Represents academic modules that can have examinations.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| program_id | BIGINT UNSIGNED | FK → programs |
| code | VARCHAR(30) | NOT NULL |
| name | VARCHAR(150) | NOT NULL |
| semester | VARCHAR(20) | NULL |
| created_at | DATETIME | NOT NULL |

Unique constraints:

```sql
UNIQUE (program_id, code)
UNIQUE (id, program_id)
```

The backend must verify that an exam's module is compatible with all participating groups. This validation belongs to the academic-domain service because a module may have more complex academic relationships than a simple group-to-program equality.

## 5.3 Examination sessions and calendar

### exam_sessions

Represents an examination period, such as S1, S2 or resit examinations.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| academic_year_id | BIGINT UNSIGNED | FK → academic_years |
| name | VARCHAR(150) | NOT NULL |
| session_type | ENUM | 'S1', 'S2', 'RESIT', 'OTHER' |
| start_date | DATE | NOT NULL |
| end_date | DATE | NOT NULL |
| status | ENUM | 'DRAFT', 'CONFIGURED', 'IN_PROGRESS', 'CLOSED' |
| published_version_id | BIGINT UNSIGNED | NULL |
| created_by | BIGINT UNSIGNED | FK → users |
| created_at | DATETIME | NOT NULL |
| updated_at | DATETIME | NOT NULL |

Mandatory constraints:

```sql
CHECK (start_date <= end_date)
UNIQUE (id, academic_year_id)
```

When `published_version_id` is not NULL, enforce that it belongs to the same session using a composite foreign key:

```sql
FOREIGN KEY (published_version_id, id)
REFERENCES planning_versions (id, exam_session_id)
```

The referenced `planning_versions` table must have:

```sql
UNIQUE (id, exam_session_id)
```

Only one version is identified as the current published version for a session.

### session_working_days

Defines the days on which examinations may be scheduled.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| exam_session_id | BIGINT UNSIGNED | FK → exam_sessions |
| day_of_week | TINYINT UNSIGNED | NOT NULL |

Constraint:

```sql
UNIQUE (exam_session_id, day_of_week)
CHECK (day_of_week BETWEEN 1 AND 7)
```

Use ISO numbering: Monday = 1, Sunday = 7.

### session_calendar_dates

Stores specific calendar exceptions, including holidays and exceptional examination days.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| exam_session_id | BIGINT UNSIGNED | FK → exam_sessions |
| calendar_date | DATE | NOT NULL |
| is_exam_day | BOOLEAN | NOT NULL |
| reason | VARCHAR(255) | NULL |

Constraint:

```sql
UNIQUE (exam_session_id, calendar_date)
```

A specific calendar-date entry overrides the weekly working-day configuration for that date.

### session_time_windows

Defines available examination time windows.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| exam_session_id | BIGINT UNSIGNED | FK → exam_sessions |
| name | VARCHAR(80) | NOT NULL |
| start_time | TIME | NOT NULL |
| end_time | TIME | NOT NULL |

Constraint:

```sql
CHECK (start_time < end_time)
```

### session_rules

Stores typed, configurable scheduling rules.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| exam_session_id | BIGINT UNSIGNED | FK → exam_sessions |
| rule_code | VARCHAR(80) | NOT NULL |
| value_type | ENUM | 'INTEGER', 'BOOLEAN', 'TEXT' |
| integer_value | BIGINT | NULL |
| boolean_value | BOOLEAN | NULL |
| text_value | VARCHAR(255) | NULL |
| is_active | BOOLEAN | NOT NULL DEFAULT TRUE |
| created_at | DATETIME | NOT NULL |

Constraint:

```sql
UNIQUE (exam_session_id, rule_code)
```

Use a `CHECK` constraint to ensure that exactly one value column is populated and that it matches `value_type`.

Examples:

| rule_code | value_type | Example |
|---|---|---|
| MAX_EXAMS_PER_GROUP_PER_DAY | INTEGER | 1 |
| MIN_INTERVAL_MINUTES | INTEGER | 120 |
| MAX_DAILY_EXAM_DURATION_MINUTES | INTEGER | 240 |
| ALLOW_WEEKEND_EXAMS | BOOLEAN | FALSE |

Rule definitions and their valid ranges must be documented in the backend.

Do not store all scheduling rules in one generic JSON column.

## 5.4 Rooms and availability

### rooms

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| name | VARCHAR(100) | NOT NULL |
| building | VARCHAR(100) | NULL |
| capacity | INT UNSIGNED | NOT NULL |
| room_type | VARCHAR(50) | NULL |
| is_active | BOOLEAN | NOT NULL DEFAULT TRUE |
| created_at | DATETIME | NOT NULL |

Constraint:

```sql
CHECK (capacity > 0)
```

Room names should be unique within their building.

### room_unavailabilities

Stores periods when a room cannot be used.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| room_id | BIGINT UNSIGNED | FK → rooms |
| start_datetime | DATETIME | NOT NULL |
| end_datetime | DATETIME | NOT NULL |
| reason | VARCHAR(255) | NULL |

Constraint:

```sql
CHECK (start_datetime < end_datetime)
```

### teacher_unavailabilities

Stores teacher unavailability periods.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| teacher_id | BIGINT UNSIGNED | FK → teachers |
| start_datetime | DATETIME | NOT NULL |
| end_datetime | DATETIME | NOT NULL |
| reason | VARCHAR(255) | NULL |
| status | ENUM | 'PENDING', 'APPROVED', 'REJECTED' |
| created_at | DATETIME | NOT NULL |

Constraint:

```sql
CHECK (start_datetime < end_datetime)
```

Only approved unavailability periods prevent an invigilator assignment.

## 5.5 Exams and participating groups

### exams

Represents an examination associated with an academic module.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| exam_session_id | BIGINT UNSIGNED | FK → exam_sessions |
| academic_year_id | BIGINT UNSIGNED | FK → academic_years |
| module_id | BIGINT UNSIGNED | FK → modules |
| duration_minutes | SMALLINT UNSIGNED | NOT NULL |
| exam_type | VARCHAR(50) | NULL |
| notes | TEXT | NULL |
| created_at | DATETIME | NOT NULL |

Mandatory constraints:

```sql
CHECK (duration_minutes > 0)
UNIQUE (id, academic_year_id)
UNIQUE (id, exam_session_id, academic_year_id)

FOREIGN KEY (exam_session_id, academic_year_id)
REFERENCES exam_sessions (id, academic_year_id)
```

An exam belongs to exactly one examination session and academic year.

### exam_groups

Associates the groups concerned by an exam.

| Column | Type | Constraints |
|---|---|---|
| exam_id | BIGINT UNSIGNED | PK, FK → exams |
| group_id | BIGINT UNSIGNED | PK, FK → groups |
| academic_year_id | BIGINT UNSIGNED | NOT NULL |

Mandatory unique key:

```sql
UNIQUE (exam_id, academic_year_id, group_id)
```

Composite foreign keys:

```sql
FOREIGN KEY (exam_id, academic_year_id)
REFERENCES exams (id, academic_year_id)

FOREIGN KEY (group_id, academic_year_id)
REFERENCES groups (id, academic_year_id)
```

Business rules:

- An exam must concern at least one group.
- All participating groups must belong to the academic year of the examination session.
- All participating groups take the same exam simultaneously.
- Module-to-group academic compatibility must be verified by the backend.

## 5.6 Planning versions

### planning_versions

Represents a complete version of an examination plan.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| exam_session_id | BIGINT UNSIGNED | FK → exam_sessions |
| version_number | INT UNSIGNED | NOT NULL |
| status | ENUM | 'DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'PUBLISHED', 'ARCHIVED' |
| created_by | BIGINT UNSIGNED | FK → users |
| created_at | DATETIME | NOT NULL |
| submitted_at | DATETIME | NULL |
| published_at | DATETIME | NULL |
| notes | TEXT | NULL |

Mandatory constraints:

```sql
UNIQUE (exam_session_id, version_number)
UNIQUE (id, exam_session_id)
```

A planning version belongs to exactly one examination session.

A version contains its own:

- Examination sittings.
- Participating groups.
- Expected students.
- Room allocations.
- Student room assignments.
- Invigilator assignments.

A new version must be created when a published plan needs modification.

Published versions are immutable.

## 5.7 Examination sittings and historical participants

### exam_sittings

Represents the actual scheduled occurrence of an exam in a specific planning version.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| planning_version_id | BIGINT UNSIGNED | FK → planning_versions |
| exam_session_id | BIGINT UNSIGNED | NOT NULL |
| exam_id | BIGINT UNSIGNED | NOT NULL |
| academic_year_id | BIGINT UNSIGNED | NOT NULL |
| exam_date | DATE | NOT NULL |
| start_time | TIME | NOT NULL |
| end_time | TIME | NOT NULL |
| module_code_snapshot | VARCHAR(30) | NOT NULL |
| module_name_snapshot | VARCHAR(150) | NOT NULL |
| duration_minutes_snapshot | SMALLINT UNSIGNED | NOT NULL |
| created_at | DATETIME | NOT NULL |

Mandatory constraints:

```sql
UNIQUE (planning_version_id, exam_id)
UNIQUE (id, exam_id, academic_year_id)

FOREIGN KEY (planning_version_id, exam_session_id)
REFERENCES planning_versions (id, exam_session_id)

FOREIGN KEY (exam_id, exam_session_id, academic_year_id)
REFERENCES exams (id, exam_session_id, academic_year_id)

CHECK (start_time < end_time)
CHECK (duration_minutes_snapshot > 0)
```

These relationships guarantee that the exam and its planning version belong to the same examination session.

The unique constraint guarantees that one exam can have only one sitting per planning version.

All participating groups share this sitting.

### exam_sitting_groups

Stores the groups participating in a sitting, including historical names and identifiers.

| Column | Type | Constraints |
|---|---|---|
| exam_sitting_id | BIGINT UNSIGNED | PK, FK → exam_sittings |
| exam_id | BIGINT UNSIGNED | NOT NULL |
| academic_year_id | BIGINT UNSIGNED | NOT NULL |
| group_id | BIGINT UNSIGNED | PK, FK → groups |
| group_name_snapshot | VARCHAR(100) | NOT NULL |
| group_code_snapshot | VARCHAR(30) | NOT NULL |

Mandatory constraints:

```sql
UNIQUE (exam_sitting_id, academic_year_id, group_id)
```

Composite foreign keys:

```sql
FOREIGN KEY (exam_sitting_id, exam_id, academic_year_id)
REFERENCES exam_sittings (id, exam_id, academic_year_id)

FOREIGN KEY (exam_id, academic_year_id, group_id)
REFERENCES exam_groups (exam_id, academic_year_id, group_id)
```

These constraints guarantee that a sitting contains only groups registered for its corresponding exam.

### exam_sitting_students

Stores the expected students for a specific sitting.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| exam_sitting_id | BIGINT UNSIGNED | FK → exam_sittings |
| academic_year_id | BIGINT UNSIGNED | NOT NULL |
| group_id | BIGINT UNSIGNED | NOT NULL |
| student_id | BIGINT UNSIGNED | FK → students |
| student_number_snapshot | VARCHAR(50) | NOT NULL |
| full_name_snapshot | VARCHAR(200) | NOT NULL |
| group_name_snapshot | VARCHAR(100) | NOT NULL |
| created_at | DATETIME | NOT NULL |

Mandatory constraints:

```sql
UNIQUE (exam_sitting_id, student_id)
UNIQUE (id, exam_sitting_id)
```

Composite foreign keys:

```sql
FOREIGN KEY (exam_sitting_id, academic_year_id, group_id)
REFERENCES exam_sitting_groups (exam_sitting_id, academic_year_id, group_id)

FOREIGN KEY (student_id, group_id, academic_year_id)
REFERENCES group_students (student_id, group_id, academic_year_id)
```

These constraints guarantee that:

- The student belongs to the specified group.
- The group participates in the relevant sitting.
- The student belongs to the correct academic year.
- A student appears only once in a sitting.

This table is the authoritative list of expected participants for an exam in a planning version.

## 5.8 Room allocation

### sitting_rooms

Associates an examination sitting with one or more rooms.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| exam_sitting_id | BIGINT UNSIGNED | FK → exam_sittings |
| room_id | BIGINT UNSIGNED | FK → rooms |
| room_name_snapshot | VARCHAR(100) | NOT NULL |
| room_capacity_snapshot | INT UNSIGNED | NOT NULL |
| created_at | DATETIME | NOT NULL |

Mandatory constraints:

```sql
UNIQUE (exam_sitting_id, room_id)
UNIQUE (id, exam_sitting_id)
CHECK (room_capacity_snapshot > 0)
```

A room cannot host overlapping examinations.

The backend must validate the room's availability and capacity before accepting an allocation.

### student_room_assignments

Assigns each expected student to one room for a specific sitting.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| exam_sitting_id | BIGINT UNSIGNED | NOT NULL |
| exam_sitting_student_id | BIGINT UNSIGNED | NOT NULL |
| sitting_room_id | BIGINT UNSIGNED | NOT NULL |
| seat_number | VARCHAR(30) | NULL |
| created_at | DATETIME | NOT NULL |

Mandatory constraints:

```sql
UNIQUE (exam_sitting_student_id)
```

Composite foreign keys:

```sql
FOREIGN KEY (exam_sitting_student_id, exam_sitting_id)
REFERENCES exam_sitting_students (id, exam_sitting_id)

FOREIGN KEY (sitting_room_id, exam_sitting_id)
REFERENCES sitting_rooms (id, exam_sitting_id)
```

These constraints guarantee that the student and the room belong to the same sitting.

The unique constraint guarantees that a student cannot be assigned to two rooms for the same examination.

Additional rules:

- The number of assigned students cannot exceed the room capacity snapshot.
- A student cannot have overlapping examinations.
- Seat numbers must be unique within a room when provided.
- For published seating plans, every assigned student must have a seat number if numbered seating is required by the university.

Recommended optional constraint:

```sql
UNIQUE (sitting_room_id, seat_number)
```

Because MySQL permits multiple NULL values in a unique index, this constraint only prevents duplicate non-NULL seat numbers. The backend must ensure seat numbers are present when required.

A separate `room_seats` table can be introduced later if the application needs to model physical rows and columns.

## 5.9 Invigilator requirements and assignments

### invigilator_requirement_rules

Defines the number of invigilators required according to room occupancy.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| exam_session_id | BIGINT UNSIGNED | FK → exam_sessions |
| min_students | INT UNSIGNED | NOT NULL |
| max_students | INT UNSIGNED | NULL |
| required_invigilators | SMALLINT UNSIGNED | NOT NULL |
| created_at | DATETIME | NOT NULL |

Example:

| min_students | max_students | required_invigilators |
|---:|---:|---:|
| 1 | 30 | 1 |
| 31 | 60 | 2 |
| 61 | 90 | 3 |
| 91 | NULL | 4 |

Rules must not have overlapping student-count ranges within the same session.

The backend must validate the ranges when rules are created or modified.

### invigilator_assignments

Assigns teachers to rooms for an examination sitting.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| exam_sitting_id | BIGINT UNSIGNED | NOT NULL |
| sitting_room_id | BIGINT UNSIGNED | NOT NULL |
| teacher_id | BIGINT UNSIGNED | FK → teachers |
| teacher_name_snapshot | VARCHAR(200) | NOT NULL |
| assignment_role | VARCHAR(50) | NULL |
| created_at | DATETIME | NOT NULL |

Mandatory constraints:

```sql
UNIQUE (exam_sitting_id, teacher_id)
UNIQUE (id, exam_sitting_id)

FOREIGN KEY (sitting_room_id, exam_sitting_id)
REFERENCES sitting_rooms (id, exam_sitting_id)
```

The unique constraint on `(exam_sitting_id, teacher_id)` prevents a teacher from being assigned to two different rooms during the same sitting.

The backend must also ensure that:

- A teacher is not assigned to overlapping sittings.
- A teacher is not unavailable during the examination.
- Every room has the required number of invigilators.
- Daily workload limits are respected.
- Workload fairness rules are respected.

Fairness should consider:

- Total supervision minutes.
- Number of assignments.
- Daily workload.
- Morning and afternoon distribution.

The fairness calculation belongs to the scheduling engine, not to a database constraint.

## 5.10 Department approval

### planning_approvals

Tracks department-level validation of a planning version.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| planning_version_id | BIGINT UNSIGNED | FK → planning_versions |
| department_id | BIGINT UNSIGNED | FK → departments |
| reviewed_by | BIGINT UNSIGNED | FK → users |
| status | ENUM | 'PENDING', 'APPROVED', 'REJECTED' |
| comment | TEXT | NULL |
| reviewed_at | DATETIME | NULL |
| created_at | DATETIME | NOT NULL |

Mandatory constraint:

```sql
UNIQUE (planning_version_id, department_id)
```

Approval rules:

- Only concerned departments must approve the version.
- Concerned departments are determined from the departments of the participating groups.
- Approval records must be created when a version is submitted.
- A rejection must contain a comment.
- A department head must have the correct department-scoped role.
- Publication is allowed only after every required department has approved the version.

Approval history must be preserved in `planning_change_logs`.

## 5.11 Generated documents and convocations

### generated_documents

Stores metadata for generated PDF and Excel documents.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| planning_version_id | BIGINT UNSIGNED | FK → planning_versions |
| document_type | VARCHAR(60) | NOT NULL |
| format | ENUM | 'PDF', 'XLSX' |
| file_name | VARCHAR(255) | NOT NULL |
| storage_path | VARCHAR(500) | NOT NULL |
| checksum | VARCHAR(128) | NULL |
| mime_type | VARCHAR(100) | NOT NULL |
| status | ENUM | 'PENDING', 'GENERATED', 'FAILED' |
| generated_by | BIGINT UNSIGNED | FK → users |
| generated_at | DATETIME | NULL |
| created_at | DATETIME | NOT NULL |

Examples of document types:

- `STUDENT_CONVOCATION`
- `INVIGILATOR_CONVOCATION`
- `ROOM_SEATING_PLAN`
- `ATTENDANCE_SHEET`
- `EXAM_SCHEDULE`
- `DEPARTMENT_SCHEDULE`

Do not use a generic `target_type` and `target_id` pair as a substitute for actual relationships.

Such polymorphic relationships cannot be protected by ordinary MySQL foreign keys.

Store document files in filesystem or object storage, not directly in MySQL.

The database stores document metadata and the storage reference.

### generated_document_rooms

Associates room-specific documents with the relevant room allocations.

| Column | Type | Constraints |
|---|---|---|
| generated_document_id | BIGINT UNSIGNED | PK, FK → generated_documents |
| sitting_room_id | BIGINT UNSIGNED | PK, FK → sitting_rooms |

This explicit relationship supports:

- Seating plans by room.
- Attendance sheets by room.
- Room-specific examination displays.

The backend must verify that a document and its associated room belong to the same planning version.

### convocations

Stores student convocations.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| exam_sitting_student_id | BIGINT UNSIGNED | FK → exam_sitting_students, UNIQUE |
| generated_document_id | BIGINT UNSIGNED | FK → generated_documents, NULL |
| status | ENUM | 'GENERATED', 'SENT', 'CANCELLED' |
| generated_at | DATETIME | NOT NULL |
| sent_at | DATETIME | NULL |

A student convocation references the exact expected participant record.

The planning version, exam and student can be derived through `exam_sitting_students` and `exam_sittings`.

This avoids duplicate identifiers that could disagree with each other.

One student can receive one active convocation record for each sitting in each planning version.

### invigilator_convocations

Stores teacher/invigilator convocations.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| invigilator_assignment_id | BIGINT UNSIGNED | FK → invigilator_assignments, UNIQUE |
| generated_document_id | BIGINT UNSIGNED | FK → generated_documents, NULL |
| status | ENUM | 'GENERATED', 'SENT', 'CANCELLED' |
| generated_at | DATETIME | NOT NULL |
| sent_at | DATETIME | NULL |

The teacher, room, exam and planning version are derived through `invigilator_assignments`.

This prevents a convocation from referring to an unrelated teacher or sitting.

## 5.12 Attendance

### attendance_records

Stores attendance information for an examination.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| exam_sitting_student_id | BIGINT UNSIGNED | FK → exam_sitting_students, UNIQUE |
| recorded_by | BIGINT UNSIGNED | FK → users |
| status | ENUM | 'PRESENT', 'ABSENT', 'LATE' |
| recorded_at | DATETIME | NOT NULL |
| notes | VARCHAR(255) | NULL |

Attendance is operational information and is not an examination result or grade.

The expected student list must be retrieved from `exam_sitting_students`.

## 5.13 Conflict tracking

### planning_conflicts

Stores conflicts detected by the planning validation engine.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| planning_version_id | BIGINT UNSIGNED | FK → planning_versions |
| rule_code | VARCHAR(100) | NOT NULL |
| severity | ENUM | 'ERROR', 'WARNING', 'INFO' |
| entity_type | VARCHAR(60) | NOT NULL |
| entity_id | BIGINT UNSIGNED | NULL |
| description | TEXT | NOT NULL |
| context_json | JSON | NULL |
| status | ENUM | 'OPEN', 'RESOLVED', 'IGNORED' |
| detected_at | DATETIME | NOT NULL |
| resolved_at | DATETIME | NULL |

Examples:

- `STUDENT_OVERLAP`
- `ROOM_OVERLAP`
- `TEACHER_OVERLAP`
- `ROOM_CAPACITY_EXCEEDED`
- `ROOM_UNAVAILABLE`
- `TEACHER_UNAVAILABLE`
- `INSUFFICIENT_INVIGILATORS`
- `GROUP_DAILY_LIMIT_EXCEEDED`
- `MINIMUM_INTERVAL_VIOLATION`

The `entity_type` and `entity_id` fields are diagnostic references only. They must not be used as authoritative business relationships.

The conflict engine must distinguish hard constraints from soft warnings.

A planning version with unresolved hard errors must not be published.

## 5.14 Planning generation runs

### planning_generation_runs

Tracks scheduling attempts and generation performance.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| planning_version_id | BIGINT UNSIGNED | FK → planning_versions |
| started_by | BIGINT UNSIGNED | FK → users |
| status | ENUM | 'RUNNING', 'SUCCESS', 'FAILED' |
| started_at | DATETIME | NOT NULL |
| finished_at | DATETIME | NULL |
| duration_ms | BIGINT UNSIGNED | NULL |
| exams_scheduled | INT UNSIGNED | NOT NULL DEFAULT 0 |
| conflicts_count | INT UNSIGNED | NOT NULL DEFAULT 0 |
| algorithm_name | VARCHAR(100) | NULL |
| algorithm_version | VARCHAR(50) | NULL |
| dataset_key | VARCHAR(100) | NULL |
| git_commit_sha | VARCHAR(40) | NULL |
| parameters_json | JSON | NULL |
| error_message | TEXT | NULL |

This table supports performance comparisons across scheduling algorithm versions and Git commits.

The CI test datasets themselves should be maintained in the repository, not in the production database.

## 5.15 Audit history

### planning_change_logs

Records changes made to planning versions.

| Column | Type | Constraints |
|---|---|---|
| id | BIGINT UNSIGNED | PK |
| planning_version_id | BIGINT UNSIGNED | FK → planning_versions |
| user_id | BIGINT UNSIGNED | FK → users |
| action | VARCHAR(100) | NOT NULL |
| entity_type | VARCHAR(60) | NOT NULL |
| entity_id | BIGINT UNSIGNED | NULL |
| old_values | JSON | NULL |
| new_values | JSON | NULL |
| created_at | DATETIME | NOT NULL |

Examples:

- `EXAM_CREATED`
- `EXAM_RESCHEDULED`
- `ROOM_ASSIGNED`
- `ROOM_REMOVED`
- `INVIGILATOR_ASSIGNED`
- `STUDENT_REASSIGNED`
- `VERSION_SUBMITTED`
- `VERSION_APPROVED`
- `VERSION_REJECTED`
- `VERSION_PUBLISHED`

Audit entries must be append-only through normal application operations.

The entity reference fields are audit metadata, not authoritative foreign-key relationships.

---

# 6. Critical integrity constraints

The following constraints must be implemented at database level wherever possible.

## 6.1 Academic group membership

```sql
UNIQUE (student_id, academic_year_id)
```

Guarantees one group per student in an academic year.

Composite FK:

```sql
FOREIGN KEY (group_id, academic_year_id)
REFERENCES groups (id, academic_year_id)
```

Guarantees consistency between the membership and the academic year of the group.

## 6.2 Exam and session consistency

The exam must belong to the same session and academic year as its planning version.

Use composite foreign keys between:

- `exam_sittings`.
- `planning_versions`.
- `exams`.

Do not rely only on individual foreign keys to `planning_version_id` and `exam_id`, because they would not guarantee that both records belong to the same session.

## 6.3 Exam and participating group consistency

The groups in a sitting must be registered for the associated exam.

Use composite foreign keys between:

- `exam_sittings`.
- `exam_sitting_groups`.
- `exam_groups`.

This prevents a group from being inserted into a sitting if it is not one of the groups associated with the exam.

## 6.4 Student and group consistency

An expected student must:

- Belong to the specified group.
- Belong to the correct academic year.
- Belong to a group participating in the sitting.

This is guaranteed through composite foreign keys connecting:

- `exam_sitting_students`.
- `exam_sitting_groups`.
- `group_students`.

## 6.5 One sitting per exam and planning version

```sql
UNIQUE (planning_version_id, exam_id)
```

Guarantees that all participating groups share one common sitting.

## 6.6 One room per student per sitting

```sql
UNIQUE (exam_sitting_student_id)
```

Guarantees that a student cannot be assigned to multiple rooms for the same sitting.

Composite foreign keys must guarantee that the assigned student and room belong to the same sitting.

## 6.7 One invigilator assignment per sitting

```sql
UNIQUE (exam_sitting_id, teacher_id)
```

Guarantees that a teacher cannot be assigned to two different rooms during the same sitting.

Different overlapping sittings must be checked by the backend.

## 6.8 One room allocation per sitting

```sql
UNIQUE (exam_sitting_id, room_id)
```

Prevents duplicate room allocations.

## 6.9 Convocation consistency

A student convocation references `exam_sitting_students`.

An invigilator convocation references `invigilator_assignments`.

Do not duplicate student, teacher, exam or version identifiers in these tables when they can be derived reliably from those references.

## 6.10 Version and session consistency

The currently published version must belong to its examination session.

Use the composite foreign key:

```sql
FOREIGN KEY (published_version_id, id)
REFERENCES planning_versions (id, exam_session_id)
```

---

# 7. Conflict detection and scheduling rules

Some constraints cannot be guaranteed by normal unique indexes.

MySQL does not offer native temporal exclusion constraints for arbitrary overlapping time intervals.

The backend scheduling service must validate conflicts before persisting allocations.

## 7.1 Student conflicts

A student cannot have two examinations with overlapping time intervals.

The validation must use `exam_sitting_students` and the associated sittings.

It must not rely exclusively on group identifiers.

## 7.2 Group constraints

A group must respect configured rules, including:

- Maximum number of examinations per day.
- Minimum interval between examinations.
- Maximum daily examination duration, if configured.

Because one exam may concern multiple groups, validate the scheduling constraints against every participating group.

## 7.3 Room conflicts

A room cannot host two overlapping examinations.

Room unavailability must also be checked.

## 7.4 Invigilator conflicts

A teacher cannot supervise two overlapping examinations.

Approved teacher unavailability must be respected.

## 7.5 Room capacity

The number of students assigned to a room must not exceed its capacity snapshot.

## 7.6 Invigilator requirements

The number of assigned invigilators must satisfy the configured occupancy rule.

## 7.7 Calendar constraints

An examination must:

- Be scheduled within the examination session.
- Use an eligible examination date.
- Respect working-day and exception rules.
- Fit inside an available time window.
- Respect the examination duration.

The current model assumes examinations start and end on the same local calendar day.

If overnight examinations ever become necessary, replace the date-plus-time representation with explicit start and end timestamps.

## 7.8 Hard and soft constraints

**Hard constraints must never be violated:**

- Student time conflicts.
- Room time conflicts.
- Invigilator time conflicts.
- Room capacity.
- Room and teacher unavailability.
- Invalid examination dates.
- Invalid examination duration.
- Missing required invigilators.
- Invalid group membership.
- Inconsistent exam, session and planning version references.

**Soft constraints should be optimized:**

- Balanced invigilator workload.
- Fair distribution of morning and afternoon duties.
- Reduced gaps between examinations.
- Balanced daily workload.
- Efficient room utilization.

A hard constraint failure prevents publication. A soft constraint violation produces a warning and contributes to the scheduling score.

---

# 8. Transaction and concurrency strategy

Conflict validation must be protected against concurrent modifications.

Example: two administrators must not be able to allocate the same room to overlapping examinations at the same time.

Use database transactions for all scheduling allocation operations.

Recommended workflow:

1. Begin a transaction.
2. Lock the relevant planning version using `SELECT ... FOR UPDATE`.
3. Lock the affected resources where necessary.
4. Load existing assignments.
5. Check student, room and invigilator conflicts.
6. Insert or update the assignment.
7. Revalidate the affected constraints.
8. Insert the audit log entry.
9. Commit the transaction.

If validation fails, roll back the transaction.

Important implementation rules:

- Use a consistent locking order to reduce deadlocks.
- Retry transactions safely when deadlocks occur.
- Revalidate conflicts immediately before writing.
- Verify the planning version status before every modification.
- Reject modifications to published versions.
- Use optimistic version checks when appropriate to detect stale client updates.

A transaction alone does not automatically prevent all temporal conflicts. Explicit locking and conflict validation are required.

---

# 9. Recommended indexes

Create indexes for common application queries.

| Table | Index |
|---|---|
| users | email |
| group_students | (student_id, academic_year_id) |
| group_students | (group_id, academic_year_id) |
| exam_groups | (group_id, exam_id) |
| exams | (exam_session_id, module_id) |
| planning_versions | (exam_session_id, version_number) |
| exam_sittings | (planning_version_id, exam_date) |
| exam_sitting_students | (exam_sitting_id, student_id) |
| sitting_rooms | (exam_sitting_id, room_id) |
| student_room_assignments | (sitting_room_id) |
| invigilator_assignments | (teacher_id, exam_sitting_id) |
| teacher_unavailabilities | (teacher_id, start_datetime, end_datetime) |
| room_unavailabilities | (room_id, start_datetime, end_datetime) |
| planning_conflicts | (planning_version_id, status, severity) |
| planning_change_logs | (planning_version_id, created_at) |
| generated_documents | (planning_version_id, document_type) |
| planning_generation_runs | (planning_version_id, started_at) |

Do not create redundant indexes where an existing primary or unique index already covers the required query pattern.

Validate the index strategy against real query plans using `EXPLAIN`.

---

# 10. Deletion and update policies

Use explicit foreign-key deletion policies.

Recommended defaults:

- Academic records: `RESTRICT`.
- Published planning versions: never delete.
- Planning audit logs: never delete through normal workflows.
- User accounts: deactivate instead of deleting.
- Draft planning data: deletion may be permitted through controlled application operations.
- Generated documents: delete physical files only through a controlled retention process.
- Referenced students, rooms and teachers: deactivate rather than deleting when historical planning records depend on them.

Use `ON DELETE CASCADE` only for dependent records whose lifecycle is strictly owned by their parent.

Do not cascade-delete historical published planning data.

---

# 11. Planning version lifecycle

A planning version follows this lifecycle:

```text
DRAFT
  |
  v
SUBMITTED
  |
  +------> REJECTED
  |            |
  |            v
  |          DRAFT
  |
  v
APPROVED
  |
  v
PUBLISHED
  |
  v
ARCHIVED
```

Rules:

- Only a draft version can be freely modified.
- Submission triggers a complete hard-constraint validation.
- Department heads review the version for their departments.
- A rejection requires a comment.
- A rejected version can return to draft for corrections.
- Required approvals must be reset or reviewed again when a rejected version is resubmitted.
- All concerned departments must approve before publication.
- Publication updates `exam_sessions.published_version_id`.
- A published version cannot be modified.
- Any subsequent modification requires a new planning version.

---

# 12. Historical snapshots and version independence

When a new planning version is created, the application must copy the previous version's planning data into the new version.

This includes:

- Examination sittings.
- Participating groups.
- Expected students.
- Room allocations.
- Student room assignments.
- Invigilator assignments.
- Relevant snapshot information.

Snapshot fields must include at least:

| Entity | Snapshot fields |
|---|---|
| Exam/module | Module code, module name, exam duration |
| Group | Group name, group code |
| Student | Student number, full name, group |
| Room | Room name, capacity |
| Invigilator | Teacher full name, employee number |

The snapshot records must preserve the information used when the planning version was created.

A new version may reference the same master records, but it must not depend on mutable master data to reproduce an old published schedule.

Historical documents must be generated from the corresponding planning version, not from current academic records.

---

# 13. DevOps and automated testing requirements

The project requires automated tests using different constraint datasets.

The CI pipeline must execute at least three categories of scheduling tests.

## 13.1 Feasible dataset

Contains a scheduling problem with a valid solution.

Expected behavior:

- The scheduling engine generates a valid planning proposal.
- All hard constraints are respected.
- Rooms have sufficient capacity.
- Required invigilators are assigned.
- No student, room or teacher conflicts exist.

## 13.2 Impossible dataset

Contains constraints that make a valid schedule impossible.

Examples:

- Insufficient rooms.
- Insufficient invigilators.
- An unavailable room is the only possible room.
- Students cannot be scheduled without overlapping examinations.

Expected behavior:

- The engine must report that no valid solution was found.
- The system must explain the blocking constraints.
- It must not persist an invalid published plan.

## 13.3 Boundary dataset

Contains situations near scheduling limits.

Examples:

- Room occupancy exactly equals room capacity.
- One student has two examinations with the minimum permitted interval.
- An invigilator has the maximum permitted daily workload.
- An examination occurs on the last valid session day.

Expected behavior:

- Boundary conditions must be handled correctly.
- No capacity or interval off-by-one errors must occur.

## 13.4 Performance monitoring

`planning_generation_runs` stores generation metrics.

The CI pipeline must compare generation performance between algorithm versions.

Track at least:

- Algorithm name and version.
- Dataset identifier.
- Git commit SHA.
- Generation duration.
- Number of scheduled exams.
- Number of detected conflicts.
- Success or failure.

The test datasets themselves should be stored and versioned in the Git repository.

---

# 14. Security requirements

- Use prepared statements or a secure ORM.
- Never expose password hashes through APIs.
- Enforce role-based authorization on the backend.
- Enforce department-level authorization for department heads.
- Restrict students to their own convocations and attendance information.
- Restrict teachers to their own invigilation information.
- Validate all foreign-key relationships on the server.
- Store generated documents in protected storage.
- Use controlled, expiring download links where appropriate.
- Record sensitive planning modifications in audit logs.
- Never trust frontend validation as the only security or integrity mechanism.

---

# 15. Migration strategy

Use version-controlled database migrations.

Recommended order:

1. Authentication and authorization.
2. Academic structure.
3. Examination sessions and calendar.
4. Rooms and availability.
5. Exams and participating groups.
6. Planning versions.
7. Examination sittings and snapshots.
8. Room and student allocations.
9. Invigilator requirements and assignments.
10. Department approvals.
11. Generated documents and convocations.
12. Attendance.
13. Conflicts, generation runs and audit logs.

When creating composite foreign keys, create the referenced unique indexes before creating the dependent constraints.

Every migration must be tested against a clean database.

Use reversible migrations when technically possible.

Do not use production data as a substitute for migration tests.

---

# 16. Mandatory database and integration tests

## Academic membership

- A student can belong to one group in an academic year.
- A student cannot belong to two groups in the same academic year.
- A student can belong to another group in another academic year.
- A group membership cannot reference an inconsistent academic year.

## Examination organization

- An exam can concern several groups.
- One exam produces only one sitting per planning version.
- All groups concerned by an exam share the same date and time.
- An exam sitting can use several rooms.
- All allocated rooms use the same examination time.
- An exam cannot be associated with a planning version from another session.

## Participating students

- An expected student must belong to one of the sitting's participating groups.
- A student cannot appear twice in the same sitting.
- A student cannot be assigned to a room outside the sitting.
- Students from all concerned groups can be distributed among several rooms.

## Room allocations

- A student can be assigned to exactly one room per sitting.
- The number of students cannot exceed room capacity.
- A room cannot host overlapping examinations.
- Seat numbers cannot be duplicated within a room when provided.

## Invigilators

- A teacher cannot be assigned to two rooms in the same sitting.
- A teacher cannot supervise overlapping sittings.
- A teacher cannot be assigned during approved unavailability.
- Required invigilator counts must be respected.
- Workload fairness rules must be evaluated.

## Convocations and documents

- Student convocations reference real expected participants.
- Invigilator convocations reference real invigilator assignments.
- Documents are associated with the correct planning version.
- Room documents reference actual room allocations.
- Historical documents remain associated with their original versions.

## Versioning and approval

- A new version can be created from an existing version.
- Changes to a new version do not modify the previous version.
- Published versions cannot be modified.
- Every concerned department must approve before publication.
- A rejection must include a comment.
- Historical snapshots remain unchanged after master-data modifications.

## Concurrency

- Concurrent allocation requests cannot produce room overlaps.
- Concurrent allocation requests cannot assign a teacher to overlapping sittings.
- Concurrent allocation requests cannot assign a student to multiple rooms for one sitting.
- Stale modifications are rejected or safely reconciled.

---

# 17. Architecture principles

The database is the source of truth for academic records and persisted planning state.

The backend owns:

- Scheduling validation.
- Conflict detection.
- Resource allocation.
- Version creation and publication.
- Approval workflows.
- Document generation orchestration.
- Performance monitoring.

The scheduling engine should operate on a planning version and return proposed assignments.

The backend must validate those proposals before persisting them.

The frontend must never be responsible for enforcing critical business constraints.

The database guarantees structural and referential integrity. The backend scheduling service guarantees temporal and domain-specific constraints.

---

# 18. Final design decisions

| Decision | Final choice |
|---|---|
| Database | MySQL 8.0.16+ |
| Storage engine | InnoDB |
| Student group membership | One group per academic year |
| Exam organization | One common sitting for all associated groups |
| Multiple rooms per sitting | Supported |
| Group split across rooms | Supported |
| Student room assignment | One room per student per sitting |
| Invigilator assignment | Per room and sitting |
| Invigilator workload fairness | Scheduling-engine optimization |
| Department approval | Required for every concerned department |
| Planning versioning | Independent planning snapshots |
| Published versions | Immutable |
| Student convocations | Supported |
| Invigilator convocations | Supported |
| Seating plans and attendance sheets | Supported |
| PDF/Excel exports | Tracked in generated_documents |
| Conflict detection | Backend validation service |
| Audit history | Append-only log |
| Concurrent operations | Transactional validation and locking |
| CI scheduling tests | Feasible, impossible and boundary datasets |
| Generation performance | Recorded per algorithm, dataset and Git commit |

## 19. Implementation status

This document defines the target logical database model.

Before implementation, the development team must:

1. Translate the model into concrete SQL migrations.
2. Implement the composite foreign keys described in this document.
3. Implement temporal conflict validation in the backend.
4. Implement immutable planning versions and historical snapshots.
5. Implement transactional allocation services.
6. Add automated tests for all mandatory constraints.
7. Validate the complete workflow using realistic examination data.

**Important:** Do not attempt to solve scheduling logic using database constraints alone. MySQL guarantees structural integrity; the backend scheduling service must enforce temporal and domain-specific rules.

The schema should be implemented incrementally through migrations and validated with automated tests before being used with real examination data.