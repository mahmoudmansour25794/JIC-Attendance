-- Business employee numbers are stable identifiers. No attendance rows are
-- deleted or changed by this roster update.
alter table public.employees
  add column is_active boolean not null default true;

update public.employees set is_active=false
where id in (795,1056,1053);

insert into public.employees(id,name,lob,display_order,is_active)
values(1044,'Mohamed Abass','Development-Digital Government',
  (select coalesce(max(display_order),-1)+1 from public.employees),true);

update public.employees set lob='Development-Digital Government'
where id=1037;
update public.employees set lob='Development-Digital Justice'
where id=924;
