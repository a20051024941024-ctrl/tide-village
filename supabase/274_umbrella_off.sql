-- 潮汐釣魚村 v1037：全身雨傘先收起來，買過的人退 600 金幣（可以重複執行：退完就把雨傘拿掉，不會退兩次）
update public.players set coins = coins + 600, owned = array_remove(owned, 'tool_umb'), updated_at = now()
  where 'tool_umb' = any(coalesce(owned, '{}'));
select '全身雨傘收起來了 ☂️' as result;
