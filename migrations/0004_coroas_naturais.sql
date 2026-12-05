-- Coroas naturais além das artificiais.
ALTER TABLE coroas ADD COLUMN tipo TEXT NOT NULL DEFAULT 'artificial';
