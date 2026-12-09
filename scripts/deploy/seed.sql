-- Seed for staging and PR previews (idempotent). Never applied to production.
INSERT OR IGNORE INTO categories (id, name, description, created_at, updated_at) VALUES
  (lower(hex(randomblob(16))), 'Cars and vehicles', 'Videos related to cars and vehicles', unixepoch() * 1000, unixepoch() * 1000),
  (lower(hex(randomblob(16))), 'Comedy', 'Videos related to comedy', unixepoch() * 1000, unixepoch() * 1000),
  (lower(hex(randomblob(16))), 'Education', 'Videos related to education', unixepoch() * 1000, unixepoch() * 1000),
  (lower(hex(randomblob(16))), 'Gaming', 'Videos related to gaming', unixepoch() * 1000, unixepoch() * 1000),
  (lower(hex(randomblob(16))), 'Entertainment', 'Videos related to entertainment', unixepoch() * 1000, unixepoch() * 1000),
  (lower(hex(randomblob(16))), 'Film and animation', 'Videos related to film and animation', unixepoch() * 1000, unixepoch() * 1000),
  (lower(hex(randomblob(16))), 'How-to and style', 'Videos related to how-to and style', unixepoch() * 1000, unixepoch() * 1000),
  (lower(hex(randomblob(16))), 'Music', 'Videos related to music', unixepoch() * 1000, unixepoch() * 1000),
  (lower(hex(randomblob(16))), 'News and politics', 'Videos related to news and politics', unixepoch() * 1000, unixepoch() * 1000),
  (lower(hex(randomblob(16))), 'People and blogs', 'Videos related to people and blogs', unixepoch() * 1000, unixepoch() * 1000),
  (lower(hex(randomblob(16))), 'Pets and animals', 'Videos related to pets and animals', unixepoch() * 1000, unixepoch() * 1000),
  (lower(hex(randomblob(16))), 'Science and technology', 'Videos related to science and technology', unixepoch() * 1000, unixepoch() * 1000),
  (lower(hex(randomblob(16))), 'Sports', 'Videos related to sports', unixepoch() * 1000, unixepoch() * 1000),
  (lower(hex(randomblob(16))), 'Travel and events', 'Videos related to travel and events', unixepoch() * 1000, unixepoch() * 1000);
