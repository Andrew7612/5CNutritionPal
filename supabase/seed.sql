-- Seed dining halls for all 5Cs
INSERT INTO dining_halls (name, college, provider, provider_cafe_id, source_url) VALUES
  ('Frank', 'Pomona', 'pomona', NULL, 'https://www.pomona.edu/administration/dining/menus/frank'),
  ('Frary', 'Pomona', 'pomona', NULL, 'https://www.pomona.edu/administration/dining/menus/frary'),
  ('Oldenborg', 'Pomona', 'pomona', NULL, 'https://www.pomona.edu/administration/dining/menus/oldenborg'),
  ('Hoch-Shanahan', 'Harvey Mudd', 'sodexo', NULL, 'https://hmc.sodexomyway.com/en-us/locations/hoch-shanahan-dining-commons'),
  ('Collins', 'CMC', 'bon_appetit', 'collins', 'https://collins-cmc.cafebonappetit.com/cafe/collins/'),
  ('Malott', 'Scripps', 'bon_appetit', 'malott', 'https://scripps.cafebonappetit.com/'),
  ('McConnell', 'Pitzer', 'bon_appetit', 'mcconnell', 'https://pitzer.cafebonappetit.com/')
ON CONFLICT DO NOTHING;

-- Create the demo user profile
INSERT INTO profiles (id, display_name)
VALUES ('00000000-0000-0000-0000-000000000001', 'Demo User')
ON CONFLICT (id) DO NOTHING;
