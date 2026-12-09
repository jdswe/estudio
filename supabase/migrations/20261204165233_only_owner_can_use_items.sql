-- Historical (#23): during the first private test the policies were briefly
-- restricted to the owner's account. That migration named a personal email
-- address, so its body is not published; the next migration replaced it with
-- the per-user policies below and dropped the temporary ones.
-- Replaying from scratch, this step is a no-op.
select 1;
