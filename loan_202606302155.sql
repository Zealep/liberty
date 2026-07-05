INSERT INTO public.loan (disbursement_date,interest_type,is_short_term,monthly_interest_rate,principal,short_term_end_date,status,term_months,customer_id,send_notificacion) VALUES
	 ('2025-10-30','SIMPLE',false,1.70,35000.00,NULL,'ACTIVE',72,1,NULL),
	 ('2025-11-10','SIMPLE',true,10.00,8000.00,'2026-12-31','ACTIVE',1,4,NULL),
	 ('2025-11-17','SIMPLE',true,0.00,7000.00,'2028-12-31','ACTIVE',1,5,NULL),
	 ('2025-11-08','SIMPLE',true,7.20,700.00,'2025-11-15','CLOSED',1,6,NULL),
	 ('2025-07-30','FRENCH',false,3.00,2500.00,NULL,'CLOSED',3,1,'S'),
	 ('2025-11-10','SIMPLE',false,1.50,5000.00,NULL,'CLOSED',2,7,NULL),
	 ('2025-11-10','SIMPLE',true,0.00,1000.00,'2028-12-31','CLOSED',1,5,NULL),
	 ('2025-11-25','SIMPLE',false,0.40,45000.00,NULL,'ACTIVE',24,8,NULL),
	 ('2025-03-03','FRENCH',false,2.00,5000.00,NULL,'CLOSED',12,2,NULL),
	 ('2026-04-07','SIMPLE',false,2.50,1500.00,NULL,'ACTIVE',4,1,NULL);
INSERT INTO public.loan (disbursement_date,interest_type,is_short_term,monthly_interest_rate,principal,short_term_end_date,status,term_months,customer_id,send_notificacion) VALUES
	 ('2026-05-03','SIMPLE',false,2.80,4000.00,NULL,'ACTIVE',18,2,NULL),
	 ('2026-03-27','SIMPLE',false,1.67,5000.00,NULL,'ACTIVE',12,7,NULL),
	 ('2026-05-18','SIMPLE',true,5.00,1000.00,'2026-07-31','ACTIVE',1,1,NULL);
