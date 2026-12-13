-- An organizer confirms a report is right: only confirmed reports lower the author's hidden rating.
alter table reports drop constraint reports_status_check;
alter table reports add constraint reports_status_check check (status in ('new', 'seen', 'closed', 'confirmed'));
