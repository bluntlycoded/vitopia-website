-- Run once in Supabase's SQL editor, by the owner. Makes a sign-in for the scheduled backup that can read everything and change nothing, so that
-- the backup job never holds the main database password. Put a new random password of 32 characters or more where it says so, and keep this
-- file as it is: never save the password here.
create role backup_reader with login bypassrls connection limit 3 password 'PUT-A-NEW-RANDOM-PASSWORD-HERE';
alter role backup_reader set default_transaction_read_only = on;
alter role backup_reader set statement_timeout = '5min';
grant pg_read_all_data to backup_reader;
grant execute on function app.audit_hash(app.audit_trail) to backup_reader;
-- To take it away again: drop owned by backup_reader; drop role backup_reader;
