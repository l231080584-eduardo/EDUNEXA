-- Keep EDUNEXA's server-side Hibernate tables outside Supabase's exposed public schema.
CREATE SCHEMA IF NOT EXISTS app AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA app FROM PUBLIC;
GRANT USAGE, CREATE ON SCHEMA app TO postgres;
