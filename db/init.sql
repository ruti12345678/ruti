CREATE TABLE IF NOT EXISTS students (
    student_id SERIAL PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS courses (
    course_id SERIAL PRIMARY KEY,
    course_name VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS course_sessions (
    session_id SERIAL PRIMARY KEY,
    course_id INT REFERENCES courses(course_id) ON DELETE CASCADE,
    session_date TIMESTAMP NOT NULL,
    capacity INT NOT NULL
);

CREATE TABLE IF NOT EXISTS student_course_sessions (
    student_id INT REFERENCES students(student_id) ON DELETE CASCADE,
    session_id INT REFERENCES course_sessions(session_id) ON DELETE CASCADE,
    PRIMARY KEY (student_id, session_id)

);

