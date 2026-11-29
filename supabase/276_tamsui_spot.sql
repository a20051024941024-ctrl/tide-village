-- 潮汐釣魚村 v1043：真實釣魚名點第一個「淡水漁人碼頭」（可以重複執行）
-- 伺服器多認得一個釣點 tamsui：位置在世界 (-3000, -1.6)，面向南；算海邊的釣點（sea），魚是淡水河口真的有的。
-- 做法跟 258 一樣：把現在的 _fishcfg 改名留著，外面再包一層，把 tamsui 加進去。

do $do$ begin
  if to_regprocedure('public._fishcfg_w275()') is null then
    alter function public._fishcfg() rename to _fishcfg_w275;
  end if;
end $do$;

create or replace function public._fishcfg() returns jsonb language sql immutable as $f$
  select jsonb_set(
           jsonb_set(b, '{spots,tamsui}', '{"x": -3000, "z": -1.6, "dx": 0, "dz": 1, "lb": 1,
             "fish": ["tilapia","mullet","blackbream","terapon","whiting","seabass","hairtail","milkfish","scat","mudcrab","mangsnapper","barramundi","amberjack","tarpon"]}'::jsonb),
           '{sea}', case when (b->'sea') ? 'tamsui' then b->'sea' else (b->'sea') || '["tamsui"]'::jsonb end)
  from (select public._fishcfg_w275() as b) s
$f$;

select '淡水漁人碼頭釣點設定完成 🌅' as result;
