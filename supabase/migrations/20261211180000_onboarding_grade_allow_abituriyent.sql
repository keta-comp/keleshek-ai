-- Onboarding 1-bosqichda "Abituriyent" opsiyasi grade=0 yuboradi, eski
-- CHECK (grade >= 7 AND grade <= 11) buni rad etardi va "Davom etish"
-- tugmasi jim qolardi. NULL ("Tanlang") va 0 ("Abituriyent") ga ruxsat.
ALTER TABLE onboarding_profiles DROP CONSTRAINT IF EXISTS onboarding_profiles_grade_check;
ALTER TABLE onboarding_profiles ADD CONSTRAINT onboarding_profiles_grade_check
  CHECK (grade IS NULL OR (grade >= 0 AND grade <= 11));
