-- Keep extensions out of the public API schema (#41). pg_net cannot be moved, so it is
-- reinstalled; its functions live in the "net" schema either way.
drop extension if exists pg_net;
create extension pg_net with schema extensions;
