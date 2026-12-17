-- Revoke public API execution of trigger function handle_new_user() and index messages(user_id)
revoke all on function public.handle_new_user() from public, anon, authenticated;

create index if not exists idx_messages_user_id on public.messages (user_id);
