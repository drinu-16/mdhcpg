ALTER TABLE public.guidelines
  ADD COLUMN IF NOT EXISTS published_on date,
  ADD COLUMN IF NOT EXISTS review_date date,
  ADD COLUMN IF NOT EXISTS coordinators text,
  ADD COLUMN IF NOT EXISTS developers text;

UPDATE public.guidelines SET published_on = '2022-03-15', review_date = '2027-03-15', coordinators = 'Dr Sarah Camilleri', developers = 'Dr Mark Attard, Dr Rebecca Farrugia' WHERE title = 'Adult Anaphylaxis Management';
UPDATE public.guidelines SET published_on = '2021-07-22', review_date = '2026-07-22', coordinators = 'Dr John Micallef', developers = 'Dr Claire Vella, Dr Karl Grech' WHERE title = 'CT Polytrauma Guidelines';
UPDATE public.guidelines SET published_on = '2020-11-08', review_date = '2026-11-08', coordinators = 'Dr Emma Zammit', developers = 'Dr Daniel Scicluna, Dr Amy Mifsud' WHERE title = 'CXR Use in the ED';
UPDATE public.guidelines SET published_on = '2023-01-10', review_date = '2028-01-10', coordinators = 'Dr Luke Borg', developers = 'Dr Maria Caruana, Dr Simon Bezzina' WHERE title = 'DVT Management';
UPDATE public.guidelines SET published_on = '2021-09-05', review_date = '2026-09-05', coordinators = 'Dr Paul Fenech', developers = 'Dr Anna Galea, Dr David Cachia' WHERE title = 'Hand Injuries Guidelines';
UPDATE public.guidelines SET published_on = '2020-04-18', review_date = '2026-04-18', coordinators = 'Dr Melissa Sultana', developers = 'Dr Robert Psaila, Dr Karen Dimech' WHERE title = 'Indications for AXR requests at the AE department';
UPDATE public.guidelines SET published_on = '2022-06-30', review_date = '2027-06-30', coordinators = 'Dr Thomas Agius', developers = 'Dr Nicole Buttigieg, Dr Jason Muscat' WHERE title = 'Lumbar Spine X-ray Use in ED Guideline';
UPDATE public.guidelines SET published_on = '2021-02-14', review_date = '2026-02-14', coordinators = 'Dr Catherine Portelli', developers = 'Dr Andrew Xerri, Dr Stephanie Azzopardi' WHERE title = 'Management of Accidental Hypothermia';
UPDATE public.guidelines SET published_on = '2023-05-09', review_date = '2028-05-09', coordinators = 'Dr Matthew Grima', developers = 'Dr Laura Cassar, Dr Kevin Bugeja' WHERE title = 'Management of Acute Atrial Fibrillation';
UPDATE public.guidelines SET published_on = '2020-08-21', review_date = '2026-08-21', coordinators = 'Dr Erica Tabone', developers = 'Dr Peter Mizzi, Dr Hannah Cauchi' WHERE title = 'Management of Hyperthermic Emergencies';
UPDATE public.guidelines SET published_on = '2024-01-30', review_date = '2029-01-30', coordinators = 'Dr Brian Cefai', developers = 'Dr Jessica Micallef, Dr Ryan Ellul' WHERE title = 'Management of patients with Left Ventricular Assist Device (LVAD)';
UPDATE public.guidelines SET published_on = '2022-10-12', review_date = '2027-10-12', coordinators = 'Dr Isabelle Schembri', developers = 'Dr Wayne Azzopardi, Dr Lisa Bonnici' WHERE title = 'Management of PE in Pregnancy';
UPDATE public.guidelines SET published_on = '2021-12-03', review_date = '2026-12-03', coordinators = 'Dr Timothy Gauci', developers = 'Dr Yvonne Farrugia, Dr Edward Debono' WHERE title = 'Massive Haemorrhage in Adults';
UPDATE public.guidelines SET published_on = '2023-03-27', review_date = '2028-03-27', coordinators = 'Dr Michelle Mifsud', developers = 'Dr Alexander Camilleri, Dr Ruth Vassallo' WHERE title = 'Paediatric Head Injury Management Guideline';
UPDATE public.guidelines SET published_on = '2022-08-19', review_date = '2027-08-19', coordinators = 'Dr David Dingli', developers = 'Dr Tania Agius, Dr Ian Zammit' WHERE title = 'Peripheral Noradrenaline Infusion Guideline';
UPDATE public.guidelines SET published_on = '2020-06-07', review_date = '2026-06-07', coordinators = 'Dr Jean Paul Sammut', developers = 'Dr Chantal Farrugia, Dr Bernard Xuereb' WHERE title = 'Pre-Hospital Cardiac Arrest Guideline';
UPDATE public.guidelines SET published_on = '2024-02-16', review_date = '2029-02-16', coordinators = 'Dr Charmaine Busuttil', developers = 'Dr Omar Ciantar, Dr Krista Micallef' WHERE title = 'Pre-Hospital Management of patients with LVAD';
UPDATE public.guidelines SET published_on = '2021-05-25', review_date = '2026-05-25', coordinators = 'Dr Ivan Debono', developers = 'Dr Leanne Spiteri, Dr Mark Sant' WHERE title = 'Pre-Hospital Traumatic Spinal Cord Injury Care and Motion Restriction';
UPDATE public.guidelines SET published_on = '2023-07-04', review_date = '2028-07-04', coordinators = 'Dr Angela Said', developers = 'Dr Patrick Micallef, Dr Diana Cachia' WHERE title = 'Resuscitative Thoracotomy in the Emergency Department';
UPDATE public.guidelines SET published_on = '2022-04-11', review_date = '2027-04-11', coordinators = 'Dr Stephen Micallef', developers = 'Dr Elaine Agius, Dr Justin Azzopardi' WHERE title = 'Tetanus Prophylaxis and Prevention';
UPDATE public.guidelines SET published_on = '2023-09-13', review_date = '2028-09-13', coordinators = 'Dr Marilyn Bugeja', developers = 'Dr Fiona Attard, Dr Nicholas Sciberras' WHERE title = 'The Early Recognition and Management of Delirium in Older Persons';
UPDATE public.guidelines SET published_on = '2021-11-29', review_date = '2026-11-29', coordinators = 'Dr Raymond Calleja', developers = 'Dr Simone Farrugia, Dr Greg Zammit' WHERE title = 'Transient Loss of Consciousness';
