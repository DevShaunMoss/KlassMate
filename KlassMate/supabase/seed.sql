-- Run migrations first. Content is installed by the versioned pilot migration.
-- This administrative helper is idempotent and never contains the retired sample.
select private.install_form1_pilot_content();
